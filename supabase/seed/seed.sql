-- Commitment sample data for the current schema in:
-- supabase/migrations/20260322000000_initial_schema.sql
--
-- Fixed sample user id:
-- 00000000-0000-4000-8000-000000000001
--
-- The auth user must exist before this seed runs because public tables reference
-- auth.users(id). For local Supabase, create the user through Studio/Auth or,
-- if your local setup permits direct auth schema writes, adapt this example:
--
-- insert into auth.users (
--   id, instance_id, aud, role, email, encrypted_password,
--   email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
--   created_at, updated_at
-- )
-- values (
--   '00000000-0000-4000-8000-000000000001',
--   '00000000-0000-0000-0000-000000000000',
--   'authenticated',
--   'authenticated',
--   'alex.commitment@example.com',
--   crypt('password123', gen_salt('bf')),
--   now(),
--   '{"provider": "email", "providers": ["email"]}'::jsonb,
--   '{"display_name": "Alex Rivera", "timezone": "America/New_York"}'::jsonb,
--   now(),
--   now()
-- )
-- on conflict (id) do nothing;

begin;

delete from public.coaching_insights
where user_id = '00000000-0000-4000-8000-000000000001';

delete from public.experiments
where user_id = '00000000-0000-4000-8000-000000000001';

delete from public.weekly_reviews
where user_id = '00000000-0000-4000-8000-000000000001';

delete from public.behavior_events
where user_id = '00000000-0000-4000-8000-000000000001';

delete from public.check_ins
where user_id = '00000000-0000-4000-8000-000000000001';

delete from public.commitment_occurrences
where user_id = '00000000-0000-4000-8000-000000000001';

delete from public.commitments
where user_id = '00000000-0000-4000-8000-000000000001';

insert into public.profiles (
  id,
  display_name,
  timezone,
  week_start_day,
  onboarding_completed,
  reminder_preferences
)
values (
  '00000000-0000-4000-8000-000000000001',
  'Alex Rivera',
  'America/New_York',
  1,
  true,
  '{"enabled": true, "minutes_before": 15, "quiet_hours": {"start": "21:30", "end": "07:00"}}'::jsonb
)
on conflict (id) do update set
  display_name = excluded.display_name,
  timezone = excluded.timezone,
  week_start_day = excluded.week_start_day,
  onboarding_completed = excluded.onboarding_completed,
  reminder_preferences = excluded.reminder_preferences;

insert into public.commitments (
  id,
  user_id,
  title,
  description,
  category,
  why_it_matters,
  success_definition,
  minimum_version,
  frequency_type,
  target_per_week,
  preferred_days,
  preferred_time,
  expected_duration_minutes,
  difficulty_rating,
  importance_rating,
  location,
  start_date,
  status
)
values
  (
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'Exercise 3x/week',
    'Strength training and zone 2 cardio to rebuild consistency without all-or-nothing pressure.',
    'health',
    'More energy, better sleep, and the confidence that comes from keeping health promises.',
    'Complete three planned movement sessions each week, counting the minimum version when needed.',
    'Ten minutes of mobility or a brisk outdoor walk.',
    'weekly',
    3,
    '[1, 3, 5]'::jsonb,
    '07:30',
    45,
    3,
    5,
    'Neighborhood gym',
    '2026-06-15',
    'active'
  ),
  (
    '20000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'Deep work sessions',
    'Protected focus blocks for planning, writing, and hard product decisions before the day fills up.',
    'work',
    'Meaningful progress should not depend on finding leftover time after meetings.',
    'Finish one clearly defined work output or decision per session.',
    'Twenty-five focused minutes on the highest-priority task.',
    'weekly',
    2,
    '[2, 4]'::jsonb,
    '09:00',
    90,
    4,
    5,
    'Home office',
    '2026-06-16',
    'active'
  );

