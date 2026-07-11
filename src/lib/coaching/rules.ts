import {
  calculateRecoveryDurations,
  computeWeeklySummary,
  groupCompletionByDuration,
  groupCompletionByTimeOfDay,
} from "@/lib/analytics";
import { calculateDurationRatio, median, medianRecoveryTime } from "@/lib/analytics/delays";
import { getConfidenceLabel } from "@/lib/analytics/evidence";
import { isReliabilityEligible, isReliabilityFailure, isReliabilitySuccess } from "@/lib/analytics/reliability";
import type {
  BlockerCategory,
  CheckIn,
  Commitment,
  CommitmentOccurrence,
  ConfidenceLabel,
} from "@/types/database";
import { BLOCKER_LABELS } from "@/types/database";

export interface CoachingInsightCandidate {
  insightType: string;
  title: string;
  observation: string;
  evidenceCount: number;
  confidenceLabel: ConfidenceLabel;
  recommendation: string;
  experimentSuggestion?: string;
  explanation: string;
  metadata?: Record<string, unknown>;
  priority: number;
}

export interface CoachingRulesInput {
  occurrences: readonly CommitmentOccurrence[];
  checkIns?: readonly CheckIn[];
  commitments?: readonly Commitment[];
  timezone?: string;
}

export type CoachingRule = (input: CoachingRulesInput) => CoachingInsightCandidate | null;

export const coachingRules: readonly CoachingRule[] = [
  morningVsEveningPerformanceRule,
  longSessionsVsShortSessionsRule,
  unclearFirstStepsRule,
  repeatedLowEnergySchedulingRule,
  overcommitmentRule,
  frequentReschedulingRule,
  poorDurationEstimationRule,
  slowRecoveryAfterMissedRule,
  repeatedBlockerCategoryRule,
  strongMinimumVersionAdherenceRule,
];

