import type { BlockerCategory, CheckIn, CommitmentOccurrence } from "@/types/database";
import { updatePosteriorFromOccurrences, type BetaPosterior } from "./bayesian";
import { calculateDurationRatio, calculateStartDelayMs, median, medianRecoveryTime, medianStartDelay } from "./delays";
import { getConfidenceLabel } from "./evidence";
import { countReliabilityOutcomes, countStartOutcomes, isReliabilityFailure, isReliabilitySuccess } from "./reliability";
import {
  groupCompletionByDuration,
  groupCompletionByTimeOfDay,
  type CompletionGroup,
  type DurationBucket,
  type TimeOfDayBucket,
} from "./time-of-day";

export * from "./bayesian";
export * from "./delays";
export * from "./evidence";
export * from "./reliability";
export * from "./time-of-day";

export interface BlockerCount {
  category: BlockerCategory;
  count: number;
}

export interface WeeklySummaryMetrics {
  observationCount: number;
  completed: number;
  minimumCompleted: number;
  skipped: number;
  missed: number;
  abandoned: number;
  rescheduled: number;
  eligible: number;
  reliability: number;
  startReliability: number;
  medianStartDelayMs: number | null;
  medianDurationRatio: number | null;
  topBlockers: BlockerCount[];
  confidenceLabel: ReturnType<typeof getConfidenceLabel>;
  posterior: BetaPosterior;
}

export interface InsightsMetrics extends WeeklySummaryMetrics {
  timeOfDayGroups: CompletionGroup<TimeOfDayBucket>[];
  durationGroups: CompletionGroup<DurationBucket>[];
  averageEnergyRating: number | null;
  averageFocusRating: number | null;
  averageClarityRating: number | null;
  averageDifficultyRating: number | null;
  medianRecoveryTimeMs: number | null;
  rolling28DayReliability: { date: string; reliability: number; eligible: number }[];
}

export function computeWeeklySummary(
  occurrences: readonly CommitmentOccurrence[],
  checkIns: readonly CheckIn[] = [],
): WeeklySummaryMetrics {
  const reliabilityOutcomes = countReliabilityOutcomes(occurrences);
  const startOutcomes = countStartOutcomes(occurrences);
  const startDelays = occurrences
    .map((occurrence) => calculateStartDelayMs(occurrence.planned_start_at, occurrence.actual_start_at))
    .filter(isNumber);
  const durationRatios = occurrences
    .map((occurrence) =>
      calculateDurationRatio(occurrence.actual_duration_minutes, occurrence.estimated_duration_minutes),
    )
    .filter(isNumber);

  return {
    observationCount: reliabilityOutcomes.eligible,
    completed: reliabilityOutcomes.completed,
    minimumCompleted: reliabilityOutcomes.minimumCompleted,
    skipped: occurrences.filter((occurrence) => occurrence.status === "skipped").length,
    missed: occurrences.filter((occurrence) => occurrence.status === "missed").length,
    abandoned: occurrences.filter((occurrence) => occurrence.status === "abandoned").length,
    rescheduled: occurrences.filter((occurrence) => occurrence.status === "rescheduled").length,
    eligible: reliabilityOutcomes.eligible,
    reliability: reliabilityOutcomes.reliability,
    startReliability: startOutcomes.startReliability,
    medianStartDelayMs: medianStartDelay(startDelays),
    medianDurationRatio: median(durationRatios),
    topBlockers: getTopBlockers(occurrences, checkIns),
    confidenceLabel: getConfidenceLabel(reliabilityOutcomes.eligible),
    posterior: updatePosteriorFromOccurrences(occurrences),
  };
}

export function computeInsightsMetrics(
  occurrences: readonly CommitmentOccurrence[],
  checkIns: readonly CheckIn[] = [],
  timezone?: string,
): InsightsMetrics {
  const weeklySummary = computeWeeklySummary(occurrences, checkIns);

  return {
    ...weeklySummary,
    timeOfDayGroups: groupCompletionByTimeOfDay(occurrences, timezone),
    durationGroups: groupCompletionByDuration(occurrences),
    averageEnergyRating: average(checkIns.map((checkIn) => checkIn.energy_rating).filter(isNumber)),
    averageFocusRating: average(checkIns.map((checkIn) => checkIn.focus_rating).filter(isNumber)),
    averageClarityRating: average(checkIns.map((checkIn) => checkIn.clarity_rating).filter(isNumber)),
    averageDifficultyRating: average(checkIns.map((checkIn) => checkIn.perceived_difficulty).filter(isNumber)),
    medianRecoveryTimeMs: medianRecoveryTime(calculateRecoveryDurations(occurrences)),
    rolling28DayReliability: computeRolling28DayReliability(occurrences),
  };
}

export function computeRolling28DayReliability(
  occurrences: readonly CommitmentOccurrence[],
  asOf: Date = new Date(),
): { date: string; reliability: number; eligible: number }[] {
  const points: { date: string; reliability: number; eligible: number }[] = [];
  for (let offset = 27; offset >= 0; offset -= 1) {
    const end = new Date(asOf);
    end.setUTCHours(23, 59, 59, 999);
    end.setUTCDate(end.getUTCDate() - offset);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 27);
    start.setUTCHours(0, 0, 0, 0);
    const window = occurrences.filter((occurrence) => {
      const planned = Date.parse(occurrence.planned_start_at);
      return planned >= start.getTime() && planned <= end.getTime();
    });
    const outcomes = countReliabilityOutcomes(window);
    points.push({
      date: end.toISOString().slice(0, 10),
      reliability: outcomes.reliability,
      eligible: outcomes.eligible,
    });
  }
  return points;
}

export function calculateRecoveryDurations(
  occurrences: readonly CommitmentOccurrence[],
): number[] {
  const byPlannedStart = [...occurrences].sort(
    (left, right) => Date.parse(left.planned_start_at) - Date.parse(right.planned_start_at),
  );
  const recoveryDurations: number[] = [];

  for (let index = 0; index < byPlannedStart.length; index += 1) {
    const occurrence = byPlannedStart[index];
    if (!isReliabilityFailure(occurrence.status)) {
      continue;
    }

    const failedAt = Date.parse(occurrence.planned_start_at);
    const recovery = byPlannedStart
      .slice(index + 1)
      .find((candidate) => isReliabilitySuccess(candidate.status));

    if (!recovery) {
      continue;
    }

    const recoveredAt = Date.parse(recovery.planned_start_at);
    if (Number.isFinite(failedAt) && Number.isFinite(recoveredAt) && recoveredAt >= failedAt) {
      recoveryDurations.push(recoveredAt - failedAt);
    }
  }

  return recoveryDurations;
}

function getTopBlockers(
  occurrences: readonly CommitmentOccurrence[],
  checkIns: readonly CheckIn[],
): BlockerCount[] {
  const counts = new Map<BlockerCategory, number>();

  for (const blocker of [
    ...checkIns.map((checkIn) => checkIn.primary_blocker),
    ...checkIns.flatMap((checkIn) => checkIn.secondary_blockers ?? []),
  ]) {
    if (!blocker) {
      continue;
    }

    counts.set(blocker, (counts.get(blocker) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((left, right) => right.count - left.count || left.category.localeCompare(right.category));
}

function average(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
