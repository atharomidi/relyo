import { describe, expect, it } from "vitest";

import { updatePosterior, updatePosteriorFromOccurrences } from "@/lib/analytics/bayesian";
import { occurrence } from "./fixtures";

describe("Bayesian reliability posterior", () => {
  it("uses a Beta(2, 2) prior with mean 0.5", () => {
    expect(updatePosterior(0, 0)).toMatchObject({
      alpha: 2,
      beta: 2,
      mean: 0.5,
    });
  });

  it("increments alpha by successes and beta by failures", () => {
    expect(updatePosterior(3, 4)).toMatchObject({
      alpha: 5,
      beta: 6,
      mean: 5 / 11,
    });
  });

  it("clamps the credible interval within [0, 1]", () => {
    const posterior = updatePosterior(40, 0);
    const [low, high] = posterior.credibleInterval95;

    expect(low).toBeGreaterThanOrEqual(0);
    expect(low).toBeLessThanOrEqual(1);
    expect(high).toBeGreaterThanOrEqual(0);
    expect(high).toBeLessThanOrEqual(1);
    expect(low).toBeLessThanOrEqual(high);
  });

  it("updates from completed/minimum-completed successes and reliability failures", () => {
    const posterior = updatePosteriorFromOccurrences([
      occurrence({ id: "completed", status: "completed" }),
      occurrence({ id: "minimum", status: "minimum_completed" }),
      occurrence({ id: "skipped", status: "skipped" }),
      occurrence({ id: "missed", status: "missed" }),
      occurrence({ id: "rescheduled", status: "rescheduled" }),
      occurrence({ id: "scheduled", status: "scheduled" }),
    ]);

    expect(posterior).toMatchObject({
      alpha: 4,
      beta: 4,
      mean: 0.5,
    });
  });
});
