-- Rounders: NBA player box scores (from ESPN game summaries) and immutable, graded prop projections.
create table if not exists public.rounders_player_box (
  sport text not null check (sport in ('NBA')),
  event_id text not null check (event_id ~ '^[0-9]{1,20}$'),
  game_at timestamptz not null,
  team_id text not null,
  team text not null,
  opponent_id text not null,
  player_id text not null,
  player_name text not null,
  position text,
  starter boolean not null default false,
  minutes numeric not null check (minutes > 0),
  pts integer not null, reb integer not null, ast integer not null, fg3m integer not null,
  stl integer not null default 0, blk integer not null default 0, tov integer not null default 0,
  fetched_at timestamptz not null default now(),
  primary key (sport, event_id, player_id)
);
create index if not exists rounders_player_box_player on public.rounders_player_box (sport, player_id, game_at);
create index if not exists rounders_player_box_game on public.rounders_player_box (sport, game_at);
alter table public.rounders_player_box enable row level security;

create table if not exists public.rounders_prop_predictions (
  id bigint generated always as identity primary key,
  sport text not null check (sport in ('NBA')),
  event_id text not null check (event_id ~ '^[0-9]{1,20}$'),
  starts_at timestamptz not null,
  home text not null, away text not null,
  team_id text not null, team text not null,
  player_id text not null, player_name text not null,
  stat text not null check (stat in ('pts','reb','ast','fg3m','pra')),
  model_version text not null,
  predicted_at timestamptz not null default now(),
  projected_minutes numeric not null,
  projection numeric not null check (projection >= 0),
  sd numeric not null check (sd > 0),
  line numeric,                 -- sportsbook line at lock time, when one was captured
  line_source text,
  over_probability numeric check (over_probability is null or (over_probability >= 0 and over_probability <= 1)),
  actual numeric,
  result text check (result is null or result in ('over','under','push','dnp')),
  graded_at timestamptz,
  unique (sport, event_id, player_id, stat, model_version),
  check (predicted_at < starts_at)
);
create index if not exists rounders_prop_predictions_event on public.rounders_prop_predictions (sport, event_id);
create index if not exists rounders_prop_predictions_pending on public.rounders_prop_predictions (sport, graded_at, starts_at);
alter table public.rounders_prop_predictions enable row level security;

create or replace function public.rounders_prop_predictions_freeze()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.event_id, new.player_id, new.stat, new.model_version, new.predicted_at, new.starts_at, new.projected_minutes,
      new.projection, new.sd, new.line, new.line_source, new.over_probability)
     is distinct from
     (old.event_id, old.player_id, old.stat, old.model_version, old.predicted_at, old.starts_at, old.projected_minutes,
      old.projection, old.sd, old.line, old.line_source, old.over_probability)
  then raise exception 'prop predictions are immutable'; end if;
  if old.graded_at is not null then raise exception 'prop prediction already graded'; end if;
  return new;
end $$;
drop trigger if exists rounders_prop_predictions_freeze on public.rounders_prop_predictions;
create trigger rounders_prop_predictions_freeze before update on public.rounders_prop_predictions
  for each row execute function public.rounders_prop_predictions_freeze();
