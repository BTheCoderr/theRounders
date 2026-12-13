-- Reviewable schema draft; apply to isolated development database first.
begin;
create table public.draft_leagues (
 id uuid primary key default gen_random_uuid(),
 commissioner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 80),
 rules_version integer not null default 1 check (rules_version=1),
 rating_version integer not null default 2 check (rating_version=2),
 economy_mode text not null check(economy_mode in ('private-normalized','private-open','ranked','open')),
 salary_cap integer not null check(salary_cap between 120 and 150),
 max_members integer not null default 8 check(max_members between 2 and 16),
 season_number integer not null default 1 check(season_number>0),
 status text not null default 'lobby' check(status in ('lobby','draft','regular','playoffs','completed')),
 created_at timestamptz not null default now()
);
create table public.draft_league_members (
 league_id uuid not null references public.draft_leagues(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(league_id,user_id)
);
create index draft_league_members_user_idx on public.draft_league_members(user_id,league_id);
create table public.draft_wallet_entries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 event_id text not null check(char_length(event_id) between 1 and 200),
 currency text not null check(currency in ('coins','premium')),
 amount integer not null check(amount between -1000000 and 1000000 and amount<>0),
 reason text not null check(char_length(reason) between 1 and 100),
 created_at timestamptz not null default now(),
 unique(user_id,event_id)
);
create table public.draft_league_rosters (
 league_id uuid not null,
 user_id uuid not null,
 season_number integer not null check(season_number>0),
 position text not null check(position in ('PG','SG','SF','PF','C')),
 player_season_id text not null,
 athlete_id text not null,
 salary integer not null check(salary between 8 and 42),
 primary key(league_id,user_id,season_number,position),
 unique(league_id,user_id,season_number,athlete_id),
 foreign key(league_id,user_id) references public.draft_league_members(league_id,user_id) on delete cascade
);
create table public.draft_league_games (
 id uuid primary key default gen_random_uuid(),
 league_id uuid not null references public.draft_leagues(id) on delete cascade,
 season_number integer not null check(season_number>0),
 round_number integer not null check(round_number>0),
 home_id uuid not null,
 away_id uuid not null,
 seed bigint not null check(seed between 0 and 4294967295),
 simulation_version integer not null default 16 check(simulation_version=16),
 home_points integer check(home_points>=0),
 away_points integer check(away_points>=0),
 check(home_id<>away_id),
 check((home_points is null and away_points is null) or (home_points is not null and away_points is not null and home_points<>away_points)),
 unique(league_id,season_number,round_number,home_id,away_id),
 foreign key(league_id,home_id) references public.draft_league_members(league_id,user_id) on delete cascade,
 foreign key(league_id,away_id) references public.draft_league_members(league_id,user_id) on delete cascade
);
-- All writes reserved for trusted server code, never direct client requests.
alter table public.draft_leagues enable row level security;
alter table public.draft_league_members enable row level security;
alter table public.draft_wallet_entries enable row level security;
alter table public.draft_league_rosters enable row level security;
alter table public.draft_league_games enable row level security;
revoke all on public.draft_leagues,public.draft_league_members,public.draft_wallet_entries,public.draft_league_rosters,public.draft_league_games from public,anon,authenticated;
grant select on public.draft_leagues,public.draft_league_members,public.draft_wallet_entries,public.draft_league_rosters,public.draft_league_games to authenticated;
grant select,insert,update,delete on public.draft_leagues,public.draft_league_members,public.draft_league_rosters,public.draft_league_games to service_role;
grant select,insert on public.draft_wallet_entries to service_role;
revoke update,delete,truncate on public.draft_wallet_entries from service_role;
create policy draft_members_self on public.draft_league_members for select to authenticated using(user_id=(select auth.uid()));
create policy draft_wallet_self on public.draft_wallet_entries for select to authenticated using(user_id=(select auth.uid()));
create policy draft_leagues_member on public.draft_leagues for select to authenticated using(exists(select 1 from public.draft_league_members m where m.league_id=id and m.user_id=(select auth.uid())));
create policy draft_rosters_member on public.draft_league_rosters for select to authenticated using(exists(select 1 from public.draft_league_members m where m.league_id=draft_league_rosters.league_id and m.user_id=(select auth.uid())));
create policy draft_games_member on public.draft_league_games for select to authenticated using(exists(select 1 from public.draft_league_members m where m.league_id=draft_league_games.league_id and m.user_id=(select auth.uid())));
commit;
