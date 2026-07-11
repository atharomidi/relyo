import { computeInsightsMetrics, type InsightsMetrics } from "@/lib/analytics";
import type { CheckIn, Commitment, CommitmentOccurrence, ExperimentType } from "@/types/database";
import { generateCoachingInsights, type CoachingInsightCandidate } from "./engine";

export interface WeeklyBehaviorInput {
  occurrences: readonly CommitmentOccurrence[];
  checkIns?: readonly CheckIn[];
  commitments?: readonly Commitment[];
  timezone?: string;
}

export interface WeeklyBehaviorSummary {
  metrics: InsightsMetrics;
  primaryInsight: CoachingInsightCandidate | null;
  narrative: string;
}

export interface InsightExplanationInput {
  insight: CoachingInsightCandidate;
  includeRecommendation?: boolean;
}

export interface ExperimentProposalInput {
  insight: CoachingInsightCandidate;
  commitmentId?: string;
  startDate?: string;
  endDate?: string;
}

export interface ExperimentProposal {
  experimentType: ExperimentType;
  title: string;
  hypothesis: string;
  plannedChange: string;
  successMetric: string;
  commitmentId?: string;
  startDate?: string;
  endDate?: string;
}

export interface CoachingProvider {
  summarizeWeeklyBehavior(input: WeeklyBehaviorInput): Promise<WeeklyBehaviorSummary>;
  explainInsight(input: InsightExplanationInput): Promise<string>;
  proposeExperiment(input: ExperimentProposalInput): Promise<ExperimentProposal>;
}

export class DeterministicCoachingProvider implements CoachingProvider {
  async summarizeWeeklyBehavior(input: WeeklyBehaviorInput): Promise<WeeklyBehaviorSummary> {
    const checkIns = input.checkIns ?? [];
    const commitments = input.commitments ?? [];
    const metrics = computeInsightsMetrics(input.occurrences, checkIns, input.timezone);
    const primaryInsight = generateCoachingInsights({
      occurrences: input.occurrences,
      checkIns,
      commitments,
      timezone: input.timezone,
    });

    return {
      metrics,
      primaryInsight,
      narrative: buildWeeklyNarrative(metrics, primaryInsight),
    };
  }

  async explainInsight(input: InsightExplanationInput): Promise<string> {
    const { insight, includeRecommendation = true } = input;
    const parts = [
      insight.observation,
      insight.explanation,
      `Confidence: ${insight.confidenceLabel} from ${insight.evidenceCount} observations.`,
    ];

    if (includeRecommendation) {
      parts.push(`Recommended next step: ${insight.recommendation}`);
    }

    return parts.join(" ");
  }

  async proposeExperiment(input: ExperimentProposalInput): Promise<ExperimentProposal> {
    const experimentType = inferExperimentType(input.insight);

    return {
      experimentType,
      title: experimentTitle(experimentType, input.insight),
      hypothesis: `If you ${input.insight.recommendation.toLowerCase()}, reliability should improve without requiring more willpower.`,
      plannedChange: input.insight.experimentSuggestion ?? input.insight.recommendation,
      successMetric: "Compare completion and minimum-completion rate over the next three eligible occurrences.",
      commitmentId: input.commitmentId,
      startDate: input.startDate,
      endDate: input.endDate,
    };
  }
}

export function getCoachingProvider(): CoachingProvider {
  return new DeterministicCoachingProvider();
}

function buildWeeklyNarrative(
  metrics: InsightsMetrics,
  primaryInsight: CoachingInsightCandidate | null,
): string {
  const reliability = `${Math.round(metrics.reliability * 100)}%`;
  const base = `You completed or minimum-completed ${metrics.completed + metrics.minimumCompleted} of ${metrics.eligible} eligible occurrences (${reliability} reliability).`;

  if (!primaryInsight) {
    return `${base} There is not enough reliable evidence for a primary coaching insight yet.`;
  }

  return `${base} Primary insight: ${primaryInsight.title}. ${primaryInsight.recommendation}`;
}

function inferExperimentType(insight: CoachingInsightCandidate): ExperimentType {
  switch (insight.insightType) {
    case "time_of_day_performance":
    case "low_energy_scheduling":
    case "poor_timing":
      return "move_time_of_day";
    case "duration_performance":
    case "poor_duration_estimation":
    case "overcommitment":
      return "reduce_duration";
    case "unclear_first_steps":
      return "clearer_first_step";
    case "minimum_version_adherence":
    case "slow_recovery_after_missed":
      return "minimum_version_first";
    case "frequent_rescheduling":
      return "change_location";
    case "repeated_blocker":
      return inferRepeatedBlockerExperimentType(insight);
    default:
      return "reduce_frequency";
  }
}

function inferRepeatedBlockerExperimentType(insight: CoachingInsightCandidate): ExperimentType {
  const blocker = (insight.metadata?.blocker as { category?: string } | undefined)?.category;

  switch (blocker) {
    case "first_step_unclear":
      return "clearer_first_step";
    case "low_energy":
    case "poor_timing":
      return "move_time_of_day";
    case "task_too_large":
    case "anxiety_or_avoidance":
      return "minimum_version_first";
    case "distraction":
      return "remove_distraction";
    default:
      return "reduce_frequency";
  }
}

function experimentTitle(
  experimentType: ExperimentType,
  insight: CoachingInsightCandidate,
): string {
  switch (experimentType) {
    case "move_time_of_day":
      return "Move the session time";
    case "reduce_duration":
      return "Try a shorter version";
    case "clearer_first_step":
      return "Clarify the first step";
    case "minimum_version_first":
      return "Start with the minimum version";
    case "reduce_frequency":
      return "Reduce the weekly load";
    case "change_location":
      return "Change the session context";
    case "remove_distraction":
      return "Remove one distraction";
    default:
      return insight.title;
  }
}