export function morningVsEveningPerformanceRule({
  occurrences,
  timezone,
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const groups = groupCompletionByTimeOfDay(occurrences, timezone);
  const morning = groups.find((group) => group.bucket === "morning");
  const evening = groups.find((group) => group.bucket === "evening");

  if (!morning || !evening) {
    return null;
  }

  const difference = morning.completionRate - evening.completionRate;
  if (Math.abs(difference) < 0.25) {
    return null;
  }

  const betterBucket = difference > 0 ? "morning" : "evening";
  const weakerBucket = difference > 0 ? "evening" : "morning";
  const evidenceCount = morning.observations + evening.observations;

  return candidate({
    insightType: "time_of_day_performance",
    title: `${capitalize(betterBucket)} sessions are working better`,
    observation: `${capitalize(betterBucket)} completion is ${formatPercent(
      Math.max(morning.completionRate, evening.completionRate),
    )}, compared with ${formatPercent(Math.min(morning.completionRate, evening.completionRate))} in the ${weakerBucket}.`,
    evidenceCount,
    recommendation: `Favor ${betterBucket} scheduling for commitments that need consistency.`,
    experimentSuggestion: `Move one ${weakerBucket} commitment to the ${betterBucket} for two weeks.`,
    explanation: "The comparison only uses completed, minimum-completed, skipped, missed, and abandoned occurrences, and each time bucket has at least three observations.",
    metadata: { morning, evening, difference },
    priority: 85,
  });
}

export function longSessionsVsShortSessionsRule({
  occurrences,
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const groups = groupCompletionByDuration(occurrences);
  const shortGroups = groups.filter((group) => group.bucket === "0-15" || group.bucket === "16-30");
  const longGroups = groups.filter((group) => group.bucket === "31-60" || group.bucket === "60+");
  const short = combineGroups(shortGroups);
  const long = combineGroups(longGroups);

  if (!short || !long || short.observations < 3 || long.observations < 3) {
    return null;
  }

  const difference = short.completionRate - long.completionRate;
  if (difference < 0.25) {
    return null;
  }

  return candidate({
    insightType: "duration_performance",
    title: "Shorter sessions are more reliable",
    observation: `Sessions up to 30 minutes are completed ${formatPercent(short.completionRate)} of the time, compared with ${formatPercent(long.completionRate)} for longer sessions.`,
    evidenceCount: short.observations + long.observations,
    recommendation: "Reduce the planned duration or split longer commitments into smaller starts.",
    experimentSuggestion: "Try a 25-minute version of one long commitment for the next three attempts.",
    explanation: "Duration buckets are compared only when both short and long groups have enough observations.",
    metadata: { short, long, difference },
    priority: 80,
  });
}

export function unclearFirstStepsRule({
  checkIns = [],
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const lowClarity = checkIns.filter(
    (checkIn) => checkIn.check_in_type === "before" && isLowRating(checkIn.clarity_rating),
  );

  if (lowClarity.length < 3) {
    return null;
  }

  return candidate({
    insightType: "unclear_first_steps",
    title: "First steps are often unclear",
    observation: `${lowClarity.length} before-session check-ins had low clarity ratings.`,
    evidenceCount: lowClarity.length,
    recommendation: "Define the first physical action before the scheduled time arrives.",
    experimentSuggestion: "Rewrite one commitment with a first step that can be done in under two minutes.",
    explanation: "Low clarity before starting is a strong signal that the commitment needs a simpler launch point.",
    metadata: { checkInIds: lowClarity.map((checkIn) => checkIn.id) },
    priority: 78,
  });
}

export function repeatedLowEnergySchedulingRule({
  checkIns = [],
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const lowEnergy = checkIns.filter(
    (checkIn) => checkIn.check_in_type === "before" && isLowRating(checkIn.energy_rating),
  );

  if (lowEnergy.length < 3) {
    return null;
  }

  return candidate({
    insightType: "low_energy_scheduling",
    title: "Several sessions start with low energy",
    observation: `${lowEnergy.length} before-session check-ins reported low energy.`,
    evidenceCount: lowEnergy.length,
    recommendation: "Schedule demanding commitments at a higher-energy time, or make the minimum version the default on low-energy days.",
    experimentSuggestion: "Move one commitment to a higher-energy window for the next week.",
    explanation: "Repeated low energy before a session suggests the schedule may be fighting your natural capacity.",
    metadata: { checkInIds: lowEnergy.map((checkIn) => checkIn.id) },
    priority: 74,
  });
}

export function overcommitmentRule({
  occurrences,
  commitments = [],
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const activeCommitments = commitments.filter((commitment) => commitment.status === "active").length;
  const eligible = occurrences.filter((occurrence) => isReliabilityEligible(occurrence.status));
  const skippedOrMissed = eligible.filter(
    (occurrence) => occurrence.status === "skipped" || occurrence.status === "missed",
  );
  const skipRate = eligible.length > 0 ? skippedOrMissed.length / eligible.length : 0;
  const hasEvidence = eligible.length >= 5 && (activeCommitments >= 5 || skipRate >= 0.3);

  if (!hasEvidence) {
    return null;
  }

  return candidate({
    insightType: "overcommitment",
    title: "The current load may be too high",
    observation: `${activeCommitments} active commitments and a ${formatPercent(skipRate)} skip/miss rate suggest the plan may be crowded.`,
    evidenceCount: Math.max(activeCommitments, eligible.length),
    recommendation: "Pause or reduce one lower-priority commitment before adding anything new.",
    experimentSuggestion: "Run a one-week lighter plan with one commitment paused or reduced.",
    explanation: "A high number of active commitments combined with skipped or missed occurrences usually points to capacity, not motivation.",
    metadata: { activeCommitments, skipRate, eligible: eligible.length },
    priority: 90,
  });
}

export function frequentReschedulingRule({
  occurrences,
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const rescheduled = occurrences.filter((occurrence) => occurrence.status === "rescheduled");
  const scheduledOrResolved = occurrences.filter(
    (occurrence) => occurrence.status === "rescheduled" || isReliabilityEligible(occurrence.status),
  );
  const rescheduleRate =
    scheduledOrResolved.length > 0 ? rescheduled.length / scheduledOrResolved.length : 0;

  if (rescheduled.length < 3 && rescheduleRate < 0.2) {
    return null;
  }

  return candidate({
    insightType: "frequent_rescheduling",
    title: "Sessions are being moved often",
    observation: `${rescheduled.length} occurrences were rescheduled (${formatPercent(rescheduleRate)} of scheduled or resolved occurrences).`,
    evidenceCount: rescheduled.length,
    recommendation: "Choose fewer default times and reserve them for commitments you can protect.",
    experimentSuggestion: "Move one often-rescheduled commitment to a time with fewer interruptions.",
    explanation: "Rescheduled occurrences are excluded from reliability until their replacement resolves, but frequent movement is still useful scheduling evidence.",
    metadata: { rescheduled: rescheduled.length, rescheduleRate },
    priority: 72,
  });
}

export function poorDurationEstimationRule({
  occurrences,
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const ratios = occurrences
    .map((occurrence) =>
      calculateDurationRatio(occurrence.actual_duration_minutes, occurrence.estimated_duration_minutes),
    )
    .filter(isNumber);
  const highRatios = ratios.filter((ratio) => ratio > 1.4);
  const medianRatio = median(ratios);

  if (highRatios.length < 3 || medianRatio === null || medianRatio <= 1.4) {
    return null;
  }

  return candidate({
    insightType: "poor_duration_estimation",
    title: "Sessions are taking longer than planned",
    observation: `${highRatios.length} completed sessions ran more than 40% over the estimate; median ratio is ${medianRatio.toFixed(1)}x.`,
    evidenceCount: highRatios.length,
    recommendation: "Increase the estimate or shrink the planned scope so the calendar reflects the real effort.",
    experimentSuggestion: "For the next week, plan this type of session at 75% of its usual scope.",
    explanation: "When actual duration repeatedly exceeds estimates, future sessions become easier to skip because the plan feels inaccurate.",
    metadata: { medianRatio, highRatioCount: highRatios.length },
    priority: 76,
  });
}

export function slowRecoveryAfterMissedRule({
  occurrences,
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const recoveryDurations = calculateRecoveryDurations(
    occurrences.filter(
      (occurrence) => occurrence.status === "missed" || isReliabilitySuccess(occurrence.status),
    ),
  );
  const medianRecovery = medianRecoveryTime(recoveryDurations);
  const twoDaysMs = 48 * 60 * 60 * 1000;

  if (recoveryDurations.length < 3 || medianRecovery === null || medianRecovery <= twoDaysMs) {
    return null;
  }

  return candidate({
    insightType: "slow_recovery_after_missed",
    title: "Missed sessions take time to recover from",
    observation: `After missed sessions, the median time to the next success is ${formatDuration(medianRecovery)}.`,
    evidenceCount: recoveryDurations.length,
    recommendation: "Create a tiny recovery action for the day after a miss.",
    experimentSuggestion: "After the next miss, do only the minimum version within 24 hours.",
    explanation: "The goal is not to avoid every miss, but to shorten the time between a miss and the next successful action.",
    metadata: { medianRecoveryMs: medianRecovery, recoveryCount: recoveryDurations.length },
    priority: 82,
  });
}

export function repeatedBlockerCategoryRule({
  occurrences,
  checkIns = [],
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const summary = computeWeeklySummary(occurrences, checkIns);
  const topBlocker = summary.topBlockers[0];

  if (!topBlocker || topBlocker.count < 3) {
    return null;
  }

  const label = BLOCKER_LABELS[topBlocker.category];

  return candidate({
    insightType: "repeated_blocker",
    title: `${label} is the most common blocker`,
    observation: `${label} appeared ${topBlocker.count} times in recent occurrences or check-ins.`,
    evidenceCount: topBlocker.count,
    recommendation: blockerRecommendation(topBlocker.category),
    experimentSuggestion: blockerExperiment(topBlocker.category),
    explanation: "Repeated blocker categories are treated as environmental or planning signals that can be adjusted with a small experiment.",
    metadata: { blocker: topBlocker },
    priority: 84,
  });
}

export function strongMinimumVersionAdherenceRule({
  occurrences,
}: CoachingRulesInput): CoachingInsightCandidate | null {
  const eligible = occurrences.filter((occurrence) => isReliabilityEligible(occurrence.status));
  const minimumCompleted = eligible.filter((occurrence) => occurrence.status === "minimum_completed");
  const failures = eligible.filter((occurrence) => isReliabilityFailure(occurrence.status));

  if (minimumCompleted.length < 3 || minimumCompleted.length <= failures.length) {
    return null;
  }

  return candidate({
    insightType: "minimum_version_adherence",
    title: "Minimum versions are preserving momentum",
    observation: `${minimumCompleted.length} recent occurrences used the minimum version, outnumbering ${failures.length} skipped, missed, or abandoned attempts.`,
    evidenceCount: minimumCompleted.length,
    recommendation: "Keep the minimum version visible and use it intentionally on constrained days.",
    experimentSuggestion: "Plan the minimum version first for one commitment next week, then expand only if energy is available.",
    explanation: "Minimum completion still counts as success because it protects the habit loop and keeps the commitment alive.",
    metadata: { minimumCompleted: minimumCompleted.length, failures: failures.length },
    priority: 70,
  });
}

function candidate(input: Omit<CoachingInsightCandidate, "confidenceLabel">): CoachingInsightCandidate {
  return {
    ...input,
    confidenceLabel: getConfidenceLabel(input.evidenceCount),
  };
}

function combineGroups<TBucket extends string>(
  groups: readonly { bucket: TBucket; observations: number; successes: number }[],
): { observations: number; successes: number; completionRate: number } | null {
  const observations = groups.reduce((sum, group) => sum + group.observations, 0);
  const successes = groups.reduce((sum, group) => sum + group.successes, 0);

  if (observations === 0) {
    return null;
  }

  return { observations, successes, completionRate: successes / observations };
}

function isLowRating(value: number | null): boolean {
  return typeof value === "number" && value <= 2;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatDuration(durationMs: number): string {
  const hours = durationMs / (60 * 60 * 1000);

  if (hours < 48) {
    return `${Math.round(hours)} hours`;
  }

  return `${Math.round(hours / 24)} days`;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function blockerRecommendation(category: BlockerCategory): string {
  switch (category) {
    case "not_enough_time":
      return "Reduce the planned scope or reserve a more protected time block.";
    case "low_energy":
      return "Move the commitment to a higher-energy window or make the minimum version the default.";
    case "forgot":
      return "Add a stronger reminder and connect the session to an existing routine.";
    case "task_too_large":
      return "Split the task into a smaller first session with a visible stopping point.";
    case "first_step_unclear":
      return "Write the first concrete action before the session starts.";
    case "distraction":
      return "Remove the most common distraction before the planned start time.";
    case "unexpected_interruption":
      return "Choose a less interruptible window or add a backup slot.";
    case "anxiety_or_avoidance":
      return "Lower the activation energy and start with a non-threatening minimum version.";
    case "competing_priority":
      return "Explicitly choose which priority wins before the week starts.";
    case "poor_timing":
      return "Move the commitment to a time that better fits your day.";
    case "lost_interest":
      return "Revisit whether the commitment still matters or needs a new reason.";
    case "physical_limitation":
      return "Adjust the commitment to match current physical capacity.";
    case "other":
      return "Review the notes and turn the repeated blocker into a specific planning change.";
  }
}

function blockerExperiment(category: BlockerCategory): string {
  switch (category) {
    case "low_energy":
      return "Try a different time of day for the next three attempts.";
    case "task_too_large":
    case "anxiety_or_avoidance":
      return "Try the minimum version first for the next three attempts.";
    case "first_step_unclear":
      return "Define a clearer first step before scheduling the next attempt.";
    case "distraction":
      return "Remove one distraction before the next three attempts.";
    case "poor_timing":
    case "unexpected_interruption":
      return "Move this commitment to a less interrupted location or time.";
    default:
      return "Change one planning variable for the next three attempts and compare completion.";
  }
}
