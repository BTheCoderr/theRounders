-- Rounders: historical closing lines (college: CollegeFootballData / CollegeBasketballData) matched
-- to archived games, for backtesting against the market and learning the blend weight on real
-- history; plus raw responses from discovery-stage providers (OddsPapi). Server-only, additive.
create table if not exists public.rounders_market_history (
  id bigint generated always as identity primary key,
  sport text not null check (sport in ('NBA','NFL','NCAAM','NCAAF','NHL','MLB')),
  provider text not null,                 -- 'cfbd' | 'cbbd'
  source_game_id text not null,
  season integer not null,
  occurred_at timestamptz not null,       -- the archive game's start (join key with the backtest)
  espn_event_id text,
  home text not null,                     -- archive (canonical) names, in the archive's home/away order
  away text not null,
  books integer not null check (books > 0),
  spread_home numeric,                    -- consensus closing home spread across the listed books
  total numeric,
  home_moneyline integer,
  away_moneyline integer,
  spread_open numeric,
  total_open numeric,
  fetched_at timestamptz not null default now(),
  unique (sport, provider, source_game_id)
);
create index if not exists rounders_market_history_game on public.rounders_market_history (sport, occurred_at);
alter table public.rounders_market_history enable row level security;

create table if not exists public.rounders_provider_raw (
  id bigint generated always as identity primary key,
  provider text not null,
  kind text not null,                      -- e.g. 'sports', 'tournaments:12', 'markets', 'odds'
  fetched_at timestamptz not null default now(),
  status integer not null,
  body jsonb
);
create index if not exists rounders_provider_raw_kind on public.rounders_provider_raw (provider, kind, fetched_at desc);
alter table public.rounders_provider_raw enable row level security;
