"use server";

import { revalidatePath } from "next/cache";

import { recordEvent } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import {
  checkInAfterSchema,
  checkInBeforeSchema,
  type CheckInAfterValues,
  type CheckInBeforeValues,
} from "@/lib/validation/schemas";
import type { CheckIn, CommitmentOccurrence, OccurrenceStatus } from "@/types/database";
import type { Json, TablesInsert } from "@/types/supabase";
import {
  completeOccurrence,
  rescheduleOccurrence,
  skipOccurrence,
  startOccurrence,
} from "@/features/occurrences/actions";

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

function clarityToRating(clarity: boolean) {
  return clarity ? 5 : 1;
}

function jsonPayload(payload: Record<string, unknown>): Record<string, Json> {
  return Object.fromEntries(
    Object.entries(payload).filter((entry): entry is [string, Json] => entry[1] !== undefined),
  );
}

async function getOccurrence(
  occurrenceId: string,
  userId: string,
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const { data, error } = await supabase
    .from("commitment_occurrences")
    .select("*")
    .eq("id", occurrenceId)
    .eq("user_id", userId)
    .single();

  if (error) {
    return { error: error.message as string };
  }

  return { data: data as CommitmentOccurrence };
}

async function insertCheckIn(
  occurrenceId: string,
  userId: string,
  values: CheckInBeforeValues | CheckInAfterValues,
  checkInType: "before" | "after",
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const insert: TablesInsert<"check_ins"> = {
    occurrence_id: occurrenceId,
    user_id: userId,
    check_in_type: checkInType,
    energy_rating: "energy_rating" in values ? values.energy_rating : null,
    focus_rating: "focus_rating" in values ? values.focus_rating : null,
    clarity_rating: "clarity_rating" in values ? clarityToRating(values.clarity_rating) : null,
    perceived_difficulty: "perceived_difficulty" in values ? values.perceived_difficulty ?? null : null,
    satisfaction_rating: "satisfaction_rating" in values ? values.satisfaction_rating ?? null : null,
    primary_blocker: values.primary_blocker ?? null,
    secondary_blockers: (values.secondary_blockers ?? []) as Json,
    note: values.note ?? null,
  };

  const { data, error } = await supabase.from("check_ins").insert(insert).select("*").single();
  if (error) {
    return { error: error.message as string };
  }

  return { data: data as CheckIn };
}

export async function submitBeforeCheckIn(
  occurrenceId: string,
  values: CheckInBeforeValues,
): Promise<ActionResult<{ checkIn: CheckIn; occurrence?: CommitmentOccurrence }>> {
  const parsed = checkInBeforeSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid check-in." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const occurrenceResult = await getOccurrence(occurrenceId, auth.user.id, auth.supabase);
  if ("error" in occurrenceResult) {
    return { error: occurrenceResult.error ?? "Occurrence not found." };
  }

  const checkInResult = await insertCheckIn(occurrenceId, auth.user.id, parsed.data, "before", auth.supabase);
  if ("error" in checkInResult) {
    return { error: checkInResult.error ?? "Could not save check-in." };
  }

  await recordEvent(auth.user.id, "before_check_in_submitted", {
    commitmentId: occurrenceResult.data.commitment_id,
    occurrenceId,
    payload: jsonPayload({ action: parsed.data.action }),
  });

  let occurrence: CommitmentOccurrence | undefined;
  if (parsed.data.action === "start") {
    const started = await startOccurrence(occurrenceId);
    if ("error" in started) return started;
    occurrence = started.data;
  } else if (parsed.data.action === "start_minimum") {
    const started = await startOccurrence(occurrenceId, { minimum: true });
    if ("error" in started) return started;
    occurrence = started.data;
  } else if (parsed.data.action === "reschedule") {
    if (!parsed.data.reschedule_to) {
      return { error: "Choose a new time to reschedule." };
    }
    const rescheduled = await rescheduleOccurrence(occurrenceId, parsed.data.reschedule_to);
    if ("error" in rescheduled) return rescheduled;
    occurrence = rescheduled.data;
  } else if (parsed.data.action === "skip") {
    const skipped = await skipOccurrence(occurrenceId, {
      primary_blocker: parsed.data.primary_blocker,
      secondary_blockers: parsed.data.secondary_blockers,
      note: parsed.data.note,
    });
    if ("error" in skipped) return skipped;
    occurrence = skipped.data;
  }

  revalidatePath("/dashboard");
  return { success: true, data: { checkIn: checkInResult.data, occurrence } };
}

export async function submitAfterCheckIn(
  occurrenceId: string,
  values: CheckInAfterValues,
): Promise<ActionResult<{ checkIn: CheckIn; occurrence?: CommitmentOccurrence }>> {
  const parsed = checkInAfterSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid check-in." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const occurrenceResult = await getOccurrence(occurrenceId, auth.user.id, auth.supabase);
  if ("error" in occurrenceResult) {
    return { error: occurrenceResult.error ?? "Occurrence not found." };
  }

  const checkInResult = await insertCheckIn(occurrenceId, auth.user.id, parsed.data, "after", auth.supabase);
  if ("error" in checkInResult) {
    return { error: checkInResult.error ?? "Could not save check-in." };
  }

  const outcomeToStatus: Record<CheckInAfterValues["outcome"], OccurrenceStatus> = {
    completed: "completed",
    minimum_completed: "minimum_completed",
    partially_completed: "partially_completed",
    started_stopped: "partially_completed",
    rescheduled: "rescheduled",
    skipped: "skipped",
    no_longer_relevant: "abandoned",
  };
  const status = outcomeToStatus[parsed.data.outcome];
  let occurrence: CommitmentOccurrence | undefined;

  if (status === "skipped") {
    const skipped = await skipOccurrence(occurrenceId, {
      primary_blocker: parsed.data.primary_blocker,
      secondary_blockers: parsed.data.secondary_blockers,
      note: parsed.data.note,
    });
    if ("error" in skipped) return skipped;
    occurrence = skipped.data;
  } else if (status === "rescheduled") {
    const { data, error } = await auth.supabase
      .from("commitment_occurrences")
      .update({ status })
      .eq("id", occurrenceId)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();

    if (error) {
      return { error: error.message };
    }

    occurrence = data as CommitmentOccurrence;
    await recordEvent(auth.user.id, "occurrence_rescheduled_after_check_in", {
      commitmentId: occurrence.commitment_id,
      occurrenceId,
    });
  } else {
    const completed = await completeOccurrence(occurrenceId, status as Parameters<typeof completeOccurrence>[1], {
      actual_duration_minutes: parsed.data.actual_duration_minutes,
      note: parsed.data.note,
      primary_blocker: parsed.data.primary_blocker,
      secondary_blockers: parsed.data.secondary_blockers,
    });
    if ("error" in completed) return completed;
    occurrence = completed.data;
  }

  await recordEvent(auth.user.id, "after_check_in_submitted", {
    commitmentId: occurrenceResult.data.commitment_id,
    occurrenceId,
    payload: jsonPayload({ outcome: parsed.data.outcome, status }),
  });

  revalidatePath("/dashboard");
  return { success: true, data: { checkIn: checkInResult.data, occurrence } };
}
