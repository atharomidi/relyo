"use server";

import { addMinutes, format } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { revalidatePath } from "next/cache";

import { recordEvent } from "@/lib/events";
import { generateOccurrences } from "@/lib/recurrence/generator";
import { createClient } from "@/lib/supabase/server";
import type {
  BlockerCategory,
  Commitment,
  CommitmentOccurrence,
  OccurrenceStatus,
  OccurrenceWithCommitment,
  Profile,
} from "@/types/database";
import type { Json, TablesInsert, TablesUpdate } from "@/types/supabase";

type ActionResult<T = unknown> = { success: true; data?: T } | { error: string };

type CompletePayload = {
  actual_duration_minutes?: number | null;
  note?: string | null;
  primary_blocker?: BlockerCategory | null;
  secondary_blockers?: BlockerCategory[];
};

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

async function getProfileTimezone(userId: string, supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.from("profiles").select("timezone").eq("id", userId).maybeSingle();
  return (data as Pick<Profile, "timezone"> | null)?.timezone ?? "UTC";
}

function todayRange(timezone: string) {
  const localDate = format(toZonedTime(new Date(), timezone), "yyyy-MM-dd");
  const start = fromZonedTime(`${localDate}T00:00:00`, timezone);
  const end = fromZonedTime(`${localDate}T23:59:59.999`, timezone);
  return { start: start.toISOString(), end: end.toISOString() };
}

function jsonPayload(payload: Record<string, unknown>): Record<string, Json> {
  return Object.fromEntries(
    Object.entries(payload).filter((entry): entry is [string, Json] => entry[1] !== undefined),
  );
}

function durationMinutesFromDates(startIso: string | null, end: Date) {
  if (!startIso) {
    return null;
  }

  const startMs = Date.parse(startIso);
  if (!Number.isFinite(startMs)) {
    return null;
  }

  return Math.max(0, Math.round((end.getTime() - startMs) / 60000));
}

export async function getTodayOccurrences(timezone?: string): Promise<ActionResult<OccurrenceWithCommitment[]>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const effectiveTimezone = timezone ?? (await getProfileTimezone(auth.user.id, auth.supabase));
  const range = todayRange(effectiveTimezone);
  const { data, error } = await auth.supabase
    .from("commitment_occurrences")
    .select("*, commitments(*)")
    .eq("user_id", auth.user.id)
    .gte("planned_start_at", range.start)
    .lte("planned_start_at", range.end)
    .order("planned_start_at", { ascending: true });

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: (data ?? []) as OccurrenceWithCommitment[] };
}

export async function getOccurrence(id: string): Promise<ActionResult<OccurrenceWithCommitment | null>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("commitment_occurrences")
    .select("*, commitments(*)")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: (data ?? null) as OccurrenceWithCommitment | null };
}

async function updateOccurrenceState(
  id: string,
  update: TablesUpdate<"commitment_occurrences">,
  eventType: string,
  eventPayload: Record<string, Json> = {},
): Promise<ActionResult<CommitmentOccurrence>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("commitment_occurrences")
    .update(update)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  const occurrence = data as CommitmentOccurrence;
  await recordEvent(auth.user.id, eventType, {
    commitmentId: occurrence.commitment_id,
    occurrenceId: occurrence.id,
    payload: eventPayload,
  });

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: occurrence };
}

export async function startOccurrence(
  id: string,
  options: { minimum?: boolean } = {},
): Promise<ActionResult<CommitmentOccurrence>> {
  const now = new Date().toISOString();
  return updateOccurrenceState(
    id,
    { status: "started", actual_start_at: now },
    "occurrence_started",
    { minimum: Boolean(options.minimum) },
  );
}

export async function pauseOccurrence(id: string): Promise<ActionResult<CommitmentOccurrence>> {
  return updateOccurrenceState(id, { status: "paused" }, "occurrence_paused");
}

export async function completeOccurrence(
  id: string,
  status: Extract<OccurrenceStatus, "completed" | "minimum_completed" | "partially_completed" | "abandoned">,
  payload: CompletePayload = {},
): Promise<ActionResult<CommitmentOccurrence>> {
  const occurrenceResult = await getOccurrence(id);
  if ("error" in occurrenceResult) {
    return occurrenceResult;
  }

  const occurrence = occurrenceResult.data;
  if (!occurrence) {
    return { error: "Occurrence not found." };
  }

  const endedAt = new Date();
  const actualDuration =
    payload.actual_duration_minutes ??
    durationMinutesFromDates(occurrence.actual_start_at, endedAt) ??
    occurrence.estimated_duration_minutes;

  return updateOccurrenceState(
    id,
    {
      status,
      actual_end_at: endedAt.toISOString(),
      actual_start_at: occurrence.actual_start_at ?? endedAt.toISOString(),
      actual_duration_minutes: actualDuration,
    },
    "occurrence_completed",
    jsonPayload({ status, ...payload, actual_duration_minutes: actualDuration }),
  );
}

