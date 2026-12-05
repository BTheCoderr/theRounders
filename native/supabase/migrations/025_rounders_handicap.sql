-- Rounders Handicapping Engine (shadow): every eligible opportunity per market (plays and passes),
-- decided before the start from data captured before the decision; graded after the final.
create table if not exists public.rounders_handicap_decisions (
  id bigint generated always as identity primary key,
  engine_version text not null,
  scorer text not null,
  sport text not null check (sport in ('NBA','NFL','NCAAM','NCAAF','NHL','MLB')),
  event_id text not null check (event_id ~ '^[0-9]{1,20}$'),
  market text not null check (market in ('spread','moneyline','total')),
  starts_at timestamptz not null,
  decided_at timestamptz not null,
  source text not null check (source in ('live','backfill')),
  prediction_id bigint not null references public.rounders_predictions(id),
  home text not null, away text not null,
  side text not null check (side in ('home','away','over','under')),
  line numeric, price integer not null,
  prior numeric not null, p numeric not null, edge numeric not null,
  played boolean not null, units numeric not null check (units in (0,1)),
  features jsonb not null, inputs jsonb not null default '{}'::jsonb,
  final_home integer, final_away integer,
  result text check (result is null or result in ('win','loss','push')),
  close_line numeric, clv numeric, units_won numeric,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (engine_version, sport, event_id, market),
  check (decided_at < starts_at)
);
create index if not exists rounders_handicap_pending on public.rounders_handicap_decisions (graded_at, starts_at);
create index if not exists rounders_handicap_learn on public.rounders_handicap_decisions (engine_version, sport, market, decided_at);
alter table public.rounders_handicap_decisions enable row level security;
revoke all on table public.rounders_handicap_decisions from anon, authenticated;

create or replace function public.rounders_handicap_freeze()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.engine_version,new.scorer,new.sport,new.event_id,new.market,new.starts_at,new.decided_at,new.source,new.prediction_id,
      new.side,new.line,new.price,new.prior,new.p,new.edge,new.played,new.units,new.features,new.inputs)
     is distinct from
     (old.engine_version,old.scorer,old.sport,old.event_id,old.market,old.starts_at,old.decided_at,old.source,old.prediction_id,
      old.side,old.line,old.price,old.prior,old.p,old.edge,old.played,old.units,old.features,old.inputs)
  then raise exception 'handicap decisions are immutable'; end if;
  if old.graded_at is not null then raise exception 'handicap decision already graded'; end if;
  return new;
end $$;
drop trigger if exists rounders_handicap_freeze on public.rounders_handicap_decisions;
create trigger rounders_handicap_freeze before update on public.rounders_handicap_decisions for each row execute function public.rounders_handicap_freeze();
create or replace function public.rounders_handicap_no_delete()
returns trigger language plpgsql set search_path = '' as $$ begin raise exception 'handicap decisions cannot be deleted'; end $$;
drop trigger if exists rounders_handicap_no_delete on public.rounders_handicap_decisions;
create trigger rounders_handicap_no_delete before delete on public.rounders_handicap_decisions for each row execute function public.rounders_handicap_no_delete();

create table if not exists public.rounders_handicap_models (
  id bigint generated always as identity primary key,
  engine_version text not null,
  sport text not null,
  market text not null check (market in ('spread','moneyline','total')),
  fitted_at timestamptz not null default now(),
  eligible boolean not null,
  reason text not null,
  graded integer not null,
  test_games integer not null,
  days numeric not null,
  prior_log_loss numeric, learned_log_loss numeric,
  block_wins integer not null,
  model jsonb
);
create index if not exists rounders_handicap_models_latest on public.rounders_handicap_models (engine_version, sport, market, fitted_at desc);
alter table public.rounders_handicap_models enable row level security;
revoke all on table public.rounders_handicap_models from anon, authenticated;
