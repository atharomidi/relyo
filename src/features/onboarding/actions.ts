"use server";

import { addMinutes } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { revalidatePath } from "next/cache";

import { recordEvent } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { onboardingSchema, type OnboardingValues } from "@/lib/validation/schemas";
import type { Commitment, CommitmentOccurrence, Profile } from "@/types/database";
import type { Json, TablesInsert } from "@/types/supabase";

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

export async function completeOnboarding(values: OnboardingValues): Promise<
  ActionResult<{
    profile: Profile;
    commitment: Commitment;
    occurrence: CommitmentOccurrence;
  }>
> {
  const parsed = onboardingSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid onboarding details." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const commitmentInsert: TablesInsert<"commitments"> = {
    user_id: auth.user.id,
    title: parsed.data.title,
    description: null,
    category: parsed.data.category,
    why_it_matters: parsed.data.why_it_matters,
    success_definition: parsed.data.success_definition,
    minimum_version: parsed.data.minimum_version,
    frequency_type: parsed.data.frequency_type,
    target_per_week: parsed.data.target_per_week,
    preferred_days: parsed.data.preferred_days as Json,
    preferred_time: parsed.data.preferred_time,
    expected_duration_minutes: parsed.data.expected_duration_minutes,
    location: parsed.data.location ?? null,
    start_date: parsed.data.planned_date,
    status: "active",
  };

  const { data: commitmentData, error: commitmentError } = await auth.supabase
    .from("commitments")
    .insert(commitmentInsert)
    .select("*")
    .single();

  if (commitmentError) {
    return { error: commitmentError.message };
  }

  const commitment = commitmentData as Commitment;
  const plannedStart = fromZonedTime(
    `${parsed.data.planned_date}T${parsed.data.planned_start_time}:00`,
    parsed.data.timezone,
  );
  const occurrenceInsert: TablesInsert<"commitment_occurrences"> = {
    user_id: auth.user.id,
    commitment_id: commitment.id,
    planned_start_at: plannedStart.toISOString(),
    planned_end_at: addMinutes(plannedStart, parsed.data.expected_duration_minutes).toISOString(),
    estimated_duration_minutes: parsed.data.expected_duration_minutes,
    status: "scheduled",
  };

  const { data: occurrenceData, error: occurrenceError } = await auth.supabase
    .from("commitment_occurrences")
    .insert(occurrenceInsert)
    .select("*")
    .single();

  if (occurrenceError) {
    return { error: occurrenceError.message };
  }

  const { data: profileData, error: profileError } = await auth.supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name ?? null,
      timezone: parsed.data.timezone,
      onboarding_completed: true,
      reminder_preferences: {
        enabled: parsed.data.reminder_enabled,
      },
    })
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (profileError) {
    return { error: profileError.message };
  }

  const occurrence = occurrenceData as CommitmentOccurrence;
  await recordEvent(auth.user.id, "onboarding_completed", {
    commitmentId: commitment.id,
    occurrenceId: occurrence.id,
    payload: {
      reminder_enabled: parsed.data.reminder_enabled,
    },
  });

  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  return {
    success: true,
    data: {
      profile: profileData as Profile,
      commitment,
      occurrence,
    },
  };
}
