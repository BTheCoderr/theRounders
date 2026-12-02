-- Rounders: shadow-mode results of the Walters-inspired engine vs the production champion.
-- Internal only (RLS on, no policies); written by the weekly shadow job, read by /internal/models.
create table if not exists public.rounders_shadow_comparisons (
  id bigint generated always as identity primary key,
  sport text not null check (sport in ('NBA','NFL','NCAAM','NCAAF','NHL','MLB')),
  run_at timestamptz not null default now(),
  engine_version text not null,
  champion text not null,
  evaluated_games integer not null check (evaluated_games >= 0),
  report jsonb not null
);
create index if not exists rounders_shadow_comparisons_sport on public.rounders_shadow_comparisons (sport, run_at desc);
alter table public.rounders_shadow_comparisons enable row level security;
revoke all on table public.rounders_shadow_comparisons from anon, authenticated;