insert into public.commitment_occurrences (
  id,
  commitment_id,
  user_id,
  planned_start_at,
  planned_end_at,
  actual_start_at,
  actual_end_at,
  estimated_duration_minutes,
  actual_duration_minutes,
  status,
  rescheduled_from_occurrence_id
)
values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-15 07:30:00-04', '2026-06-15 08:15:00-04', '2026-06-15 07:38:00-04', '2026-06-15 08:20:00-04', 45, 42, 'completed', null),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-17 07:30:00-04', '2026-06-17 08:15:00-04', '2026-06-17 07:57:00-04', '2026-06-17 08:17:00-04', 45, 20, 'minimum_completed', null),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-19 07:30:00-04', '2026-06-19 08:15:00-04', null, null, 45, null, 'missed', null),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-16 09:00:00-04', '2026-06-16 10:30:00-04', '2026-06-16 09:12:00-04', '2026-06-16 10:36:00-04', 90, 84, 'completed', null),
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-18 09:00:00-04', '2026-06-18 10:30:00-04', '2026-06-18 09:41:00-04', '2026-06-18 10:28:00-04', 90, 47, 'partially_completed', null),
  ('30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-22 07:30:00-04', '2026-06-22 08:15:00-04', '2026-06-22 07:35:00-04', '2026-06-22 08:19:00-04', 45, 44, 'completed', null),
  ('30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-24 07:30:00-04', '2026-06-24 08:15:00-04', null, null, 45, null, 'rescheduled', null),
  ('30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-25 18:00:00-04', '2026-06-25 18:45:00-04', '2026-06-25 18:11:00-04', '2026-06-25 18:42:00-04', 45, 31, 'minimum_completed', '30000000-0000-4000-8000-000000000007'),
  ('30000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-26 07:30:00-04', '2026-06-26 08:15:00-04', null, null, 45, null, 'skipped', null),
  ('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-23 09:00:00-04', '2026-06-23 10:30:00-04', '2026-06-23 09:04:00-04', '2026-06-23 10:34:00-04', 90, 90, 'completed', null),
  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-25 09:00:00-04', '2026-06-25 10:30:00-04', '2026-06-25 09:22:00-04', '2026-06-25 10:39:00-04', 90, 77, 'completed', null),
  ('30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-29 07:30:00-04', '2026-06-29 08:15:00-04', '2026-06-29 07:47:00-04', '2026-06-29 08:22:00-04', 45, 35, 'completed', null),
  ('30000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-01 07:30:00-04', '2026-07-01 08:15:00-04', null, null, 45, null, 'missed', null),
  ('30000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-03 07:30:00-04', '2026-07-03 08:15:00-04', '2026-07-03 07:32:00-04', '2026-07-03 08:17:00-04', 45, 45, 'completed', null),
  ('30000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-30 09:00:00-04', '2026-06-30 10:30:00-04', '2026-06-30 09:08:00-04', '2026-06-30 10:28:00-04', 90, 80, 'completed', null),
  ('30000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-02 09:00:00-04', '2026-07-02 10:30:00-04', null, null, 90, null, 'rescheduled', null),
  ('30000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-02 14:00:00-04', '2026-07-02 15:30:00-04', '2026-07-02 14:19:00-04', '2026-07-02 15:01:00-04', 90, 42, 'partially_completed', '30000000-0000-4000-8000-000000000016'),
  ('30000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-06 07:30:00-04', '2026-07-06 08:15:00-04', '2026-07-06 07:33:00-04', '2026-07-06 08:11:00-04', 45, 38, 'completed', null),
  ('30000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-08 07:30:00-04', '2026-07-08 08:15:00-04', '2026-07-08 07:44:00-04', null, 45, null, 'paused', null),
  ('30000000-0000-4000-8000-000000000020', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-10 07:30:00-04', '2026-07-10 08:15:00-04', null, null, 45, null, 'ready', null),
  ('30000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-13 07:30:00-04', '2026-07-13 08:15:00-04', null, null, 45, null, 'scheduled', null),
  ('30000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-15 07:30:00-04', '2026-07-15 08:15:00-04', null, null, 45, null, 'scheduled', null),
  ('30000000-0000-4000-8000-000000000023', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-07 09:00:00-04', '2026-07-07 10:30:00-04', '2026-07-07 09:02:00-04', '2026-07-07 10:31:00-04', 90, 89, 'completed', null),
  ('30000000-0000-4000-8000-000000000024', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-09 09:00:00-04', '2026-07-09 10:30:00-04', '2026-07-09 09:18:00-04', null, 90, null, 'started', null),
  ('30000000-0000-4000-8000-000000000025', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-14 09:00:00-04', '2026-07-14 10:30:00-04', null, null, 90, null, 'scheduled', null),
  ('30000000-0000-4000-8000-000000000026', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-07-16 09:00:00-04', '2026-07-16 10:30:00-04', null, null, 90, null, 'scheduled', null),
  ('30000000-0000-4000-8000-000000000027', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '2026-06-11 09:00:00-04', '2026-06-11 10:30:00-04', null, null, 90, null, 'abandoned', null);

insert into public.check_ins (
  id,
  occurrence_id,
  user_id,
  check_in_type,
  energy_rating,
  focus_rating,
  clarity_rating,
  perceived_difficulty,
  satisfaction_rating,
  primary_blocker,
  secondary_blockers,
  note,
  created_at
)
values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'before', 4, 4, 5, null, null, null, '[]'::jsonb, 'Clear plan: lower body strength, then ten minutes easy cardio.', '2026-06-15 07:24:00-04'),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'after', 4, 4, 5, 3, 5, null, '[]'::jsonb, 'Good first session. Starting a little late did not matter.', '2026-06-15 08:21:00-04'),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'after', 2, 3, 4, 4, 3, 'low_energy', '["poor_timing"]'::jsonb, 'Did the minimum and kept the streak alive.', '2026-06-17 08:20:00-04'),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'after', 2, 2, 3, 5, 1, 'competing_priority', '["forgot", "poor_timing"]'::jsonb, 'Packed calendar and no backup plan.', '2026-06-19 18:40:00-04'),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'before', 4, 5, 5, null, null, null, '[]'::jsonb, 'Outcome for the block: finish quarterly planning memo.', '2026-06-16 08:52:00-04'),
  ('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'after', 4, 5, 5, 3, 5, null, '[]'::jsonb, 'Clear output: finished quarterly planning memo.', '2026-06-16 10:38:00-04'),
  ('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'mid', 3, 2, 3, 4, null, 'distraction', '["first_step_unclear"]'::jsonb, 'Slack and unclear next step broke momentum halfway through.', '2026-06-18 09:58:00-04'),
  ('40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', 'after', 3, 3, 4, 3, 4, 'poor_timing', '[]'::jsonb, 'Evening workout was easier after setting clothes out.', '2026-06-25 18:45:00-04'),
  ('40000000-0000-4000-8000-000000000009', '30000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', 'before', 2, 3, 4, null, null, 'physical_limitation', '["low_energy"]'::jsonb, 'Knee felt off; chose to skip instead of forcing the full session.', '2026-06-26 07:28:00-04'),
  ('40000000-0000-4000-8000-000000000010', '30000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', 'after', 5, 5, 5, 2, 5, null, '[]'::jsonb, 'Phone in another room helped a lot.', '2026-06-23 10:35:00-04'),
  ('40000000-0000-4000-8000-000000000011', '30000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', 'after', 2, 3, 4, 5, 2, 'low_energy', '["physical_limitation"]'::jsonb, 'Need a lighter option after hard Monday sessions.', '2026-07-01 19:12:00-04'),
  ('40000000-0000-4000-8000-000000000012', '30000000-0000-4000-8000-000000000017', '00000000-0000-4000-8000-000000000001', 'after', 3, 3, 3, 4, 3, 'competing_priority', '["task_too_large"]'::jsonb, 'Afternoon backup worked, but the task was too large.', '2026-07-02 15:03:00-04'),
  ('40000000-0000-4000-8000-000000000013', '30000000-0000-4000-8000-000000000018', '00000000-0000-4000-8000-000000000001', 'after', 4, 4, 5, 3, 5, null, '[]'::jsonb, 'Prepared clothes the night before and started almost on time.', '2026-07-06 08:12:00-04'),
  ('40000000-0000-4000-8000-000000000014', '30000000-0000-4000-8000-000000000019', '00000000-0000-4000-8000-000000000001', 'before', 3, 3, 4, null, null, 'unexpected_interruption', '["not_enough_time"]'::jsonb, 'Started late after a family call and paused before finishing.', '2026-07-08 07:42:00-04'),
  ('40000000-0000-4000-8000-000000000015', '30000000-0000-4000-8000-000000000019', '00000000-0000-4000-8000-000000000001', 'mid', 3, 3, 4, 4, null, 'not_enough_time', '[]'::jsonb, 'Paused after mobility; may finish later if the day opens up.', '2026-07-08 08:01:00-04'),
  ('40000000-0000-4000-8000-000000000016', '30000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000001', 'before', 4, 4, 5, null, null, null, '[]'::jsonb, 'Ready for the Friday session; minimum version is a brisk walk.', '2026-07-10 07:20:00-04'),
  ('40000000-0000-4000-8000-000000000017', '30000000-0000-4000-8000-000000000023', '00000000-0000-4000-8000-000000000001', 'after', 4, 5, 5, 2, 5, null, '[]'::jsonb, 'Excellent focus. Finished prototype review notes.', '2026-07-07 10:32:00-04'),
  ('40000000-0000-4000-8000-000000000018', '30000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000001', 'before', 3, 4, 4, null, null, 'anxiety_or_avoidance', '["task_too_large"]'::jsonb, 'Started after naming the first step: outline three options.', '2026-07-09 09:12:00-04'),
  ('40000000-0000-4000-8000-000000000019', '30000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000001', 'mid', 3, 4, 4, 4, null, 'task_too_large', '["competing_priority"]'::jsonb, 'Work is moving, but the block needs a smaller finish line.', '2026-07-09 09:55:00-04');

insert into public.behavior_events (
  id,
  user_id,
  commitment_id,
  occurrence_id,
  event_type,
  event_payload,
  occurred_at
)
values
  ('50000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'commitment_created', '{"source": "onboarding", "target_per_week": 3}'::jsonb, '2026-06-14 18:10:00-04'),
  ('50000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', null, 'commitment_created', '{"source": "commitment_form", "target_per_week": 2}'::jsonb, '2026-06-14 18:15:00-04'),
  ('50000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'occurrence_completed', '{"status": "completed", "start_delay_minutes": 8, "duration_minutes": 42}'::jsonb, '2026-06-15 08:20:00-04'),
  ('50000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000004', 'occurrence_completed', '{"status": "completed", "start_delay_minutes": 12, "duration_minutes": 84, "output": "planning_memo"}'::jsonb, '2026-06-16 10:36:00-04'),
  ('50000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000003', 'occurrence_missed', '{"primary_blocker": "competing_priority"}'::jsonb, '2026-06-19 18:40:00-04'),
  ('50000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000008', 'occurrence_rescheduled', '{"from": "2026-06-24T07:30:00-04:00", "to": "2026-06-25T18:00:00-04:00", "replacement_occurrence_id": "30000000-0000-4000-8000-000000000008"}'::jsonb, '2026-06-24 08:05:00-04'),
  ('50000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000010', 'occurrence_completed', '{"status": "completed", "start_delay_minutes": 4, "duration_minutes": 90}'::jsonb, '2026-06-23 10:34:00-04'),
  ('50000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', null, 'experiment_started', '{"experiment_id": "70000000-0000-4000-8000-000000000001"}'::jsonb, '2026-06-23 08:00:00-04'),
  ('50000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', null, 'experiment_completed', '{"experiment_id": "70000000-0000-4000-8000-000000000001", "focus_score_delta": 1.2}'::jsonb, '2026-07-07 17:20:00-04'),
  ('50000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', null, null, 'weekly_review_created', '{"week_start_date": "2026-06-29"}'::jsonb, '2026-07-05 18:30:00-04'),
  ('50000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000020', 'before_check_in_submitted', '{"action": "start_minimum"}'::jsonb, '2026-07-10 07:20:00-04'),
  ('50000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000024', 'occurrence_started', '{"minimum": false, "start_delay_minutes": 18}'::jsonb, '2026-07-09 09:18:00-04');

insert into public.weekly_reviews (
  id,
  user_id,
  week_start_date,
  reflection_helped,
  reflection_hindered,
  reflection_matters,
  reflection_change,
  reflection_adjustment,
  experiment_accepted,
  created_at
)
values (
  '60000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '2026-06-29',
  'Morning preparation and phone-free deep work blocks made starts smoother.',
  'Late meetings pushed work into the afternoon, and low energy affected Wednesday exercise.',
  'The weeks with a backup option still felt successful because I did not abandon the commitment.',
  'Make Wednesday exercise a lighter mobility session after hard Monday workouts.',
  'Keep a 2:00 PM backup block for deep work on meeting-heavy days.',
  true,
  '2026-07-05 18:30:00-04'
);

insert into public.experiments (
  id,
  user_id,
  commitment_id,
  title,
  hypothesis,
  experiment_type,
  intervention_description,
  baseline_start,
  baseline_end,
  intervention_start,
  intervention_end,
  outcome_metric,
  status,
  result_payload,
  user_conclusion,
  created_at,
  updated_at
)
values (
  '70000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  'Phone out of room during deep work',
  'Removing the phone from the desk will reduce interruptions and increase completed focus minutes.',
  'remove_distraction',
  'Leave phone charging in the kitchen before starting each planned deep work session.',
  '2026-06-16',
  '2026-06-22',
  '2026-06-23',
  '2026-07-07',
  'completed_focus_minutes',
  'completed',
  '{"baseline_average_minutes": 65, "intervention_average_minutes": 83, "sessions_observed": 5, "focus_score_delta": 1.2, "kept_as_default": true}'::jsonb,
  'This worked. Keeping the phone outside the office is now part of the setup checklist.',
  '2026-06-23 08:00:00-04',
  '2026-07-07 17:20:00-04'
);

insert into public.coaching_insights (
  id,
  user_id,
  commitment_id,
  insight_type,
  title,
  observation,
  evidence_count,
  confidence_label,
  recommendation,
  experiment_suggestion,
  metadata,
  generated_at,
  dismissed_at
)
values
  (
    '80000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'frequent_rescheduling',
    'Backup times preserve exercise consistency',
    'Exercise sessions moved to an evening backup slot were still completed at least at the minimum level.',
    2,
    'early',
    'Choose a backup time when creating each weekly exercise plan.',
    'Try pre-selecting a Thursday evening backup slot for two weeks.',
    '{"related_occurrence_ids": ["30000000-0000-4000-8000-000000000007", "30000000-0000-4000-8000-000000000008"]}'::jsonb,
    '2026-06-26 09:00:00-04',
    null
  ),
  (
    '80000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'repeated_blocker',
    'Phone-free deep work is working',
    'Deep work sessions after the phone-out-of-room experiment had higher focus and longer completion duration.',
    5,
    'emerging',
    'Make phone placement part of the standard deep work start ritual.',
    null,
    '{"experiment_id": "70000000-0000-4000-8000-000000000001"}'::jsonb,
    '2026-07-07 17:30:00-04',
    null
  ),
  (
    '80000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'low_energy_scheduling',
    'Wednesday workouts are vulnerable',
    'Two Wednesday exercise sessions were missed or paused when energy was low or timing was poor.',
    3,
    'emerging',
    'Lower the Wednesday target to mobility or a short walk.',
    'Compare full Wednesday workouts with a minimum-version Wednesday for two weeks.',
    '{"primary_blockers": ["low_energy", "physical_limitation", "poor_timing"]}'::jsonb,
    '2026-07-02 08:00:00-04',
    null
  ),
  (
    '80000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'unclear_first_steps',
    'Large work blocks need a smaller first move',
    'The started-but-unfinished deep work session had anxiety and task size blockers before the first step was named.',
    2,
    'early',
    'Define the first visible output before starting the timer.',
    'For the next two deep work blocks, write the first step as a one-sentence checklist item.',
    '{"blocker": {"category": "task_too_large"}, "related_occurrence_id": "30000000-0000-4000-8000-000000000024"}'::jsonb,
    '2026-07-09 12:00:00-04',
    null
  );

commit;
