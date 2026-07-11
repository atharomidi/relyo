export const COMMITMENT_STATUSES = [
  "draft",
  "active",
  "paused",
  "completed",
  "abandoned",
  "archived",
] as const;

export const OCCURRENCE_STATUSES = [
  "scheduled",
  "ready",
  "started",
  "paused",
  "completed",
  "minimum_completed",
  "partially_completed",
  "rescheduled",
  "skipped",
  "abandoned",
  "missed",
] as const;

export const CATEGORIES = [
  "health",
  "work",
  "study",
  "personal_project",
  "relationships",
  "home",
  "creative_work",
  "other",
] as const;

export const FREQUENCY_TYPES = ["once", "daily", "weekly", "custom"] as const;

export const BLOCKER_CATEGORIES = [
  "not_enough_time",
  "low_energy",
  "forgot",
  "task_too_large",
  "first_step_unclear",
  "distraction",
  "unexpected_interruption",
  "anxiety_or_avoidance",
  "competing_priority",
  "poor_timing",
  "lost_interest",
  "physical_limitation",
  "other",
] as const;

export const CHECK_IN_TYPES = ["before", "after", "mid"] as const;
export const CONFIDENCE_LABELS = ["insufficient", "early", "emerging", "established"] as const;

export const EXPERIMENT_STATUSES = [
  "proposed",
  "active",
  "completed",
  "rejected",
  "abandoned",
] as const;

export const EXPERIMENT_TYPES = [
  "move_time_of_day",
  "reduce_duration",
  "clearer_first_step",
  "minimum_version_first",
  "reduce_frequency",
  "change_location",
  "remove_distraction",
] as const;

export const SUCCESS_OCCURRENCE_STATUSES = ["completed", "minimum_completed"] as const;
export const FAILURE_OCCURRENCE_STATUSES = ["skipped", "missed", "abandoned"] as const;
export const ELIGIBLE_OCCURRENCE_STATUSES = [
  "completed",
  "minimum_completed",
  "partially_completed",
  "skipped",
  "missed",
  "abandoned",
] as const;

export type CommitmentStatus = (typeof COMMITMENT_STATUSES)[number];
export type OccurrenceStatus = (typeof OCCURRENCE_STATUSES)[number];
export type Category = (typeof CATEGORIES)[number];
export type FrequencyType = (typeof FREQUENCY_TYPES)[number];
export type BlockerCategory = (typeof BLOCKER_CATEGORIES)[number];
export type CheckInType = (typeof CHECK_IN_TYPES)[number];
export type ConfidenceLabel = (typeof CONFIDENCE_LABELS)[number];
export type ExperimentStatus = (typeof EXPERIMENT_STATUSES)[number];
export type ExperimentType = (typeof EXPERIMENT_TYPES)[number];

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type ISODateString = string;

export interface Profile {
  id: string;
  display_name: string | null;
  timezone: string;
  week_start_day: number;
  onboarding_completed: boolean;
  reminder_preferences: Record<string, Json>;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface Commitment {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: Category;
  why_it_matters: string;
  success_definition: string;
  minimum_version: string;
  frequency_type: FrequencyType;
  target_per_week: number | null;
  preferred_days: number[];
  preferred_time: string | null;
  expected_duration_minutes: number;
  difficulty_rating: number | null;
  importance_rating: number | null;
  location: string | null;
  start_date: ISODateString;
  end_date: ISODateString | null;
  status: CommitmentStatus;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface CommitmentOccurrence {
  id: string;
  commitment_id: string;
  user_id: string;
  planned_start_at: ISODateString;
  planned_end_at: ISODateString;
  actual_start_at: ISODateString | null;
  actual_end_at: ISODateString | null;
  estimated_duration_minutes: number;
  actual_duration_minutes: number | null;
  status: OccurrenceStatus;
  rescheduled_from_occurrence_id: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface CheckIn {
  id: string;
  occurrence_id: string;
  user_id: string;
  check_in_type: CheckInType;
  energy_rating: number | null;
  focus_rating: number | null;
  clarity_rating: number | null;
  perceived_difficulty: number | null;
  satisfaction_rating: number | null;
  primary_blocker: BlockerCategory | null;
  secondary_blockers: BlockerCategory[];
  note: string | null;
  created_at: ISODateString;
}

export interface BehaviorEvent {
  id: string;
  user_id: string;
  commitment_id: string | null;
  occurrence_id: string | null;
  event_type: string;
  event_payload: Record<string, Json>;
  occurred_at: ISODateString;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  week_start_date: ISODateString;
  reflection_helped: string | null;
  reflection_hindered: string | null;
  reflection_matters: string | null;
  reflection_change: string | null;
  reflection_adjustment: string | null;
  experiment_accepted: boolean | null;
  created_at: ISODateString;
}

export interface Experiment {
  id: string;
  user_id: string;
  commitment_id: string | null;
  title: string;
  hypothesis: string;
  experiment_type: ExperimentType;
  intervention_description: string;
  baseline_start: ISODateString | null;
  baseline_end: ISODateString | null;
  intervention_start: ISODateString | null;
  intervention_end: ISODateString | null;
  outcome_metric: string;
  status: ExperimentStatus;
  result_payload: Record<string, Json>;
  user_conclusion: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export interface CoachingInsight {
  id: string;
  user_id: string;
  commitment_id: string | null;
  insight_type: string;
  title: string;
  observation: string;
  evidence_count: number;
  confidence_label: ConfidenceLabel;
  recommendation: string;
  experiment_suggestion: string | null;
  metadata: Record<string, Json>;
  generated_at: ISODateString;
  dismissed_at: ISODateString | null;
}

export type CommitmentWithOccurrences = Commitment & {
  commitment_occurrences?: CommitmentOccurrence[];
};

export type OccurrenceWithCommitment = CommitmentOccurrence & {
  commitments?: Commitment | null;
};

export const CATEGORY_LABELS: Record<Category, string> = {
  health: "Health",
  work: "Work",
  study: "Study",
  personal_project: "Personal project",
  relationships: "Relationships",
  home: "Home",
  creative_work: "Creative work",
  other: "Other",
};

export const OCCURRENCE_STATUS_LABELS: Record<OccurrenceStatus, string> = {
  scheduled: "Scheduled",
  ready: "Ready",
  started: "Started",
  paused: "Paused",
  completed: "Completed",
  minimum_completed: "Minimum completed",
  partially_completed: "Partially completed",
  rescheduled: "Rescheduled",
  skipped: "Skipped",
  abandoned: "Abandoned",
  missed: "Missed",
};

export const COMMITMENT_STATUS_LABELS: Record<CommitmentStatus, string> = {
  draft: "Draft",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  abandoned: "Abandoned",
  archived: "Archived",
};

export const BLOCKER_LABELS: Record<BlockerCategory, string> = {
  not_enough_time: "Not enough time",
  low_energy: "Low energy",
  forgot: "Forgot",
  task_too_large: "Task felt too large",
  first_step_unclear: "First step was unclear",
  distraction: "Distraction",
  unexpected_interruption: "Unexpected interruption",
  anxiety_or_avoidance: "Anxiety or avoidance",
  competing_priority: "Competing priority",
  poor_timing: "Poor timing",
  lost_interest: "Lost interest",
  physical_limitation: "Physical limitation",
  other: "Other",
};

export const CONFIDENCE_LABEL_COPY: Record<ConfidenceLabel, string> = {
  insufficient: "Not enough observations yet",
  early: "Early pattern",
  emerging: "Emerging pattern",
  established: "Established pattern",
};

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