export async function rescheduleOccurrence(
  id: string,
  newStartIso: string,
): Promise<ActionResult<CommitmentOccurrence>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data: original, error: originalError } = await auth.supabase
    .from("commitment_occurrences")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (originalError) {
    return { error: originalError.message };
  }

  const occurrence = original as CommitmentOccurrence;
  const newStart = new Date(newStartIso);
  if (Number.isNaN(newStart.getTime())) {
    return { error: "Choose a valid reschedule time." };
  }

  const estimatedMinutes = occurrence.estimated_duration_minutes;
  const newOccurrence: TablesInsert<"commitment_occurrences"> = {
    user_id: auth.user.id,
    commitment_id: occurrence.commitment_id,
    planned_start_at: newStart.toISOString(),
    planned_end_at: addMinutes(newStart, estimatedMinutes).toISOString(),
    estimated_duration_minutes: estimatedMinutes,
    status: "scheduled",
    rescheduled_from_occurrence_id: occurrence.id,
  };

  const { data: replacement, error: replacementError } = await auth.supabase
    .from("commitment_occurrences")
    .insert(newOccurrence)
    .select("*")
    .single();

  if (replacementError) {
    return { error: replacementError.message };
  }

  const { error: updateError } = await auth.supabase
    .from("commitment_occurrences")
    .update({ status: "rescheduled" })
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await recordEvent(auth.user.id, "occurrence_rescheduled", {
    commitmentId: occurrence.commitment_id,
    occurrenceId: occurrence.id,
    payload: {
      replacement_occurrence_id: (replacement as CommitmentOccurrence).id,
      new_start_at: newStart.toISOString(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: replacement as CommitmentOccurrence };
}

export async function skipOccurrence(
  id: string,
  blockers: { primary_blocker?: BlockerCategory | null; secondary_blockers?: BlockerCategory[]; note?: string | null } = {},
): Promise<ActionResult<CommitmentOccurrence>> {
  return updateOccurrenceState(
    id,
    { status: "skipped", actual_end_at: new Date().toISOString() },
    "occurrence_skipped",
    jsonPayload(blockers),
  );
}

export async function markMissedOccurrences(): Promise<ActionResult<CommitmentOccurrence[]>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("commitment_occurrences")
    .update({ status: "missed" })
    .eq("user_id", auth.user.id)
    .in("status", ["scheduled", "ready"])
    .lt("planned_start_at", new Date().toISOString())
    .is("actual_start_at", null)
    .select("*");

  if (error) {
    return { error: error.message };
  }

  const occurrences = (data ?? []) as CommitmentOccurrence[];
  await Promise.all(
    occurrences.map((occurrence) =>
      recordEvent(auth.user.id, "occurrence_missed", {
        commitmentId: occurrence.commitment_id,
        occurrenceId: occurrence.id,
      }),
    ),
  );

  revalidatePath("/dashboard");
  return { success: true, data: occurrences };
}

export async function ensureUpcomingOccurrences(
  commitmentId: string,
): Promise<ActionResult<CommitmentOccurrence[]>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data: commitmentData, error: commitmentError } = await auth.supabase
    .from("commitments")
    .select("*")
    .eq("id", commitmentId)
    .eq("user_id", auth.user.id)
    .single();

  if (commitmentError) {
    return { error: commitmentError.message };
  }

  const commitment = commitmentData as Commitment;
  if (commitment.status !== "active") {
    return { success: true, data: [] };
  }

  const { data: existing, error: existingError } = await auth.supabase
    .from("commitment_occurrences")
    .select("planned_start_at")
    .eq("commitment_id", commitmentId)
    .eq("user_id", auth.user.id)
    .gte("planned_start_at", new Date().toISOString());

  if (existingError) {
    return { error: existingError.message };
  }

  const timezone = await getProfileTimezone(auth.user.id, auth.supabase);
  const generated = generateOccurrences({
    commitment,
    timezone,
    daysAhead: 28,
    existingPlannedStartAts: (existing ?? []).map((row) => row.planned_start_at),
  });

  if (generated.length === 0) {
    return { success: true, data: [] };
  }

  const inserts = generated.map(
    (occurrence): TablesInsert<"commitment_occurrences"> => ({
      ...occurrence,
      commitment_id: commitmentId,
      user_id: auth.user.id,
      status: "scheduled",
    }),
  );
  const { data, error } = await auth.supabase.from("commitment_occurrences").insert(inserts).select("*");

  if (error) {
    return { error: error.message };
  }

  await recordEvent(auth.user.id, "occurrences_generated", {
    commitmentId,
    payload: { count: generated.length },
  });

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: (data ?? []) as CommitmentOccurrence[] };
}
