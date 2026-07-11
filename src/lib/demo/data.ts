import { addMinutes, setHours, setMinutes, startOfDay, subDays } from "date-fns";

import type {
  CheckIn,
  CoachingInsight,
  Commitment,
  CommitmentOccurrence,
  OccurrenceWithCommitment,
  Profile,
} from "@/types/database";
import { computeInsightsMetrics, computeWeeklySummary } from "@/lib/analytics";
import { generateCoachingInsights } from "@/lib/coaching/engine";

export function isDemoMode() {
  return (
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder.supabase.co") === true
  );
}

const USER_ID = "00000000-0000-4000-8000-000000000001";
const NOW = new Date();

function iso(date: Date) {
  return date.toISOString();
}

function todayAt(hours: number, minutes = 0) {
  return setMinutes(setHours(startOfDay(NOW), hours), minutes);
}

export const demoProfile: Profile = {
  id: USER_ID,
  display_name: "Alex",
  timezone: "America/New_York",
  week_start_day: 1,
  onboarding_completed: true,
  reminder_preferences: { enabled: true, minutes_before: 15 },
  created_at: iso(subDays(NOW, 40)),
  updated_at: iso(NOW),
};

export const demoCommitments: Commitment[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    user_id: USER_ID,
    title: "Morning movement",
    description: "A short session to start the day with energy.",
    category: "health",
    why_it_matters: "I want more energy and better health.",
    success_definition: "Complete at least 30 minutes of movement.",
    minimum_version: "Walk for five minutes.",
    frequency_type: "weekly",
    target_per_week: 3,
    preferred_days: [1, 3, 5],
    preferred_time: "07:30",
    expected_duration_minutes: 30,
    difficulty_rating: 3,
    importance_rating: 5,
    location: "Home",
    start_date: iso(subDays(NOW, 28)).slice(0, 10),
    end_date: null,
    status: "active",
    created_at: iso(subDays(NOW, 28)),
    updated_at: iso(NOW),
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    user_id: USER_ID,
    title: "Deep work block",
    description: "Focused writing without notifications.",
    category: "work",
    why_it_matters: "I want to finish meaningful work without constant context switching.",
    success_definition: "Work with focus for 50 minutes on one priority.",
    minimum_version: "Write for ten uninterrupted minutes.",
    frequency_type: "weekly",
    target_per_week: 2,
    preferred_days: [2, 4],
    preferred_time: "10:00",
    expected_duration_minutes: 50,
    difficulty_rating: 4,
    importance_rating: 5,
    location: "Desk",
    start_date: iso(subDays(NOW, 28)).slice(0, 10),
    end_date: null,
    status: "active",
    created_at: iso(subDays(NOW, 28)),
    updated_at: iso(NOW),
  },
];

function occurrence(
  id: string,
  commitment: Commitment,
  plannedStart: Date,
  status: CommitmentOccurrence["status"],
  options: Partial<CommitmentOccurrence> = {},
): CommitmentOccurrence {
  const estimated = commitment.expected_duration_minutes;
  const plannedEnd = addMinutes(plannedStart, estimated);
  const actualStart =
    options.actual_start_at !== undefined
      ? options.actual_start_at
      : ["completed", "minimum_completed", "partially_completed", "started", "paused"].includes(status)
        ? iso(addMinutes(plannedStart, status === "completed" ? 4 : 12))
        : null;
  const actualEnd =
    options.actual_end_at !== undefined
      ? options.actual_end_at
      : actualStart && ["completed", "minimum_completed", "partially_completed"].includes(status)
        ? iso(addMinutes(new Date(actualStart), status === "minimum_completed" ? 8 : estimated + 5))
        : null;

  return {
    id,
    commitment_id: commitment.id,
    user_id: USER_ID,
    planned_start_at: iso(plannedStart),
    planned_end_at: iso(plannedEnd),
    actual_start_at: actualStart,
    actual_end_at: actualEnd,
    estimated_duration_minutes: estimated,
    actual_duration_minutes:
      options.actual_duration_minutes ??
      (actualStart && actualEnd
        ? Math.round((Date.parse(actualEnd) - Date.parse(actualStart)) / 60000)
        : null),
    status,
    rescheduled_from_occurrence_id: null,
    created_at: iso(plannedStart),
    updated_at: iso(NOW),
    ...options,
  };
}

const movement = demoCommitments[0];
const deepWork = demoCommitments[1];

