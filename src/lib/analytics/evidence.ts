import type { ConfidenceLabel } from "@/types/database";

export function getConfidenceLabel(observationCount: number): ConfidenceLabel {
  if (observationCount < 3) {
    return "insufficient";
  }

  if (observationCount <= 5) {
    return "early";
  }

  if (observationCount <= 12) {
    return "emerging";
  }

  return "established";
}

export function getConfidenceCopy(label: ConfidenceLabel): string {
  switch (label) {
    case "insufficient":
      return "Not enough observations yet. Keep tracking before changing the plan.";
    case "early":
      return "This is an early signal. Treat it as a useful prompt, not a conclusion.";
    case "emerging":
      return "A pattern is emerging across several observations. A small experiment is worth trying.";
    case "established":
      return "This pattern is well supported by your recent behavior. It is a strong candidate for adjustment.";
  }
}
