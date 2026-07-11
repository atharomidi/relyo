"use server";

import { addDays, format, parseISO } from "date-fns";
import { revalidatePath } from "next/cache";

import { calculateStartDelayMs, isReliabilityFailure, isReliabilitySuccess, median } from "@/lib/analytics";
import { recordEvent } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { experimentSchema, type ExperimentFormValues } from "@/lib/validation/schemas";
import type { CommitmentOccurrence, Experiment } from "@/types/database";
import type { Json, TablesInsert } from "@/types/supabase";

type ActionResult<T = unknown> = { success: true; data?: T } | { error: string };

type ExperimentResultPayload = {
  baseline: { successes: number; eligible: number; completionRate: number };
  intervention: { successes: number; eligible: number; completionRate: number };
  absoluteDifference: number;
  medianStartDelayDifferenceMs: number | null;
  evidenceWarning: string | null;
  completedAt: string;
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

function defaultBaselineStart(interventionStart: string) {
  return format(addDays(parseISO(interventionStart), -14), "yyyy-MM-dd");
}

function dateRangeBounds(startDate: string, endDate: string) {
  return {
    start: `${startDate}T00:00:00.000Z`,
    end: addDays(parseISO(`${endDate}T00:00:00.000Z`), 1).toISOString(),
  };
}

function summarizeOccurrences(occurrences: readonly CommitmentOccurrence[]) {
  const successes = occurrences.filter((occurrence) => isReliabilitySuccess(occurrence.status)).length;
  const failures = occurrences.filter((occurrence) => isReliabilityFailure(occurrence.status)).length;
  const eligible = successes + failures;
  const startDelays = occurrences
    .map((occurrence) => calculateStartDelayMs(occurrence.planned_start_at, occurrence.actual_start_at))
    .filter((delay): delay is number => typeof delay === "number" && Number.isFinite(delay));

  return {
    successes,
    eligible,
    completionRate: eligible > 0 ? successes / eligible : 0,
    medianStartDelayMs: median(startDelays),
  };
}

async function getExperiment(
  id: string,
  userId: string,
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const { data, error } = await supabase
    .from("experiments")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error) {
    return { error: error.message as string };
  }

  return { data: data as Experiment };
}

export async function listExperiments(): Promise<ActionResult<Experiment[]>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("experiments")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: (data ?? []) as Experiment[] };
}

export async function createExperiment(values: ExperimentFormValues): Promise<ActionResult<Experiment>> {
  const parsed = experimentSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid experiment." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const baselineStart = parsed.data.baseline_start ?? defaultBaselineStart(parsed.data.intervention_start);
  const baselineEnd = parsed.data.baseline_end ?? format(addDays(parseISO(parsed.data.intervention_start), -1), "yyyy-MM-dd");
  const insert: TablesInsert<"experiments"> = {
    user_id: auth.user.id,
    commitment_id: parsed.data.commitment_id,
    title: parsed.data.title,
    hypothesis: parsed.data.hypothesis,
    experiment_type: parsed.data.experiment_type,
    intervention_description: parsed.data.intervention_description,
    baseline_start: baselineStart,
    baseline_end: baselineEnd,
    intervention_start: parsed.data.intervention_start,
    intervention_end: parsed.data.intervention_end,
    outcome_metric: parsed.data.outcome_metric,
    status: "proposed",
    result_payload: {},
  };

  const { data, error } = await auth.supabase.from("experiments").insert(insert).select("*").single();
  if (error) {
    return { error: error.message };
  }

  const experiment = data as Experiment;
  await recordEvent(auth.user.id, "experiment_created", {
    commitmentId: experiment.commitment_id,
    payload: { experiment_id: experiment.id, experiment_type: experiment.experiment_type },
  });

  revalidatePath("/experiments");
  return { success: true, data: experiment };
}

async function setExperimentStatus(
  id: string,
  status: "active" | "rejected",
): Promise<ActionResult<Experiment>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("experiments")
    .update({ status })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  const experiment = data as Experiment;
  await recordEvent(auth.user.id, status === "active" ? "experiment_accepted" : "experiment_rejected", {
    commitmentId: experiment.commitment_id,
    payload: { experiment_id: experiment.id },
  });

  revalidatePath("/experiments");
  return { success: true, data: experiment };
}

