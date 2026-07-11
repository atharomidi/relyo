import { describe, expect, it } from "vitest";

import {
  generateOccurrences,
  type GenerateOccurrencesCommitment,
} from "@/lib/recurrence/generator";

const now = new Date("2026-01-05T08:00:00.000Z");

function commitment(
  overrides: Partial<GenerateOccurrencesCommitment> = {},
): GenerateOccurrencesCommitment {
  return {
    preferred_days: [1],
    preferred_time: "09:00",
    expected_duration_minutes: 30,
    frequency_type: "weekly",
    target_per_week: null,
    start_date: "2026-01-05",
    end_date: null,
    ...overrides,
  };
}

function plannedDateKeys(occurrences: ReturnType<typeof generateOccurrences>): string[] {
  return occurrences.map((occurrence) => occurrence.planned_start_at.slice(0, 10));
}

describe("recurrence generation", () => {
  it("generates weekly occurrences on preferred days", () => {
    const occurrences = generateOccurrences({
      commitment: commitment({ preferred_days: [1, 3] }),
      timezone: "UTC",
      now,
      daysAhead: 7,
    });

    expect(plannedDateKeys(occurrences)).toEqual(["2026-01-05", "2026-01-07"]);
    expect(occurrences.every((occurrence) => occurrence.estimated_duration_minutes === 30)).toBe(true);
  });

  it("generates daily occurrences", () => {
    const occurrences = generateOccurrences({
      commitment: commitment({ frequency_type: "daily", preferred_days: [] }),
      timezone: "UTC",
      now,
      daysAhead: 3,
    });

    expect(plannedDateKeys(occurrences)).toEqual([
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
    ]);
  });

  it("generates one occurrence for once frequency", () => {
    const occurrences = generateOccurrences({
      commitment: commitment({
        frequency_type: "once",
        start_date: "2026-01-06",
      }),
      timezone: "UTC",
      now,
      daysAhead: 14,
    });

    expect(plannedDateKeys(occurrences)).toEqual(["2026-01-06"]);
  });

  it("avoids duplicates with existing planned start times", () => {
    const occurrences = generateOccurrences({
      commitment: commitment({ frequency_type: "daily", preferred_days: [] }),
      timezone: "UTC",
      now,
      daysAhead: 3,
      existingPlannedStartAts: ["2026-01-05T09:00:00.000Z"],
    });

    expect(plannedDateKeys(occurrences)).toEqual(["2026-01-06", "2026-01-07"]);
  });

  it("respects the default 28-day generation window", () => {
    const occurrences = generateOccurrences({
      commitment: commitment({ frequency_type: "daily", preferred_days: [] }),
      timezone: "UTC",
      now,
    });

    expect(occurrences).toHaveLength(28);
    expect(plannedDateKeys(occurrences).at(0)).toBe("2026-01-05");
    expect(plannedDateKeys(occurrences).at(-1)).toBe("2026-02-01");
  });

  it("does not generate far-past occurrences from an old start date", () => {
    const occurrences = generateOccurrences({
      commitment: commitment({
        frequency_type: "daily",
        preferred_days: [],
        preferred_time: "07:00",
        start_date: "2020-01-01",
      }),
      timezone: "UTC",
      now,
      daysAhead: 2,
    });

    expect(plannedDateKeys(occurrences)).toEqual(["2026-01-06"]);
    expect(occurrences.every((occurrence) => new Date(occurrence.planned_start_at) > now)).toBe(true);
  });
});
