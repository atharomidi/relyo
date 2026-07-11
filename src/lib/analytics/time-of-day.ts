import type { CommitmentOccurrence } from "@/types/database";
import { isReliabilityEligible, isReliabilitySuccess } from "./reliability";

export type TimeOfDayBucket = "morning" | "afternoon" | "evening";
export type DurationBucket = "0-15" | "16-30" | "31-60" | "60+";

export interface CompletionGroup<TBucket extends string> {
  bucket: TBucket;
  observations: number;
  successes: number;
  completionRate: number;
}

const TIME_OF_DAY_BUCKETS: TimeOfDayBucket[] = ["morning", "afternoon", "evening"];
const DURATION_BUCKETS: DurationBucket[] = ["0-15", "16-30", "31-60", "60+"];
const MIN_COMPARABLE_OBSERVATIONS = 3;

export function getTimeOfDayBucket(date: Date | string, timezone?: string): TimeOfDayBucket {
  const parsedDate = typeof date === "string" ? new Date(date) : date;
  const hour = timezone ? getHourInTimezone(parsedDate, timezone) : parsedDate.getHours();

  if (hour < 12) {
    return "morning";
  }

  if (hour < 17) {
    return "afternoon";
  }

  return "evening";
}

export function groupCompletionByTimeOfDay(
  occurrences: readonly CommitmentOccurrence[],
  timezone?: string,
): CompletionGroup<TimeOfDayBucket>[] {
  const groups = initializeGroups(TIME_OF_DAY_BUCKETS);

  for (const occurrence of occurrences) {
    if (!isReliabilityEligible(occurrence.status)) {
      continue;
    }

    const bucket = getTimeOfDayBucket(occurrence.planned_start_at, timezone);
    addOccurrence(groups, bucket, occurrence);
  }

  return comparableGroups(groups, TIME_OF_DAY_BUCKETS);
}

export function groupCompletionByDuration(
  occurrences: readonly CommitmentOccurrence[],
): CompletionGroup<DurationBucket>[] {
  const groups = initializeGroups(DURATION_BUCKETS);

  for (const occurrence of occurrences) {
    if (!isReliabilityEligible(occurrence.status)) {
      continue;
    }

    const bucket = getDurationBucket(occurrence.estimated_duration_minutes);
    addOccurrence(groups, bucket, occurrence);
  }

  return comparableGroups(groups, DURATION_BUCKETS);
}

export function getDurationBucket(durationMinutes: number): DurationBucket {
  if (durationMinutes <= 15) {
    return "0-15";
  }

  if (durationMinutes <= 30) {
    return "16-30";
  }

  if (durationMinutes <= 60) {
    return "31-60";
  }

  return "60+";
}

function initializeGroups<TBucket extends string>(
  buckets: readonly TBucket[],
): Record<TBucket, CompletionGroup<TBucket>> {
  return buckets.reduce(
    (groups, bucket) => ({
      ...groups,
      [bucket]: { bucket, observations: 0, successes: 0, completionRate: 0 },
    }),
    {} as Record<TBucket, CompletionGroup<TBucket>>,
  );
}

function addOccurrence<TBucket extends string>(
  groups: Record<TBucket, CompletionGroup<TBucket>>,
  bucket: TBucket,
  occurrence: CommitmentOccurrence,
): void {
  groups[bucket].observations += 1;
  if (isReliabilitySuccess(occurrence.status)) {
    groups[bucket].successes += 1;
  }

  groups[bucket].completionRate = groups[bucket].successes / groups[bucket].observations;
}

function comparableGroups<TBucket extends string>(
  groups: Record<TBucket, CompletionGroup<TBucket>>,
  buckets: readonly TBucket[],
): CompletionGroup<TBucket>[] {
  return buckets
    .map((bucket) => groups[bucket])
    .filter((group) => group.observations >= MIN_COMPARABLE_OBSERVATIONS);
}

function getHourInTimezone(date: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value);

  return Number.isFinite(hour) ? hour : date.getHours();
}
