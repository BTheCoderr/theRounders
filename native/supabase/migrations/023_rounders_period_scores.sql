-- Rounders: score by period (quarters, halves, periods, innings; overtime appended) for finished
-- games, from ESPN's public scoreboard. Rows are stored only when the periods sum to the final.
create table if not exists public.rounders_period_scores (
  sport text not null check (sport in ('NBA','NFL','NCAAM','NCAAF','NHL','MLB')),
  event_id text not null check (event_id ~ '^[0-9]{1,20}$'),
  game_at timestamptz not null,
  season_type smallint not null default 0,
  home text not null, away text not null,
  home_team_id text not null, away_team_id text not null,
  home_periods smallint[] not null,
  away_periods smallint[] not null,
  home_score smallint not null, away_score smallint not null,
  fetched_at timestamptz not null default now(),
  primary key (sport, event_id),
  check (cardinality(home_periods) = cardinality(away_periods) and cardinality(home_periods) between 1 and 30)
);
create index if not exists rounders_period_scores_time on public.rounders_period_scores (sport, game_at);
alter table public.rounders_period_scores enable row level security;
revoke all on table public.rounders_period_scores from anon, authenticated;
-- Days already fetched for the backfill, so a day ESPN has no period data for is not retried forever.
create table if not exists public.rounders_period_days (
  sport text not null,
  day date not null,
  checked_at timestamptz not null default now(),
  games integer not null default 0,
  primary key (sport, day)
);
alter table public.rounders_period_days enable row level security;
revoke all on table public.rounders_period_days from anon, authenticated;
