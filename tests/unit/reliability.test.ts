import { describe, expect, it } from "vitest";

import {
  calculateReliability,
  calculateStartReliability,
  countReliabilityOutcomes,
  countStartOutcomes,
} from "@/lib/analytics/reliability";
import { occurrence } from "./fixtures";

describe("reliability analytics", () => {
  it("calculates completion reliability from completed and minimum-completed successes", () => {
    expect(calculateReliability(3, 1, 8)).toBe(0.5);
  });

  it("returns 0 reliability when there are no eligible observations", () => {
    expect(calculateReliability(1, 1, 0)).toBe(0);
    expect(calculateReliability(1, 1, Number.NaN)).toBe(0);
  });

  it("clamps reliability to the [0, 1] range", () => {
    expect(calculateReliability(10, 0, 5)).toBe(1);
    expect(calculateReliability(-2, -1, 5)).toBe(0);
  });

  it("calculates start reliability from started eligible observations", () => {
    expect(calculateStartReliability(3, 4)).toBe(0.75);
  });

  it("counts eligible outcomes while excluding rescheduled and unresolved occurrences", () => {
    const outcomes = countReliabilityOutcomes([
      occurrence({ id: "completed", status: "completed" }),
      occurrence({ id: "minimum", status: "minimum_completed" }),
      occurrence({ id: "skipped", status: "skipped" }),
      occurrence({ id: "missed", status: "missed" }),
      occurrence({ id: "abandoned", status: "abandoned" }),
      occurrence({ id: "rescheduled", status: "rescheduled" }),
      occurrence({ id: "scheduled", status: "scheduled" }),
      occurrence({ id: "started", status: "started" }),
    ]);

    expect(outcomes).toMatchObject({
      completed: 1,
      minimumCompleted: 1,
      failures: 3,
      eligible: 5,
      reliability: 0.4,
    });
  });

  it("treats completed and minimum_completed as reliability successes", () => {
    const outcomes = countReliabilityOutcomes([
      occurrence({ id: "completed-1", status: "completed" }),
      occurrence({ id: "completed-2", status: "completed" }),
      occurrence({ id: "minimum-1", status: "minimum_completed" }),
      occurrence({ id: "minimum-2", status: "minimum_completed" }),
      occurrence({ id: "missed", status: "missed" }),
    ]);

    expect(outcomes.completed + outcomes.minimumCompleted).toBe(4);
    expect(outcomes.reliability).toBe(0.8);
  });

  it("counts start outcomes only across eligible reliability observations", () => {
    const outcomes = countStartOutcomes([
      occurrence({
        id: "completed-without-actual-start",
        status: "completed",
        actual_start_at: null,
      }),
      occurrence({
        id: "minimum-with-actual-start",
        status: "minimum_completed",
        actual_start_at: "2026-01-05T09:05:00.000Z",
      }),
      occurrence({ id: "missed", status: "missed", actual_start_at: null }),
      occurrence({ id: "rescheduled", status: "rescheduled", actual_start_at: null }),
    ]);

    expect(outcomes).toEqual({
      started: 2,
      eligible: 3,
      startReliability: 2 / 3,
    });
  });
});
