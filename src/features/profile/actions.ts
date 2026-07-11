"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { profileSettingsSchema, type ProfileSettingsValues } from "@/lib/validation/schemas";
import type {
  BehaviorEvent,
  CheckIn,
  CoachingInsight,
  Commitment,
  CommitmentOccurrence,
  Experiment,
  Profile,
  WeeklyReview,
} from "@/types/database";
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

export async function getProfile(): Promise<ActionResult<Profile | null>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("profiles")
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: (data ?? null) as Profile | null };
}

export async function updateProfile(values: ProfileSettingsValues): Promise<ActionResult<Profile>> {
  const parsed = profileSettingsSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile settings." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const update: TablesUpdate<"profiles"> = {
    display_name: parsed.data.display_name,
    timezone: parsed.data.timezone,
    week_start_day: parsed.data.week_start_day,
    reminder_preferences: parsed.data.reminder_preferences ?? {},
  };

  const { data, error } = await auth.supabase
    .from("profiles")
    .update(update)
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { success: true, data: data as Profile };
}

export async function completeOnboarding(onboardingCompleted = true): Promise<ActionResult<Profile>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("profiles")
    .update({ onboarding_completed: onboardingCompleted })
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { success: true, data: data as Profile };
}

export async function exportUserData(): Promise<
  ActionResult<{
    profile: Profile | null;
    commitments: Commitment[];
    occurrences: CommitmentOccurrence[];
    checkIns: CheckIn[];
    behaviorEvents: BehaviorEvent[];
    weeklyReviews: WeeklyReview[];
    experiments: Experiment[];
    coachingInsights: CoachingInsight[];
    exportedAt: string;
  }>
> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const userId = auth.user.id;
  const [
    profile,
    commitments,
    occurrences,
    checkIns,
    behaviorEvents,
    weeklyReviews,
    experiments,
    coachingInsights,
  ] = await Promise.all([
    auth.supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    auth.supabase.from("commitments").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    auth.supabase
      .from("commitment_occurrences")
      .select("*")
      .eq("user_id", userId)
      .order("planned_start_at", { ascending: true }),
    auth.supabase.from("check_ins").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    auth.supabase
      .from("behavior_events")
      .select("*")
      .eq("user_id", userId)
      .order("occurred_at", { ascending: true }),
    auth.supabase
      .from("weekly_reviews")
      .select("*")
      .eq("user_id", userId)
      .order("week_start_date", { ascending: true }),
    auth.supabase.from("experiments").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    auth.supabase
      .from("coaching_insights")
      .select("*")
      .eq("user_id", userId)
      .order("generated_at", { ascending: true }),
  ]);

  const firstError = [
    profile.error,
    commitments.error,
    occurrences.error,
    checkIns.error,
    behaviorEvents.error,
    weeklyReviews.error,
    experiments.error,
    coachingInsights.error,
  ].find(Boolean);

  if (firstError) {
    return { error: firstError.message };
  }

  return {
    success: true,
    data: {
      profile: (profile.data ?? null) as Profile | null,
      commitments: (commitments.data ?? []) as Commitment[],
      occurrences: (occurrences.data ?? []) as CommitmentOccurrence[],
      checkIns: (checkIns.data ?? []) as CheckIn[],
      behaviorEvents: (behaviorEvents.data ?? []) as BehaviorEvent[],
      weeklyReviews: (weeklyReviews.data ?? []) as WeeklyReview[],
      experiments: (experiments.data ?? []) as Experiment[],
      coachingInsights: (coachingInsights.data ?? []) as CoachingInsight[],
      exportedAt: new Date().toISOString(),
    },
  };
}

export async function deleteAccount(): Promise<ActionResult> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const userId = auth.user.id;
  const admin = createAdminClient();

  if (admin) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      return { error: error.message };
    }
  } else {
    const deletionSteps = [
      auth.supabase.from("check_ins").delete().eq("user_id", userId),
      auth.supabase.from("behavior_events").delete().eq("user_id", userId),
      auth.supabase.from("coaching_insights").delete().eq("user_id", userId),
      auth.supabase.from("experiments").delete().eq("user_id", userId),
      auth.supabase.from("weekly_reviews").delete().eq("user_id", userId),
      auth.supabase.from("commitment_occurrences").delete().eq("user_id", userId),
      auth.supabase.from("commitments").delete().eq("user_id", userId),
      auth.supabase.from("profiles").delete().eq("id", userId),
    ];

    for (const step of deletionSteps) {
      const { error } = await step;
      if (error) {
        return { error: error.message };
      }
    }
  }

  await auth.supabase.auth.signOut();
  revalidatePath("/", "layout");
  return { success: true };
}
