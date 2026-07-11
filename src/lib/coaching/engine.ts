import {
  coachingRules,
  type CoachingInsightCandidate,
  type CoachingRulesInput,
} from "./rules";

export interface GenerateCoachingInsightsInput extends CoachingRulesInput {
  rules?: typeof coachingRules;
}

export function selectPrimaryInsight(
  candidates: readonly (CoachingInsightCandidate | null | undefined)[],
): CoachingInsightCandidate | null {
  const eligibleCandidates = candidates
    .filter((candidate): candidate is CoachingInsightCandidate => Boolean(candidate))
    .filter((candidate) => candidate.confidenceLabel !== "insufficient")
    .toSorted((left, right) => {
      if (right.priority !== left.priority) {
        return right.priority - left.priority;
      }

      if (right.evidenceCount !== left.evidenceCount) {
        return right.evidenceCount - left.evidenceCount;
      }

      return left.insightType.localeCompare(right.insightType);
    });

  return eligibleCandidates[0] ?? null;
}

export function generateCoachingInsights(
  input: GenerateCoachingInsightsInput,
): CoachingInsightCandidate | null {
  const rules = input.rules ?? coachingRules;
  const candidates = rules.map((rule) => rule(input));

  return selectPrimaryInsight(candidates);
}

export type { CoachingInsightCandidate, CoachingRule, CoachingRulesInput } from "./rules";
export { coachingRules } from "./rules";
