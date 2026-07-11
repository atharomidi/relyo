export function medianStartDelay(delaysMs: readonly number[]): number | null {
  return median(delaysMs.filter(isFiniteNumber));
}

export function calculateDurationRatio(actual: number | null | undefined, estimated: number | null | undefined): number | null {
  if (!isFiniteNumber(actual) || !isFiniteNumber(estimated) || estimated <= 0 || actual < 0) {
    return null;
  }

  return actual / estimated;
}

export function medianRecoveryTime(recoveryDurationsMs: readonly number[]): number | null {
  return median(recoveryDurationsMs.filter((duration) => isFiniteNumber(duration) && duration >= 0));
}

export function calculateStartDelayMs(
  plannedStartAt: string | null | undefined,
  actualStartAt: string | null | undefined,
): number | null {
  if (!plannedStartAt || !actualStartAt) {
    return null;
  }

  const plannedMs = Date.parse(plannedStartAt);
  const actualMs = Date.parse(actualStartAt);

  if (!Number.isFinite(plannedMs) || !Number.isFinite(actualMs)) {
    return null;
  }

  return actualMs - plannedMs;
}

export function median(values: readonly number[]): number | null {
  const sorted = values.filter(isFiniteNumber).toSorted((left, right) => left - right);

  if (sorted.length === 0) {
    return null;
  }

  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }

  return (sorted[middle - 1] + sorted[middle]) / 2;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
