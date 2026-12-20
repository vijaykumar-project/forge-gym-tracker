-- Run this script in Supabase SQL Editor.
-- All personal tables are protected by Row Level Security.
create extension if not exists pgcrypto;

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_date date not null default current_date,
  split_name text not null,
  notes text,
  payload jsonb not null default '{"exercises":[]}'::jsonb,
  completed boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_on date not null default current_date,
  calories integer check (calories is null or calories >= 0),
  protein_g numeric(7,2) check (protein_g is null or protein_g >= 0),
  carbs_g numeric(7,2) check (carbs_g is null or carbs_g >= 0),
  fats_g numeric(7,2) check (fats_g is null or fats_g >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recorded_on date not null default current_date,
  weight_kg numeric(6,2),
  chest_cm numeric(6,2),
  waist_cm numeric(6,2),
  arms_cm numeric(6,2),
  thighs_cm numeric(6,2),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.workout_sessions enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.body_metrics enable row level security;

drop policy if exists "Users manage own workouts" on public.workout_sessions;
create policy "Users manage own workouts" on public.workout_sessions
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own nutrition" on public.nutrition_logs;
create policy "Users manage own nutrition" on public.nutrition_logs
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own metrics" on public.body_metrics;
create policy "Users manage own metrics" on public.body_metrics
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists workout_sessions_user_date_idx on public.workout_sessions(user_id, workout_date desc);
create index if not exists nutrition_logs_user_date_idx on public.nutrition_logs(user_id, logged_on desc);
create index if not exists body_metrics_user_date_idx on public.body_metrics(user_id, recorded_on desc);
