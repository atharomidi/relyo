# Architecture

Commitment is a Next.js App Router application with feature-owned UI/actions, Supabase-backed persistence, deterministic behavioral analytics, and a coaching abstraction that can later be backed by an AI provider.

## App Structure

- `src/app/` contains routes, layouts, and page composition.
- `src/app/(app)/` contains authenticated application pages: dashboard, commitments, check-ins, experiments, insights, review, and settings.
- `src/app/auth/callback/route.ts` handles Supabase Auth redirects.
- `src/app/login/`, `src/app/signup/`, and `src/app/onboarding/` contain unauthenticated and first-run flows.
- `src/components/` contains shared layout and auth components.

## Feature Modules

Feature code lives under `src/features/`. Each feature owns its Server Actions and feature-specific components:

- `auth`: login and signup actions.
- `onboarding`: first commitment/profile setup.
- `commitments`: commitment CRUD, active limit behavior, status changes, and form UI.
- `occurrences`: today's occurrences, start, pause, complete, skip, reschedule, missed marking, and upcoming occurrence generation.
- `check-ins`: before and after check-in submission, plus occurrence state transitions from check-in outcomes.
- `experiments`: experiment creation and display.
- `insights`: behavior metrics and chart-facing data.
- `reviews`: weekly review submission.
- `profile`: settings updates.

This keeps route files thin while preserving feature ownership around the user workflows.

## Data Model

The schema is defined in `supabase/migrations/20260322000000_initial_schema.sql`.

Core tables:

- `profiles`: one row per Supabase auth user, created automatically by `handle_new_user`.
- `commitments`: user's planned behavior commitments.
- `commitment_occurrences`: scheduled and actual attempts generated from commitments.
- `check_ins`: before, mid, and after reflections tied to occurrences.
- `behavior_events`: append-style product and behavior events.
- `weekly_reviews`: weekly reflection data.
- `experiments`: small behavior-change tests.
- `coaching_insights`: generated recommendations and evidence metadata.

RLS policies restrict rows to `auth.uid()`. The app uses the anon key for user-scoped operations and the service role key only through `src/lib/supabase/admin.ts` for trusted server-side work.

## Recurrence

`src/lib/recurrence/generator.ts` converts commitment frequency settings into upcoming occurrences.

It supports `once`, `daily`, `weekly`, and `custom` commitments, honors preferred days and preferred time, avoids duplicate planned starts, handles commitment start/end windows, and uses `date-fns-tz` so generated timestamps respect the user's profile timezone.

Commitment creation and occurrence maintenance call this generator from `src/features/commitments/actions.ts` and `src/features/occurrences/actions.ts`.

## Analytics

`src/lib/analytics/` computes behavior signals from occurrences and check-ins:

- Reliability and start reliability.
- Success/failure outcome counts.
- Median start delay.
- Duration ratio.
- Top blocker counts.
- Time-of-day and duration buckets.
- Rolling 28-day reliability.
- Bayesian posterior and confidence labels.
- Recovery time after missed/skipped/abandoned occurrences.

`src/features/insights/actions.ts` and the coaching layer consume these metrics to produce user-facing insight data.

## Coaching

`src/lib/coaching/provider.ts` defines the `CoachingProvider` interface:

- `summarizeWeeklyBehavior`
- `explainInsight`
- `proposeExperiment`

The current implementation, `DeterministicCoachingProvider`, is rule-based and calls the analytics and coaching engine modules. `getCoachingProvider()` is the integration point for replacing or wrapping this with an AI-backed provider later.

That interface is intentionally AI-ready: feature code can ask for summaries, explanations, and experiment proposals without knowing whether the provider is deterministic, LLM-backed, or hybrid.

## Validation And Types

- `src/lib/validation/schemas.ts` contains Zod schemas used by forms and Server Actions.
- `src/types/database.ts` contains app-level enums and interfaces that mirror the migration constraints.
- `src/types/supabase.ts` contains Supabase generated-style table types used by typed clients.

Keep database enum changes synchronized across the migration, app types, validation schemas, and seed data.

## Boundaries

The MVP currently keeps scheduling inside request-time Server Actions rather than background jobs. It does not include billing, teams, push notifications, calendar sync, or a production AI provider. Those can be added without changing the core commitment/occurrence/check-in data model if the current ownership boundaries stay intact.
