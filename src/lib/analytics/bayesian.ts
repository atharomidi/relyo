import type { CommitmentOccurrence } from "@/types/database";
import { isReliabilityFailure, isReliabilitySuccess } from "./reliability";

export interface BetaPosterior {
  alpha: number;
  beta: number;
  mean: number;
  credibleInterval95: [low: number, high: number];
}

const PRIOR_ALPHA = 2;
const PRIOR_BETA = 2;
const NORMAL_95_Z = 1.959963984540054;

export function updatePosterior(successes: number, failures: number): BetaPosterior {
  const safeSuccesses = Math.max(0, Math.trunc(successes));
  const safeFailures = Math.max(0, Math.trunc(failures));
  const alpha = PRIOR_ALPHA + safeSuccesses;
  const beta = PRIOR_BETA + safeFailures;
  const mean = alpha / (alpha + beta);
  const variance = (alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1));
  const standardDeviation = Math.sqrt(variance);

  return {
    alpha,
    beta,
    mean,
    credibleInterval95: [
      clampProbability(mean - NORMAL_95_Z * standardDeviation),
      clampProbability(mean + NORMAL_95_Z * standardDeviation),
    ],
  };
}

export function updatePosteriorFromOccurrences(
  occurrences: readonly CommitmentOccurrence[],
): BetaPosterior {
  const successes = occurrences.filter((occurrence) => isReliabilitySuccess(occurrence.status)).length;
  const failures = occurrences.filter((occurrence) => isReliabilityFailure(occurrence.status)).length;

  return updatePosterior(successes, failures);
}

function clampProbability(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}
