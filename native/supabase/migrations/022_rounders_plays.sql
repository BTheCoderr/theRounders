-- Rounders: plays ledger. One decision per official pick, made shortly before the start against the
-- market line of that moment; graded against that line, with closing line value. Decisions are
-- immutable; results can be written once.
create table if not exists public.rounders_plays (
  id bigint generated always as identity primary key,
  sport text not null check (sport in ('NBA','NFL','NCAAM','NCAAF','NHL','MLB')),
  event_id text not null check (event_id ~ '^[0-9]{1,20}$'),
  starts_at timestamptz not null,
  home text not null, away text not null,
  prediction_id bigint not null references public.rounders_predictions(id),
  model_id text not null,
  rule_version text not null,
  method text not null,
  decided_at timestamptz not null default now(),
  projected_margin numeric not null,
  line_spread_home numeric not null,
  line_source text not null,
  line_captured_at timestamptz not null,
  price integer not null default -110,
  side text not null check (side in ('home','away')),
  edge numeric not null,
  differential_percent numeric,
  stars numeric check (stars is null or (stars >= 0 and stars <= 3)),
  units numeric not null check (units >= 0),
  is_play boolean not null,
  close_spread_home numeric,
  clv_points numeric,
  final_home integer, final_away integer,
  ats_result text check (ats_result is null or ats_result in ('win','loss','push')),
  units_won numeric,
  graded_at timestamptz,
  unique (sport, event_id, rule_version),
  check (decided_at < starts_at),
  check (line_captured_at < starts_at)
);
create index if not exists rounders_plays_pending on public.rounders_plays (graded_at, starts_at);
create index if not exists rounders_plays_sport on public.rounders_plays (sport, starts_at);
alter table public.rounders_plays enable row level security;

create or replace function public.rounders_plays_freeze()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.sport, new.event_id, new.starts_at, new.prediction_id, new.model_id, new.rule_version, new.method, new.decided_at,
      new.projected_margin, new.line_spread_home, new.line_source, new.line_captured_at, new.price, new.side, new.edge,
      new.differential_percent, new.stars, new.units, new.is_play)
     is distinct from
     (old.sport, old.event_id, old.starts_at, old.prediction_id, old.model_id, old.rule_version, old.method, old.decided_at,
      old.projected_margin, old.line_spread_home, old.line_source, old.line_captured_at, old.price, old.side, old.edge,
      old.differential_percent, old.stars, old.units, old.is_play)
  then raise exception 'play decisions are immutable'; end if;
  if old.graded_at is not null then raise exception 'play already graded'; end if;
  return new;
end $$;
drop trigger if exists rounders_plays_freeze on public.rounders_plays;
create trigger rounders_plays_freeze before update on public.rounders_plays for each row execute function public.rounders_plays_freeze();
create or replace function public.rounders_plays_no_delete()
returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'plays cannot be deleted'; end $$;
drop trigger if exists rounders_plays_no_delete on public.rounders_plays;
create trigger rounders_plays_no_delete before delete on public.rounders_plays for each row execute function public.rounders_plays_no_delete();
revoke all on table public.rounders_plays from anon, authenticated;
