import { describe, expect, it } from "vitest";

import {
  generateCoachingInsights,
  selectPrimaryInsight,
  type CoachingInsightCandidate,
} from "@/lib/coaching/engine";
import { morningVsEveningPerformanceRule } from "@/lib/coaching/rules";
import { occurrence } from "./fixtures";

function candidate(
  overrides: Partial<CoachingInsightCandidate> = {},
): CoachingInsightCandidate {
  return {
    insightType: "test_insight",
    title: "Test insight",
    observation: "Observation",
    evidenceCount: 6,
    confidenceLabel: "emerging",
    recommendation: "Recommendation",
    explanation: "Explanation",
    priority: 50,
    ...overrides,
  };
}

describe("coaching insight selection", () => {
  it("selectPrimaryInsight picks the highest-priority candidate with enough evidence", () => {
    const selected = selectPrimaryInsight([
      candidate({
        insightType: "high_priority_without_evidence",
        priority: 100,
        evidenceCount: 2,
        confidenceLabel: "insufficient",
      }),
      candidate({ insightType: "lower_priority", priority: 20, evidenceCount: 13 }),
      candidate({ insightType: "highest_eligible_priority", priority: 80, evidenceCount: 6 }),
    ]);

    expect(selected?.insightType).toBe("highest_eligible_priority");
  });

  it("uses evidence count and insight type as deterministic tie-breakers", () => {
    const selected = selectPrimaryInsight([
      candidate({ insightType: "zeta", priority: 80, evidenceCount: 6 }),
      candidate({ insightType: "alpha", priority: 80, evidenceCount: 6 }),
      candidate({ insightType: "more_evidence", priority: 80, evidenceCount: 7 }),
    ]);

    expect(selected?.insightType).toBe("more_evidence");
  });

  it("fires the morning-versus-evening rule when both buckets have enough data", () => {
    const occurrences = [
      occurrence({ id: "morning-1", planned_start_at: "2026-01-05T09:00:00.000Z", status: "completed" }),
      occurrence({ id: "morning-2", planned_start_at: "2026-01-06T09:00:00.000Z", status: "completed" }),
      occurrence({ id: "morning-3", planned_start_at: "2026-01-07T09:00:00.000Z", status: "minimum_completed" }),
      occurrence({ id: "evening-1", planned_start_at: "2026-01-05T19:00:00.000Z", status: "missed" }),
      occurrence({ id: "evening-2", planned_start_at: "2026-01-06T19:00:00.000Z", status: "skipped" }),
      occurrence({ id: "evening-3", planned_start_at: "2026-01-07T19:00:00.000Z", status: "abandoned" }),
    ];

    const insight = morningVsEveningPerformanceRule({ occurrences, timezone: "UTC" });

    expect(insight).toMatchObject({
      insightType: "time_of_day_performance",
      evidenceCount: 6,
      confidenceLabel: "emerging",
      priority: 85,
    });
    expect(insight?.title).toContain("Morning");
  });

  it("returns a single primary insight from generateCoachingInsights", () => {
    const insight = generateCoachingInsights({
      occurrences: [],
      rules: [
        () => candidate({ insightType: "first", priority: 10 }),
        () => candidate({ insightType: "second", priority: 90 }),
      ],
    });

    expect(insight).not.toBeNull();
    expect(Array.isArray(insight)).toBe(false);
    expect(insight?.insightType).toBe("second");
  });

  it("returns null when all candidates have insufficient data", () => {
    expect(
      selectPrimaryInsight([
        candidate({ confidenceLabel: "insufficient", evidenceCount: 2, priority: 100 }),
        null,
        undefined,
      ]),
    ).toBeNull();

    expect(generateCoachingInsights({ occurrences: [], rules: [] })).toBeNull();
    expect(morningVsEveningPerformanceRule({ occurrences: [], timezone: "UTC" })).toBeNull();
  });
});
