import { z } from "zod";
import {
  BLOCKER_CATEGORIES,
  CATEGORIES,
  EXPERIMENT_TYPES,
  FREQUENCY_TYPES,
} from "@/types/database";

const hhMmSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm format.");

const isoDateSchema = z
  .string()
  .min(1, "Date is required.")
  .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date.");

const ratingSchema = z.number().int().min(1).max(5);

export const commitmentFormSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(120),
    description: z.string().trim().max(2000).optional().nullable(),
    category: z.enum(CATEGORIES),
    why_it_matters: z.string().trim().min(1, "Why it matters is required.").max(2000),
    success_definition: z.string().trim().min(1, "Success definition is required.").max(2000),
    minimum_version: z.string().trim().min(1, "Minimum version is required.").max(1000),
    frequency_type: z.enum(FREQUENCY_TYPES),
    target_per_week: z.number().int().min(1).max(14).optional().nullable(),
    preferred_days: z.array(z.number().int().min(0).max(6)).max(7).default([]),
    preferred_time: hhMmSchema.optional().nullable(),
    expected_duration_minutes: z.number().int().min(1).max(24 * 60),
    difficulty_rating: ratingSchema.optional().nullable(),
    importance_rating: ratingSchema.optional().nullable(),
    location: z.string().trim().max(200).optional().nullable(),
    start_date: isoDateSchema,
    end_date: isoDateSchema.optional().nullable(),
    status: z.enum(["draft", "active", "paused", "completed", "abandoned", "archived"]).default("active"),
    force_over_limit: z.boolean().optional().default(false),
  })
  .refine(
    (value) =>
      value.frequency_type === "once" ||
      value.frequency_type === "daily" ||
      (value.preferred_days?.length ?? 0) > 0 ||
      value.target_per_week != null,
    {
      message: "Choose preferred days or a weekly target for the schedule.",
      path: ["preferred_days"],
    },
  )
  .refine(
    (value) => !value.end_date || Date.parse(value.end_date) >= Date.parse(value.start_date),
    {
      message: "End date must be on or after start date.",
      path: ["end_date"],
    },
  );

export const checkInBeforeSchema = z.object({
  energy_rating: ratingSchema,
  focus_rating: ratingSchema,
  clarity_rating: z.boolean(),
  note: z.string().trim().max(2000).optional().nullable(),
  action: z.enum(["start", "start_minimum", "reschedule", "skip"]),
  reschedule_to: z.string().optional().nullable(),
  primary_blocker: z.enum(BLOCKER_CATEGORIES).optional().nullable(),
  secondary_blockers: z.array(z.enum(BLOCKER_CATEGORIES)).optional().default([]),
});

export const checkInAfterSchema = z.object({
  outcome: z.enum([
    "completed",
    "minimum_completed",
    "partially_completed",
    "started_stopped",
    "rescheduled",
    "skipped",
    "no_longer_relevant",
  ]),
  actual_duration_minutes: z.number().int().min(0).max(24 * 60).optional().nullable(),
  perceived_difficulty: ratingSchema.optional().nullable(),
  satisfaction_rating: ratingSchema.optional().nullable(),
  note: z.string().trim().max(2000).optional().nullable(),
  primary_blocker: z.enum(BLOCKER_CATEGORIES).optional().nullable(),
  secondary_blockers: z.array(z.enum(BLOCKER_CATEGORIES)).optional().default([]),
});

export const onboardingSchema = z.object({
  category: z.enum(CATEGORIES),
  title: z.string().trim().min(1).max(120),
  why_it_matters: z.string().trim().min(1).max(2000),
  success_definition: z.string().trim().min(1).max(2000),
  minimum_version: z.string().trim().min(1).max(1000),
  frequency_type: z.enum(FREQUENCY_TYPES).default("weekly"),
  target_per_week: z.number().int().min(1).max(7).default(3),
  preferred_days: z.array(z.number().int().min(0).max(6)).default([]),
  preferred_time: hhMmSchema.default("09:00"),
  expected_duration_minutes: z.number().int().min(1).max(24 * 60).default(30),
  planned_date: isoDateSchema,
  planned_start_time: hhMmSchema,
  location: z.string().trim().max(200).optional().nullable(),
  reminder_enabled: z.boolean().default(false),
  display_name: z.string().trim().max(80).optional().nullable(),
  timezone: z.string().min(1),
});

export const weeklyReviewSchema = z.object({
  week_start_date: isoDateSchema,
  reflection_helped: z.string().trim().max(2000).optional().nullable(),
  reflection_hindered: z.string().trim().max(2000).optional().nullable(),
  reflection_matters: z.string().trim().max(2000).optional().nullable(),
  reflection_change: z.string().trim().max(2000).optional().nullable(),
  reflection_adjustment: z.string().trim().max(2000).optional().nullable(),
  experiment_accepted: z.boolean().optional().nullable(),
  adjustments: z
    .array(
      z.object({
        commitment_id: z.string().uuid(),
        action: z.enum([
          "keep",
          "reduce_frequency",
          "change_duration",
          "change_time",
          "revise_minimum",
          "pause",
          "abandon",
        ]),
        value: z.string().optional().nullable(),
      }),
    )
    .optional()
    .default([]),
});

export const experimentSchema = z.object({
  commitment_id: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  hypothesis: z.string().trim().min(1).max(2000),
  experiment_type: z.enum(EXPERIMENT_TYPES),
  intervention_description: z.string().trim().min(1).max(2000),
  baseline_start: isoDateSchema.optional().nullable(),
  baseline_end: isoDateSchema.optional().nullable(),
  intervention_start: isoDateSchema,
  intervention_end: isoDateSchema,
  outcome_metric: z.string().default("completion_rate"),
});

export const profileSettingsSchema = z.object({
  display_name: z.string().trim().max(80).optional().nullable(),
  timezone: z.string().min(1),
  week_start_day: z.number().int().min(0).max(6),
  reminder_preferences: z
    .object({
      enabled: z.boolean().default(false),
      minutes_before: z.number().int().min(0).max(240).default(15),
    })
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional(),
});

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Use at least 8 characters."),
  display_name: z.string().trim().max(80).optional(),
});

export type CommitmentFormValues = z.infer<typeof commitmentFormSchema>;
export type CheckInBeforeValues = z.infer<typeof checkInBeforeSchema>;
export type CheckInAfterValues = z.infer<typeof checkInAfterSchema>;
export type OnboardingValues = z.infer<typeof onboardingSchema>;
export type WeeklyReviewValues = z.infer<typeof weeklyReviewSchema>;
export type ExperimentFormValues = z.infer<typeof experimentSchema>;
export type ProfileSettingsValues = z.infer<typeof profileSettingsSchema>;
