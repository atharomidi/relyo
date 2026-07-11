"use server";

import { revalidatePath } from "next/cache";

import { computeInsightsMetrics } from "@/lib/analytics";
import { generateCoachingInsights, type CoachingInsightCandidate } from "@/lib/coaching/engine";
import { recordEvent } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import type { CheckIn, CoachingInsight, Commitment, CommitmentOccurrence, Profile } from "@/types/database";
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

async function getProfileTimezone(userId: string, supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.from("profiles").select("timezone").eq("id", userId).maybeSingle();
  return (data as Pick<Profile, "timezone"> | null)?.timezone ?? "UTC";
}

function toJsonRecord(value: Record<string, unknown> | undefined): Record<string, Json> {
  return (value ?? {}) as Record<string, Json>;
}

async function persistGeneratedInsight(
  userId: string,
  insight: CoachingInsightCandidate | null,
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  if (!insight) {
    return null;
  }

  const commitmentId =
    typeof insight.metadata?.commitment_id === "string" ? insight.metadata.commitment_id : null;

  const { data: existing } = await supabase
    .from("coaching_insights")
    .select("*")
    .eq("user_id", userId)
    .eq("insight_type", insight.insightType)
    .is("dismissed_at", null)
    .maybeSingle();

  if (existing) {
    return existing as CoachingInsight;
  }

  const insert: TablesInsert<"coaching_insights"> = {
    user_id: userId,
    commitment_id: commitmentId,
    insight_type: insight.insightType,
    title: insight.title,
    observation: insight.observation,
    evidence_count: insight.evidenceCount,
    confidence_label: insight.confidenceLabel,
    recommendation: insight.recommendation,
    experiment_suggestion: insight.experimentSuggestion ?? null,
    metadata: toJsonRecord(insight.metadata),
  };

  const { data, error } = await supabase.from("coaching_insights").insert(insert).select("*").single();
  if (error) {
    console.error("Failed to persist generated insight", error);
    return null;
  }

  await recordEvent(userId, "coaching_insight_generated", {
    commitmentId,
    payload: { insight_type: insight.insightType, evidence_count: insight.evidenceCount },
  });

  return data as CoachingInsight;
}

export async function getInsightsData(): Promise<
  ActionResult<{
    occurrences: CommitmentOccurrence[];
    checkIns: CheckIn[];
    commitments: Commitment[];
    metrics: ReturnType<typeof computeInsightsMetrics>;
    generatedInsight: CoachingInsightCandidate | null;
    persistedInsight: CoachingInsight | null;
    activeInsights: CoachingInsight[];
  }>
> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const [commitments, occurrences, activeInsights] = await Promise.all([
    auth.supabase.from("commitments").select("*").eq("user_id", auth.user.id),
    auth.supabase
      .from("commitment_occurrences")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("planned_start_at", { ascending: true }),
    auth.supabase
      .from("coaching_insights")
      .select("*")
      .eq("user_id", auth.user.id)
      .is("dismissed_at", null)
      .order("generated_at", { ascending: false }),
  ]);

  const firstError = [commitments.error, occurrences.error, activeInsights.error].find(Boolean);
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

  const commitmentRows = (commitments.data ?? []) as Commitment[];
  const checkInRows = (checkIns.data ?? []) as CheckIn[];
  const timezone = await getProfileTimezone(auth.user.id, auth.supabase);
  const metrics = computeInsightsMetrics(occurrenceRows, checkInRows, timezone);
  const generatedInsight = generateCoachingInsights({
    occurrences: occurrenceRows,
    checkIns: checkInRows,
    commitments: commitmentRows,
    timezone,
  });
  const persistedInsight = await persistGeneratedInsight(auth.user.id, generatedInsight, auth.supabase);

  return {
    success: true,
    data: {
      occurrences: occurrenceRows,
      checkIns: checkInRows,
      commitments: commitmentRows,
      metrics,
      generatedInsight,
      persistedInsight,
      activeInsights: (activeInsights.data ?? []) as CoachingInsight[],
    },
  };
}

export async function dismissInsight(id: string): Promise<ActionResult<CoachingInsight>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const dismissedAt = new Date().toISOString();
  const { data, error } = await auth.supabase
    .from("coaching_insights")
    .update({ dismissed_at: dismissedAt })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  await recordEvent(auth.user.id, "coaching_insight_dismissed", {
    payload: { insight_id: id },
  });

  revalidatePath("/insights");
  revalidatePath("/dashboard");
  return { success: true, data: data as CoachingInsight };
}
