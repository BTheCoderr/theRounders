-- Rounders: NBA injury model fits (walk-forward on free ESPN box scores) and the injury adjustment
-- each play was decided with.
create table if not exists public.rounders_injury_model (
  id bigint generated always as identity primary key,
  sport text not null check (sport in ('NBA','NFL')),
  method text not null,
  k numeric not null,
  games integer not null,
  test_games integer not null,
  mae_base numeric not null,
  mae_adjusted numeric not null,
  improves boolean not null,
  fitted_at timestamptz not null default now()
);
create index if not exists rounders_injury_model_latest on public.rounders_injury_model (sport, fitted_at desc);
alter table public.rounders_injury_model enable row level security;
revoke all on table public.rounders_injury_model from anon, authenticated;

alter table public.rounders_plays add column if not exists base_margin numeric;
alter table public.rounders_plays add column if not exists injury_adjustment numeric;
alter table public.rounders_plays add column if not exists injury_detail jsonb;

-- Decisions stay immutable, now including the injury fields.
create or replace function public.rounders_plays_freeze()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.sport, new.event_id, new.starts_at, new.prediction_id, new.model_id, new.rule_version, new.method, new.decided_at,
      new.projected_margin, new.line_spread_home, new.line_source, new.line_captured_at, new.price, new.side, new.edge,
      new.differential_percent, new.stars, new.units, new.is_play, new.base_margin, new.injury_adjustment, new.injury_detail)
     is distinct from
     (old.sport, old.event_id, old.starts_at, old.prediction_id, old.model_id, old.rule_version, old.method, old.decided_at,
      old.projected_margin, old.line_spread_home, old.line_source, old.line_captured_at, old.price, old.side, old.edge,
      old.differential_percent, old.stars, old.units, old.is_play, old.base_margin, old.injury_adjustment, old.injury_detail)
  then raise exception 'play decisions are immutable'; end if;
  if old.graded_at is not null then raise exception 'play already graded'; end if;
  return new;
end $$;