export async function acceptExperiment(id: string): Promise<ActionResult<Experiment>> {
  return setExperimentStatus(id, "active");
}

export async function rejectExperiment(id: string): Promise<ActionResult<Experiment>> {
  return setExperimentStatus(id, "rejected");
}

export async function completeExperiment(
  id: string,
  userConclusion?: string | null,
): Promise<ActionResult<{ experiment: Experiment; results: ExperimentResultPayload }>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const experimentResult = await getExperiment(id, auth.user.id, auth.supabase);
  if ("error" in experimentResult) {
    return { error: experimentResult.error ?? "Experiment not found." };
  }

  const experiment = experimentResult.data;
  if (!experiment.commitment_id) {
    return { error: "Experiment is not linked to a commitment." };
  }

  const baselineRange = dateRangeBounds(experiment.baseline_start ?? defaultBaselineStart(experiment.intervention_start ?? format(new Date(), "yyyy-MM-dd")), experiment.baseline_end ?? experiment.intervention_start ?? format(new Date(), "yyyy-MM-dd"));
  const interventionRange = dateRangeBounds(experiment.intervention_start ?? format(new Date(), "yyyy-MM-dd"), experiment.intervention_end ?? format(new Date(), "yyyy-MM-dd"));

  const [baseline, intervention] = await Promise.all([
    auth.supabase
      .from("commitment_occurrences")
      .select("*")
      .eq("user_id", auth.user.id)
      .eq("commitment_id", experiment.commitment_id)
      .gte("planned_start_at", baselineRange.start)
      .lt("planned_start_at", baselineRange.end),
    auth.supabase
      .from("commitment_occurrences")
      .select("*")
      .eq("user_id", auth.user.id)
      .eq("commitment_id", experiment.commitment_id)
      .gte("planned_start_at", interventionRange.start)
      .lt("planned_start_at", interventionRange.end),
  ]);

  const firstError = [baseline.error, intervention.error].find(Boolean);
  if (firstError) {
    return { error: firstError.message };
  }

  const baselineSummary = summarizeOccurrences((baseline.data ?? []) as CommitmentOccurrence[]);
  const interventionSummary = summarizeOccurrences((intervention.data ?? []) as CommitmentOccurrence[]);
  const medianStartDelayDifferenceMs =
    baselineSummary.medianStartDelayMs == null || interventionSummary.medianStartDelayMs == null
      ? null
      : interventionSummary.medianStartDelayMs - baselineSummary.medianStartDelayMs;
  const results: ExperimentResultPayload = {
    baseline: {
      successes: baselineSummary.successes,
      eligible: baselineSummary.eligible,
      completionRate: baselineSummary.completionRate,
    },
    intervention: {
      successes: interventionSummary.successes,
      eligible: interventionSummary.eligible,
      completionRate: interventionSummary.completionRate,
    },
    absoluteDifference: interventionSummary.completionRate - baselineSummary.completionRate,
    medianStartDelayDifferenceMs,
    evidenceWarning:
      baselineSummary.eligible < 3 || interventionSummary.eligible < 3
        ? "Evidence is thin. Treat this as a directional signal until each period has at least three eligible occurrences."
        : null,
    completedAt: new Date().toISOString(),
  };

  const { data, error } = await auth.supabase
    .from("experiments")
    .update({
      status: "completed",
      result_payload: results as unknown as Json,
      user_conclusion: userConclusion ?? null,
    })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  const completed = data as Experiment;
  await recordEvent(auth.user.id, "experiment_completed", {
    commitmentId: completed.commitment_id,
    payload: {
      experiment_id: id,
      absolute_difference: results.absoluteDifference,
      baseline_sample_size: results.baseline.eligible,
      intervention_sample_size: results.intervention.eligible,
    },
  });

  revalidatePath("/experiments");
  return { success: true, data: { experiment: completed, results } };
}

export async function getExperimentResults(id: string): Promise<ActionResult<{ experiment: Experiment }>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const experiment = await getExperiment(id, auth.user.id, auth.supabase);
  if ("error" in experiment) {
    return { error: experiment.error ?? "Experiment not found." };
  }

  return { success: true, data: { experiment: experiment.data } };
}
