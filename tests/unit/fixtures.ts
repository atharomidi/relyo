import type { CommitmentOccurrence } from "@/types/database";

export function occurrence(
  overrides: Partial<CommitmentOccurrence> = {},
): CommitmentOccurrence {
  const plannedStartAt = overrides.planned_start_at ?? "2026-01-05T09:00:00.000Z";

  return {
    id: "occurrence-1",
    commitment_id: "commitment-1",
    user_id: "user-1",
    planned_start_at: plannedStartAt,
    planned_end_at: "2026-01-05T09:30:00.000Z",
    actual_start_at: null,
    actual_end_at: null,
    estimated_duration_minutes: 30,
    actual_duration_minutes: null,
    status: "completed",
    rescheduled_from_occurrence_id: null,
    created_at: plannedStartAt,
    updated_at: plannedStartAt,
    ...overrides,
  };
}
