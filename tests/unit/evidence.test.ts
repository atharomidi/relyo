import { describe, expect, it } from "vitest";

import { getConfidenceLabel } from "@/lib/analytics/evidence";

describe("evidence confidence labels", () => {
  it("labels fewer than 3 observations as insufficient", () => {
    expect(getConfidenceLabel(0)).toBe("insufficient");
    expect(getConfidenceLabel(2)).toBe("insufficient");
  });

  it("labels 3 to 5 observations as early", () => {
    expect(getConfidenceLabel(3)).toBe("early");
    expect(getConfidenceLabel(5)).toBe("early");
  });

  it("labels 6 to 12 observations as emerging", () => {
    expect(getConfidenceLabel(6)).toBe("emerging");
    expect(getConfidenceLabel(12)).toBe("emerging");
  });

  it("labels more than 12 observations as established", () => {
    expect(getConfidenceLabel(13)).toBe("established");
  });
});
