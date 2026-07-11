-- Commitment initial schema
create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'UTC',
  week_start_day int not null default 1,
  onboarding_completed boolean not null default false,
  reminder_preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_week_start_day_check check (week_start_day between 0 and 6)
);

create table public.commitments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text not null,
  why_it_matters text not null,
  success_definition text not null,
  minimum_version text not null,
  frequency_type text not null,
  target_per_week int,
  preferred_days jsonb not null default '[]'::jsonb,
  preferred_time time,
  expected_duration_minutes int not null,
  difficulty_rating int,
  importance_rating int,
  location text,
  start_date date not null,
  end_date date,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commitments_category_check check (
    category in ('health', 'work', 'study', 'personal_project', 'relationships', 'home', 'creative_work', 'other')
  ),
  constraint commitments_frequency_type_check check (
    frequency_type in ('once', 'daily', 'weekly', 'custom')
  ),
  constraint commitments_target_per_week_check check (
    target_per_week is null or target_per_week between 1 and 14
  ),
  constraint commitments_expected_duration_minutes_check check (expected_duration_minutes > 0),
  constraint commitments_difficulty_rating_check check (
    difficulty_rating is null or difficulty_rating between 1 and 5
  ),
  constraint commitments_importance_rating_check check (
    importance_rating is null or importance_rating between 1 and 5
  ),
  constraint commitments_date_range_check check (end_date is null or end_date >= start_date),
  constraint commitments_status_check check (
    status in ('draft', 'active', 'paused', 'completed', 'abandoned', 'archived')
  )
);

create table public.commitment_occurrences (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  planned_start_at timestamptz not null,
  planned_end_at timestamptz not null,
  actual_start_at timestamptz,
  actual_end_at timestamptz,
  estimated_duration_minutes int not null,
  actual_duration_minutes int,
  status text not null default 'scheduled',
  rescheduled_from_occurrence_id uuid references public.commitment_occurrences(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commitment_occurrences_planned_range_check check (planned_end_at > planned_start_at),
  constraint commitment_occurrences_estimated_duration_check check (estimated_duration_minutes > 0),
  constraint commitment_occurrences_actual_duration_check check (
    actual_duration_minutes is null or actual_duration_minutes >= 0
  ),
  constraint commitment_occurrences_status_check check (
    status in (
      'scheduled', 'ready', 'started', 'paused', 'completed', 'minimum_completed',
      'partially_completed', 'rescheduled', 'skipped', 'abandoned', 'missed'
    )
  )
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references public.commitment_occurrences(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  check_in_type text not null,
  energy_rating int,
  focus_rating int,
  clarity_rating int,
  perceived_difficulty int,
  satisfaction_rating int,
  primary_blocker text,
  secondary_blockers jsonb not null default '[]'::jsonb,
  note text,
  created_at timestamptz not null default now(),
  constraint check_ins_check_in_type_check check (
    check_in_type in ('before', 'after', 'mid')
  ),
  constraint check_ins_energy_rating_check check (energy_rating is null or energy_rating between 1 and 5),
  constraint check_ins_focus_rating_check check (focus_rating is null or focus_rating between 1 and 5),
  constraint check_ins_clarity_rating_check check (clarity_rating is null or clarity_rating between 1 and 5),
  constraint check_ins_perceived_difficulty_check check (perceived_difficulty is null or perceived_difficulty between 1 and 5),
  constraint check_ins_satisfaction_rating_check check (satisfaction_rating is null or satisfaction_rating between 1 and 5),
  constraint check_ins_primary_blocker_check check (
    primary_blocker is null or primary_blocker in (
      'not_enough_time', 'low_energy', 'forgot', 'task_too_large', 'first_step_unclear',
      'distraction', 'unexpected_interruption', 'anxiety_or_avoidance', 'competing_priority',
      'poor_timing', 'lost_interest', 'physical_limitation', 'other'
    )
  )
);

create table public.behavior_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  commitment_id uuid references public.commitments(id) on delete set null,
  occurrence_id uuid references public.commitment_occurrences(id) on delete set null,
  event_type text not null,
  event_payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start_date date not null,
  reflection_helped text,
  reflection_hindered text,
  reflection_matters text,
  reflection_change text,
  reflection_adjustment text,
  experiment_accepted boolean,
  created_at timestamptz not null default now(),
  unique (user_id, week_start_date)
);

create table public.experiments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  commitment_id uuid references public.commitments(id) on delete set null,
  title text not null,
  hypothesis text not null,
  experiment_type text not null,
  intervention_description text not null,
  baseline_start date,
  baseline_end date,
  intervention_start date,
  intervention_end date,
  outcome_metric text not null default 'completion_rate',
  status text not null default 'proposed',
  result_payload jsonb not null default '{}'::jsonb,
  user_conclusion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experiments_type_check check (
    experiment_type in (
      'move_time_of_day', 'reduce_duration', 'clearer_first_step', 'minimum_version_first',
      'reduce_frequency', 'change_location', 'remove_distraction'
    )
  ),
  constraint experiments_status_check check (
    status in ('proposed', 'active', 'completed', 'rejected', 'abandoned')
  )
);

