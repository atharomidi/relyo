# Commitment Seed Data

`seed.sql` creates a realistic dataset for one sample user:

```text
00000000-0000-4000-8000-000000000001
```

The public schema references `auth.users(id)`, so the auth user must exist before the seed inserts profiles, commitments, occurrences, and related data.

## What It Creates

- A profile for Alex Rivera with `onboarding_completed = true`, `timezone = America/New_York`, and Monday week starts.
- Two active commitments: Exercise in `health` and Deep work in `work`.
- Roughly four weeks of commitment occurrences with completed, minimum-completed, partially-completed, skipped, missed, paused, ready, started, rescheduled, abandoned, and scheduled states.
- Before, mid, and after check-ins with valid schema blocker categories.
- Behavior events for creation, completions, rescheduling, check-ins, experiment lifecycle, starts, and weekly review.
- One completed experiment with a populated `result_payload`.
- Several coaching insights with valid confidence labels.
- One weekly review.

## Local Seeding

Start Supabase and apply migrations:

```bash
supabase start
supabase db reset
```

Create the auth user before or during seeding. The easiest local options are:

- Sign up through the app, then update the local auth user id in Supabase Studio or SQL to `00000000-0000-4000-8000-000000000001`.
- Create the user in Supabase Studio Auth UI, then update the id.
- If your local Supabase allows direct auth schema writes, adapt the commented `insert into auth.users` example at the top of `seed.sql`.

After the auth user exists, run the seed manually:

```bash
supabase db execute --file supabase/seed/seed.sql
```

If your installed Supabase CLI does not support `db execute`, paste `supabase/seed/seed.sql` into the local Studio SQL editor after `supabase db reset`.

## Remote Seeding

Use remote seed data only for development or staging projects. Do not run sample data in production unless you intentionally want demo records tied to the fixed sample user.

1. Apply the migration to the remote project with `supabase db push` or the SQL editor.
2. Create an auth user in the Supabase dashboard.
3. For non-production projects only, set that user id to `00000000-0000-4000-8000-000000000001` if your access policy allows it, or adapt `seed.sql` to the generated user id.
4. Run `seed.sql` in the Supabase SQL editor.

The seed is idempotent for the fixed sample user's public data: it deletes existing sample rows for that user and recreates them. It does not delete or recreate the `auth.users` row.
