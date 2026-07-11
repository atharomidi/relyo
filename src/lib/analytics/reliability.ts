import type { CommitmentOccurrence, OccurrenceStatus } from "@/types/database";

export const RELIABILITY_SUCCESS_STATUSES = ["completed", "minimum_completed"] as const;
export const RELIABILITY_FAILURE_STATUSES = ["skipped", "missed", "abandoned"] as const;
export const START_SUCCESS_STATUSES = [
  "started",
  "paused",
  "completed",
  "minimum_completed",
  "partially_completed",
] as const;

export type ReliabilitySuccessStatus = (typeof RELIABILITY_SUCCESS_STATUSES)[number];
export type ReliabilityFailureStatus = (typeof RELIABILITY_FAILURE_STATUSES)[number];

export function calculateReliability(
  completed: number,
  minimumCompleted: number,
  eligible: number,
): number {
  if (!Number.isFinite(eligible) || eligible <= 0) {
    return 0;
  }

  const successes = Math.max(0, completed) + Math.max(0, minimumCompleted);
  return clampRatio(successes / eligible);
}

export function calculateStartReliability(started: number, eligible: number): number {
  if (!Number.isFinite(eligible) || eligible <= 0) {
    return 0;
  }

  return clampRatio(Math.max(0, started) / eligible);
}

export function isReliabilitySuccess(status: OccurrenceStatus): status is ReliabilitySuccessStatus {
  return RELIABILITY_SUCCESS_STATUSES.includes(status as ReliabilitySuccessStatus);
}

export function isReliabilityFailure(status: OccurrenceStatus): status is ReliabilityFailureStatus {
  return RELIABILITY_FAILURE_STATUSES.includes(status as ReliabilityFailureStatus);
}

export function isReliabilityEligible(status: OccurrenceStatus): boolean {
  return (
    isReliabilitySuccess(status) ||
    isReliabilityFailure(status) ||
    status === "partially_completed"
  );
}

export function countReliabilityOutcomes(occurrences: readonly CommitmentOccurrence[]): {
  completed: number;
  minimumCompleted: number;
  failures: number;
  partiallyCompleted: number;
  eligible: number;
  reliability: number;
} {
  const completed = occurrences.filter((occurrence) => occurrence.status === "completed").length;
  const minimumCompleted = occurrences.filter(
    (occurrence) => occurrence.status === "minimum_completed",
  ).length;
  const failures = occurrences.filter((occurrence) => isReliabilityFailure(occurrence.status)).length;
  const partiallyCompleted = occurrences.filter(
    (occurrence) => occurrence.status === "partially_completed",
  ).length;
  const eligible = completed + minimumCompleted + failures + partiallyCompleted;

  return {
    completed,
    minimumCompleted,
    failures,
    partiallyCompleted,
    eligible,
    reliability: calculateReliability(completed, minimumCompleted, eligible),
  };
}

export function countStartOutcomes(occurrences: readonly CommitmentOccurrence[]): {
  started: number;
  eligible: number;
  startReliability: number;
} {
  const eligibleOccurrences = occurrences.filter((occurrence) => isReliabilityEligible(occurrence.status));
  const started = eligibleOccurrences.filter(
    (occurrence) =>
      occurrence.actual_start_at !== null ||
      START_SUCCESS_STATUSES.includes(occurrence.status as (typeof START_SUCCESS_STATUSES)[number]),
  ).length;

  return {
    started,
    eligible: eligibleOccurrences.length,
    startReliability: calculateStartReliability(started, eligibleOccurrences.length),
  };
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}