create table public.coaching_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  commitment_id uuid references public.commitments(id) on delete set null,
  insight_type text not null,
  title text not null,
  observation text not null,
  evidence_count int not null default 0,
  confidence_label text not null,
  recommendation text not null,
  experiment_suggestion text,
  metadata jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  dismissed_at timestamptz,
  constraint coaching_insights_confidence_check check (
    confidence_label in ('insufficient', 'early', 'emerging', 'established')
  )
);

-- Indexes
create index commitments_user_id_idx on public.commitments(user_id);
create index commitments_user_status_idx on public.commitments(user_id, status);
create index commitment_occurrences_user_id_idx on public.commitment_occurrences(user_id);
create index commitment_occurrences_commitment_id_idx on public.commitment_occurrences(commitment_id);
create index commitment_occurrences_planned_start_at_idx on public.commitment_occurrences(planned_start_at);
create index commitment_occurrences_user_planned_idx on public.commitment_occurrences(user_id, planned_start_at);
create index commitment_occurrences_status_idx on public.commitment_occurrences(status);
create index check_ins_occurrence_id_idx on public.check_ins(occurrence_id);
create index check_ins_user_id_idx on public.check_ins(user_id);
create index behavior_events_user_id_idx on public.behavior_events(user_id);
create index behavior_events_occurred_at_idx on public.behavior_events(occurred_at);
create index weekly_reviews_user_week_idx on public.weekly_reviews(user_id, week_start_date);
create index experiments_user_id_idx on public.experiments(user_id);
create index coaching_insights_user_id_idx on public.coaching_insights(user_id);

-- updated_at triggers
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger commitments_set_updated_at before update on public.commitments
  for each row execute function public.set_updated_at();
create trigger commitment_occurrences_set_updated_at before update on public.commitment_occurrences
  for each row execute function public.set_updated_at();
create trigger experiments_set_updated_at before update on public.experiments
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, timezone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'timezone', 'UTC')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.commitments enable row level security;
alter table public.commitment_occurrences enable row level security;
alter table public.check_ins enable row level security;
alter table public.behavior_events enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.experiments enable row level security;
alter table public.coaching_insights enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

create policy "commitments_all_own" on public.commitments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "occurrences_all_own" on public.commitment_occurrences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "check_ins_all_own" on public.check_ins for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "behavior_events_select_own" on public.behavior_events for select using (auth.uid() = user_id);
create policy "behavior_events_insert_own" on public.behavior_events for insert with check (auth.uid() = user_id);
create policy "weekly_reviews_all_own" on public.weekly_reviews for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "experiments_all_own" on public.experiments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "coaching_insights_all_own" on public.coaching_insights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
