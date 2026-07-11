# Relyo

Relyo helps people keep promises to themselves by treating follow-through as a learnable behavior system, not a willpower contest.

## Features

- Authentication with Supabase email/password and magic-link capable Auth; Google OAuth can be enabled in Supabase.
- Onboarding that creates the first commitment, profile, reminder preferences, and initial occurrence.
- Commitment management with categories, frequency, preferred days, minimum versions, difficulty, importance, and active-commitment limits.
- Recurrence generation for upcoming commitment occurrences.
- Before and after check-ins with energy, focus, clarity, blockers, outcomes, notes, starts, skips, reschedules, and completions.
- Dashboard views for today, active commitments, current focus, and status actions.
- Insights built from behavioral analytics: reliability, start delay, duration ratio, blockers, time-of-day patterns, recovery, and confidence labels.
- Weekly review flow with reflections and adjustment intent.
- Experiments for small behavior changes, backed by deterministic coaching recommendations.

## Tech Stack

- Next.js 15 App Router, React 19, TypeScript, and Server Actions.
- Supabase Auth, Postgres, RLS policies, and SSR helpers.
- Tailwind CSS 4 with Radix UI primitives.
- Zod and React Hook Form for validation.
- date-fns and date-fns-tz for recurrence and timezone handling.
- Vitest for unit tests and Playwright for end-to-end tests.

## Prerequisites

- Node.js 20 or newer.
- npm, using the committed `package-lock.json`.
- A Supabase project for hosted development or production.
- Supabase CLI if you want local database development and `db reset`.
- Vercel account for production deployment.

## Local Development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy environment variables:

   ```bash
   cp .env.example .env.local
   ```

3. Fill in `.env.local` with values from your Supabase project:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

4. Create or link a Supabase project, then run the migration in `supabase/migrations/20260322000000_initial_schema.sql`.

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`, sign up, complete onboarding, and create or seed sample data.

## Supabase Setup

Create a Supabase project and collect the Project URL, anon key, and service role key from Project Settings. The service role key is only for trusted server-side code and deployment environments; never expose it in browser code.

Run the migration from `supabase/migrations/` before using the app. It creates profiles, commitments, commitment occurrences, check-ins, behavior events, weekly reviews, experiments, coaching insights, indexes, update triggers, the signup profile trigger, and row-level-security policies.

Configure Auth in the Supabase dashboard:

- Enable Email provider. Email/password is supported by the current signup form.
- Enable email confirmations or magic links according to your environment policy. If confirmations are enabled, make sure redirect URLs are configured before testing signups.
- Optionally enable Google as an OAuth provider. Configure Google credentials in Supabase Auth provider settings; `GOOGLE_CLIENT_ID` is documented for reference but the client currently relies on Supabase provider configuration.
- Add local redirect URLs: `http://localhost:3000/auth/callback` and `http://localhost:3000/**`.
- Add production redirect URLs: `https://your-domain.com/auth/callback` and `https://your-domain.com/**`.
- Set the Site URL to `http://localhost:3000` locally and to your production domain in production.

## Database Migrations

For local Supabase:

```bash
supabase start
supabase db reset
```

For a linked remote project:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

You can also paste `supabase/migrations/20260322000000_initial_schema.sql` into the Supabase SQL editor if you are not using the CLI.

## Seed Data

Seed data lives in `supabase/seed/seed.sql` and targets the fixed sample user:

```text
00000000-0000-4000-8000-000000000001
```

The corresponding `auth.users` row must exist before inserting public rows because the schema references `auth.users(id)`. See `supabase/seed/README.md` for local and remote seeding options, including creating the auth user manually for local development.

## Environment Variables

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL. Required by browser and server clients.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon key. Required by browser and server clients.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key. Used only by trusted server-side admin helpers.
- `NEXT_PUBLIC_SITE_URL`: Public app URL for local or deployed environments. Defaults to `http://localhost:3000` locally.
- `GOOGLE_CLIENT_ID`: Optional reference value if you track Google OAuth metadata outside Supabase. OAuth itself is configured in the Supabase dashboard.

## Scripts

- `npm run dev`: start the Next.js dev server with Turbopack.
- `npm run build`: build the production app with Turbopack.
- `npm run start`: start the production server after a build.
- `npm run lint`: run ESLint.
- `npm run typecheck`: run TypeScript without emitting files.
- `npm test`: run Vitest unit tests (`tests/unit/**/*.test.ts`).
- `npm run test:watch`: run Vitest in watch mode.
- `npm run test:e2e`: run Playwright end-to-end tests on an isolated local port.

## Deployment

The intended production deployment is Vercel for the Next.js app plus Supabase for Auth and Postgres.

1. Create the Supabase project and run the migration.
2. Configure Supabase Auth providers and redirect URLs for your production domain.
3. Import the repository into Vercel.
4. Add the same environment variables from `.env.example` to Vercel.
5. Deploy, then verify login, signup, onboarding, dashboard data loading, check-ins, insights, and weekly reviews.

See `docs/DEPLOYMENT.md` for the deployment checklist.

## Architecture

- `src/app/`: App Router pages, route groups, auth callback, onboarding, login, signup, and authenticated app screens.
- `src/components/`: Shared UI and layout components.
- `src/features/`: Feature-owned Server Actions and UI for auth, onboarding, commitments, occurrences, check-ins, experiments, insights, profile, and reviews.
- `src/lib/supabase/`: Supabase browser, server, middleware, and admin clients.
- `src/lib/recurrence/`: Occurrence generation from commitment frequency, preferred days, and timezone.
- `src/lib/analytics/`: Behavioral metrics used by insights and coaching.
- `src/lib/coaching/`: Deterministic coaching engine and AI-ready `CoachingProvider` interface.
- `src/lib/validation/`: Zod schemas shared by forms and actions.
- `src/types/`: App-level database and Supabase types.
- `supabase/migrations/`: Database schema, constraints, indexes, triggers, and RLS policies.
- `supabase/seed/`: Sample data and seeding instructions.

See `docs/ARCHITECTURE.md` for more detail.

## MVP Boundaries

The MVP does not include billing, teams, shared commitments, push notifications, background job scheduling, calendar sync, production email templates, full AI model integration, mobile apps, offline mode, or a completed test suite. The current coaching layer is deterministic and designed so an AI-backed provider can be added without changing feature code.

## Privacy Notes

Commitment stores personal behavior data, check-in reflections, blockers, experiments, and weekly review notes. Keep RLS enabled, keep the service role key server-only, and avoid storing secrets or highly sensitive personal data in notes. If deploying publicly, publish a privacy policy before collecting real user data and decide on retention, export, and deletion practices before launch.