export const demoOccurrences: CommitmentOccurrence[] = [
  occurrence("o-today-1", movement, todayAt(7, 30), "scheduled"),
  occurrence("o-today-2", deepWork, todayAt(10, 0), "started", {
    actual_start_at: iso(addMinutes(todayAt(10, 0), 3)),
    actual_end_at: null,
    actual_duration_minutes: null,
  }),
  occurrence("o-1", movement, subDays(todayAt(7, 30), 2), "completed"),
  occurrence("o-2", deepWork, subDays(todayAt(10, 0), 1), "minimum_completed", {
    actual_duration_minutes: 12,
  }),
  occurrence("o-3", movement, subDays(todayAt(7, 30), 4), "completed"),
  occurrence("o-4", deepWork, subDays(todayAt(10, 0), 3), "skipped"),
  occurrence("o-5", movement, subDays(todayAt(7, 30), 7), "completed"),
  occurrence("o-6", deepWork, subDays(todayAt(10, 0), 8), "partially_completed", {
    actual_duration_minutes: 28,
  }),
  occurrence("o-7", movement, subDays(todayAt(7, 30), 9), "missed"),
  occurrence("o-8", deepWork, subDays(todayAt(10, 0), 10), "completed"),
  occurrence("o-9", movement, subDays(todayAt(7, 30), 11), "completed"),
  occurrence("o-10", deepWork, subDays(todayAt(18, 0), 12), "skipped"),
  occurrence("o-11", movement, subDays(todayAt(7, 30), 14), "completed"),
  occurrence("o-12", deepWork, subDays(todayAt(10, 0), 15), "completed"),
];

export const demoTodayOccurrences: OccurrenceWithCommitment[] = demoOccurrences
  .filter((item) => {
    const day = new Date(item.planned_start_at);
    return (
      day.getFullYear() === NOW.getFullYear() &&
      day.getMonth() === NOW.getMonth() &&
      day.getDate() === NOW.getDate()
    );
  })
  .map((item) => ({
    ...item,
    commitments: demoCommitments.find((commitment) => commitment.id === item.commitment_id) ?? null,
  }));

export const demoCheckIns: CheckIn[] = [
  {
    id: "c1",
    occurrence_id: "o-4",
    user_id: USER_ID,
    check_in_type: "after",
    energy_rating: 2,
    focus_rating: 2,
    clarity_rating: 4,
    perceived_difficulty: 3,
    satisfaction_rating: 2,
    primary_blocker: "low_energy",
    secondary_blockers: ["competing_priority"],
    note: "Meetings ran long.",
    created_at: iso(subDays(NOW, 3)),
  },
  {
    id: "c2",
    occurrence_id: "o-7",
    user_id: USER_ID,
    check_in_type: "after",
    energy_rating: 3,
    focus_rating: 2,
    clarity_rating: 2,
    perceived_difficulty: 4,
    satisfaction_rating: 1,
    primary_blocker: "first_step_unclear",
    secondary_blockers: [],
    note: null,
    created_at: iso(subDays(NOW, 9)),
  },
  {
    id: "c3",
    occurrence_id: "o-10",
    user_id: USER_ID,
    check_in_type: "after",
    energy_rating: 2,
    focus_rating: 3,
    clarity_rating: 4,
    perceived_difficulty: 3,
    satisfaction_rating: 2,
    primary_blocker: "poor_timing",
    secondary_blockers: ["distraction"],
    note: "Evening slot collided with family time.",
    created_at: iso(subDays(NOW, 12)),
  },
];

export function getDemoDashboardPayload() {
  const weekOccurrences = demoOccurrences.filter(
    (item) => Date.parse(item.planned_start_at) >= subDays(NOW, 7).getTime(),
  );
  const metrics = computeWeeklySummary(weekOccurrences, demoCheckIns);
  const insightMetrics = computeInsightsMetrics(demoOccurrences, demoCheckIns, demoProfile.timezone);
  const coaching = generateCoachingInsights({
    occurrences: demoOccurrences,
    checkIns: demoCheckIns,
    commitments: demoCommitments,
    timezone: demoProfile.timezone,
  });

  const persistedInsight: CoachingInsight | null = coaching
    ? {
        id: "insight-demo-1",
        user_id: USER_ID,
        commitment_id: null,
        insight_type: coaching.insightType,
        title: coaching.title,
        observation: coaching.observation,
        evidence_count: coaching.evidenceCount,
        confidence_label: coaching.confidenceLabel,
        recommendation: coaching.recommendation,
        experiment_suggestion: coaching.experimentSuggestion ?? null,
        metadata: (coaching.metadata ?? {}) as CoachingInsight["metadata"],
        generated_at: iso(NOW),
        dismissed_at: null,
      }
    : null;

  return {
    profile: demoProfile,
    todayOccurrences: demoTodayOccurrences,
    weekly: {
      occurrences: weekOccurrences,
      metrics,
    },
    insights: {
      metrics: insightMetrics,
      activeInsights: persistedInsight ? [persistedInsight] : [],
      persistedInsight,
      generatedInsight: coaching,
    },
  };
}
