import { describe, expect, it } from "vitest";

import {
  calculateDurationRatio,
  medianRecoveryTime,
  medianStartDelay,
} from "@/lib/analytics/delays";

describe("delay analytics", () => {
  it("calculates odd-length median start delay", () => {
    expect(medianStartDelay([30_000, 10_000, 20_000])).toBe(20_000);
  });

  it("calculates even-length median start delay", () => {
    expect(medianStartDelay([40_000, 10_000, 20_000, 30_000])).toBe(25_000);
  });

  it("returns null for empty start delays", () => {
    expect(medianStartDelay([])).toBeNull();
  });

  it("calculates actual-to-estimated duration ratio", () => {
    expect(calculateDurationRatio(45, 30)).toBe(1.5);
  });

  it("returns null for invalid duration ratios", () => {
    expect(calculateDurationRatio(null, 30)).toBeNull();
    expect(calculateDurationRatio(30, null)).toBeNull();
    expect(calculateDurationRatio(30, 0)).toBeNull();
    expect(calculateDurationRatio(-1, 30)).toBeNull();
  });

  it("calculates median recovery time and ignores invalid negative durations", () => {
    expect(medianRecoveryTime([86_400_000, -1, 259_200_000, 172_800_000])).toBe(172_800_000);
  });

  it("returns null for empty recovery durations", () => {
    expect(medianRecoveryTime([])).toBeNull();
  });
});
