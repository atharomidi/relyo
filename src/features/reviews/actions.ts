"use server";

import { addDays, format } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { revalidatePath } from "next/cache";

import { computeWeeklySummary } from "@/lib/analytics";
import { recordEvent } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { weeklyReviewSchema, type WeeklyReviewValues } from "@/lib/validation/schemas";
import type { CheckIn, Commitment, CommitmentOccurrence, Profile, WeeklyReview } from "@/types/database";
import type { TablesUpdate } from "@/types/supabase";

type ActionResult<T = unknown> = { success: true; data?: T } | { error: string };

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, error: "You must be signed in." as const };
  }

  return { supabase, user };
}

async function getProfile(userId: string, supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase
    .from("profiles")
    .select("timezone, week_start_day")
    .eq("id", userId)
    .maybeSingle();
  return ((data as Pick<Profile, "timezone" | "week_start_day"> | null) ?? {
    timezone: "UTC",
    week_start_day: 1,
  });
}

function defaultWeekStartDate(timezone: string, weekStartDay: number) {
  const zonedNow = toZonedTime(new Date(), timezone);
  const day = zonedNow.getDay();
  const diff = (day - weekStartDay + 7) % 7;
  const start = addDays(zonedNow, -diff);
  return format(start, "yyyy-MM-dd");
}

function weekRange(weekStartDate: string, timezone: string) {
  const start = fromZonedTime(`${weekStartDate}T00:00:00`, timezone);
  const end = addDays(start, 7);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function getWeeklyReviewData(weekStartDate?: string): Promise<
  ActionResult<{
    weekStartDate: string;
    commitments: Commitment[];
    occurrences: CommitmentOccurrence[];
    checkIns: CheckIn[];
    review: WeeklyReview | null;
    metrics: ReturnType<typeof computeWeeklySummary>;
  }>
> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const profile = await getProfile(auth.user.id, auth.supabase);
  const effectiveWeekStart = weekStartDate ?? defaultWeekStartDate(profile.timezone, profile.week_start_day);
  const range = weekRange(effectiveWeekStart, profile.timezone);

  const [commitments, occurrences, review] = await Promise.all([
    auth.supabase.from("commitments").select("*").eq("user_id", auth.user.id).order("created_at", { ascending: true }),
    auth.supabase
      .from("commitment_occurrences")
      .select("*")
      .eq("user_id", auth.user.id)
      .gte("planned_start_at", range.start)
      .lt("planned_start_at", range.end)
      .order("planned_start_at", { ascending: true }),
    auth.supabase
      .from("weekly_reviews")
      .select("*")
      .eq("user_id", auth.user.id)
      .eq("week_start_date", effectiveWeekStart)
      .maybeSingle(),
  ]);

  const firstError = [commitments.error, occurrences.error, review.error].find(Boolean);
  if (firstError) {
    return { error: firstError.message };
  }

  const occurrenceRows = (occurrences.data ?? []) as CommitmentOccurrence[];
  const occurrenceIds = occurrenceRows.map((occurrence) => occurrence.id);
  const checkIns =
    occurrenceIds.length === 0
      ? { data: [], error: null }
      : await auth.supabase
          .from("check_ins")
          .select("*")
          .eq("user_id", auth.user.id)
          .in("occurrence_id", occurrenceIds)
          .order("created_at", { ascending: true });

  if (checkIns.error) {
    return { error: checkIns.error.message };
  }

  const checkInRows = (checkIns.data ?? []) as CheckIn[];
  return {
    success: true,
    data: {
      weekStartDate: effectiveWeekStart,
      commitments: (commitments.data ?? []) as Commitment[],
      occurrences: occurrenceRows,
      checkIns: checkInRows,
      review: (review.data ?? null) as WeeklyReview | null,
      metrics: computeWeeklySummary(occurrenceRows, checkInRows),
    },
  };
}

export async function applyCommitmentAdjustments(
  adjustments: WeeklyReviewValues["adjustments"],
): Promise<ActionResult<Commitment[]>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const updated: Commitment[] = [];
  for (const adjustment of adjustments) {
    if (adjustment.action === "keep") {
      continue;
    }

    const update: TablesUpdate<"commitments"> = {};
    if (adjustment.action === "reduce_frequency") {
      const parsedTarget = Number.parseInt(adjustment.value ?? "", 10);
      update.target_per_week = Number.isFinite(parsedTarget) ? Math.max(1, parsedTarget) : 1;
      update.frequency_type = "custom";
    } else if (adjustment.action === "change_duration") {
      const parsedDuration = Number.parseInt(adjustment.value ?? "", 10);
      if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
        return { error: "Duration adjustments must be positive minutes." };
      }
      update.expected_duration_minutes = parsedDuration;
    } else if (adjustment.action === "change_time") {
      update.preferred_time = adjustment.value ?? null;
    } else if (adjustment.action === "revise_minimum") {
      update.minimum_version = adjustment.value ?? "";
    } else if (adjustment.action === "pause") {
      update.status = "paused";
    } else if (adjustment.action === "abandon") {
      update.status = "abandoned";
    }

    const { data, error } = await auth.supabase
      .from("commitments")
      .update(update)
      .eq("id", adjustment.commitment_id)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();

    if (error) {
      return { error: error.message };
    }

    updated.push(data as Commitment);
    await recordEvent(auth.user.id, "commitment_adjusted_from_review", {
      commitmentId: adjustment.commitment_id,
      payload: {
        action: adjustment.action,
        value: adjustment.value ?? null,
      },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: updated };
}

export async function submitWeeklyReview(values: WeeklyReviewValues): Promise<ActionResult<WeeklyReview>> {
  const parsed = weeklyReviewSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid weekly review." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const reviewPayload = {
    user_id: auth.user.id,
    week_start_date: parsed.data.week_start_date,
    reflection_helped: parsed.data.reflection_helped ?? null,
    reflection_hindered: parsed.data.reflection_hindered ?? null,
    reflection_matters: parsed.data.reflection_matters ?? null,
    reflection_change: parsed.data.reflection_change ?? null,
    reflection_adjustment: parsed.data.reflection_adjustment ?? null,
    experiment_accepted: parsed.data.experiment_accepted ?? null,
  };

  const reviewQuery = auth.supabase.from("weekly_reviews") as ReturnType<typeof auth.supabase.from> & {
    upsert: (payload: typeof reviewPayload, options: { onConflict: string }) => {
      select: (columns: string) => { single: () => Promise<{ data: unknown; error: { message: string } | null }> };
    };
  };
  const { data, error } = await reviewQuery
    .upsert(reviewPayload, { onConflict: "user_id,week_start_date" })
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  const adjustments = await applyCommitmentAdjustments(parsed.data.adjustments);
  if ("error" in adjustments) {
    return adjustments;
  }

  await recordEvent(auth.user.id, "weekly_review_submitted", {
    payload: {
      week_start_date: parsed.data.week_start_date,
      adjustment_count: parsed.data.adjustments.length,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/review");
  return { success: true, data: data as WeeklyReview };
}
