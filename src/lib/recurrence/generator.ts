import { addDays, addMinutes, format, isAfter, isBefore, parseISO } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import type { Commitment, FrequencyType } from "@/types/database";

export type GenerateOccurrencesCommitment = Pick<
  Commitment,
  | "preferred_days"
  | "preferred_time"
  | "expected_duration_minutes"
  | "frequency_type"
  | "target_per_week"
  | "start_date"
  | "end_date"
>;

export interface GenerateOccurrencesInput {
  commitment: GenerateOccurrencesCommitment;
  timezone?: string;
  existingPlannedStartAts?: readonly string[];
  now?: Date;
  daysAhead?: number;
}

export interface GeneratedOccurrence {
  planned_start_at: string;
  planned_end_at: string;
  estimated_duration_minutes: number;
}

const DEFAULT_DAYS_AHEAD = 28;
const DEFAULT_PREFERRED_TIME = "09:00";

export function generateOccurrences(input: GenerateOccurrencesInput): GeneratedOccurrence[] {
  const {
    commitment,
    timezone: timezoneInput,
    existingPlannedStartAts = [],
    now = new Date(),
    daysAhead = DEFAULT_DAYS_AHEAD,
  } = input;
  const timezone = timezoneInput || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const preferredTime = normalizeTime(commitment.preferred_time ?? DEFAULT_PREFERRED_TIME);
  const durationMinutes = Math.max(1, commitment.expected_duration_minutes);
  const todayKey = localDateKey(now, timezone);
  const startDateKey = dateKeyFromInput(commitment.start_date, timezone);
  const windowStart = maxDateKey(todayKey, startDateKey);
  const windowEnd = format(addDays(parseISO(`${todayKey}T00:00:00`), Math.max(0, daysAhead - 1)), "yyyy-MM-dd");
  const existingKeys = buildExistingKeys(existingPlannedStartAts, timezone);
  const generated: GeneratedOccurrence[] = [];

  for (let offset = 0; offset < daysAhead; offset += 1) {
    const localDate = addDays(parseISO(`${windowStart}T00:00:00`), offset);
    const dateKey = format(localDate, "yyyy-MM-dd");

    if (dateKey > windowEnd || isOutsideCommitmentWindow(dateKey, commitment, timezone)) {
      continue;
    }

    if (commitment.frequency_type === "once" && dateKey !== startDateKey) {
      continue;
    }

    if (!shouldGenerateForDate(dateKey, commitment.frequency_type, commitment.preferred_days, commitment.target_per_week)) {
      continue;
    }

    const plannedStart = localDateTimeToUtc(dateKey, preferredTime, timezone);
    if (!isAfter(plannedStart, now) && !isSameUpcomingMinute(plannedStart, now)) {
      continue;
    }

    const duplicateKey = localDateTimeKey(plannedStart, timezone);
    if (existingKeys.has(plannedStart.toISOString()) || existingKeys.has(duplicateKey)) {
      continue;
    }

    const plannedEnd = addMinutes(plannedStart, durationMinutes);
    generated.push({
      planned_start_at: plannedStart.toISOString(),
      planned_end_at: plannedEnd.toISOString(),
      estimated_duration_minutes: durationMinutes,
    });

    if (commitment.frequency_type === "once") {
      break;
    }
  }

  return generated;
}

function shouldGenerateForDate(
  dateKey: string,
  frequencyType: FrequencyType,
  preferredDays: readonly number[] | null,
  targetPerWeek: number | null,
): boolean {
  if (frequencyType === "once") {
    return true;
  }

  if (frequencyType === "daily") {
    return true;
  }

  const day = parseISO(`${dateKey}T00:00:00`).getDay();
  const normalizedPreferredDays = normalizePreferredDays(preferredDays);

  if (frequencyType === "weekly") {
    return normalizedPreferredDays.includes(day);
  }

  const selectedDays = selectCustomDays(normalizedPreferredDays, targetPerWeek);
  return selectedDays.includes(day);
}

function normalizePreferredDays(preferredDays: readonly number[] | null): number[] {
  const days = preferredDays?.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6) ?? [];

  if (days.length === 0) {
    return [1];
  }

  return [...new Set(days)].sort((left, right) => left - right);
}

function selectCustomDays(preferredDays: readonly number[], targetPerWeek: number | null): number[] {
  const target = Math.max(1, Math.min(7, Math.trunc(targetPerWeek ?? preferredDays.length)));

  if (preferredDays.length >= target) {
    return preferredDays.slice(0, target);
  }

  const selected = new Set(preferredDays);
  const fallbackDays = [1, 3, 5, 2, 4, 6, 0];

  for (const day of fallbackDays) {
    selected.add(day);
    if (selected.size >= target) {
      break;
    }
  }

  return [...selected].sort((left, right) => left - right);
}

function isOutsideCommitmentWindow(
  dateKey: string,
  commitment: GenerateOccurrencesCommitment,
  timezone: string,
): boolean {
  const startKey = dateKeyFromInput(commitment.start_date, timezone);
  if (dateKey < startKey) {
    return true;
  }

  if (!commitment.end_date) {
    return false;
  }

  return dateKey > dateKeyFromInput(commitment.end_date, timezone);
}

function buildExistingKeys(existingPlannedStartAts: readonly string[], timezone: string): Set<string> {
  const keys = new Set<string>();

  for (const plannedStartAt of existingPlannedStartAts) {
    const parsed = new Date(plannedStartAt);

    if (Number.isNaN(parsed.getTime())) {
      continue;
    }

    keys.add(parsed.toISOString());
    keys.add(localDateTimeKey(parsed, timezone));
  }

  return keys;
}

function localDateTimeToUtc(dateKey: string, time: string, timezone: string): Date {
  return fromZonedTime(`${dateKey}T${time}:00`, timezone);
}

function localDateTimeKey(date: Date, timezone: string): string {
  const zoned = toZonedTime(date, timezone);

  return format(zoned, "yyyy-MM-dd'T'HH:mm");
}

function localDateKey(date: Date, timezone: string): string {
  return format(toZonedTime(date, timezone), "yyyy-MM-dd");
}

function dateKeyFromInput(value: string, timezone: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date: ${value}`);
  }

  return localDateKey(parsed, timezone);
}

function normalizeTime(time: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) {
    return DEFAULT_PREFERRED_TIME;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return DEFAULT_PREFERRED_TIME;
  }

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function maxDateKey(left: string, right: string): string {
  return left > right ? left : right;
}

function isSameUpcomingMinute(plannedStart: Date, now: Date): boolean {
  const plannedMinute = Math.floor(plannedStart.getTime() / 60000);
  const nowMinute = Math.floor(now.getTime() / 60000);

  return plannedMinute === nowMinute && !isBefore(plannedStart, now);
}
