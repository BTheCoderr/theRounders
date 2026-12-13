-- Apply after the multiplayer and lobby schema drafts. Development only.
begin;
create table public.draft_rated_catalog (
 player_season_id text not null,
 position text not null check(position in ('PG','SG','SF','PF','C')),
 athlete_id text not null,
 overall integer not null check(overall between 55 and 99),
 rating_version integer not null check(rating_version=2),
 primary key(player_season_id,position)
);
alter table public.draft_rated_catalog enable row level security;
revoke all on public.draft_rated_catalog from public,anon,authenticated;
grant select,insert on public.draft_rated_catalog to service_role;
-- Populate exclusively from the validated, frozen V2 catalog, never client data.
create function public.draft_submit_roster(p_actor uuid,p_league uuid,p_ids text[])
returns void language plpgsql security invoker set search_path='' as $$
declare l public.draft_leagues%rowtype; n integer; total integer; distinct_athletes integer;
begin
 if p_actor is null or coalesce(cardinality(p_ids),0)<>5 then raise exception 'Five selections required'; end if;
 select * into l from public.draft_leagues where id=p_league for update;
 if not found or l.status<>'draft' then raise exception 'Draft unavailable'; end if;
 if not exists(select 1 from public.draft_league_members where league_id=p_league and user_id=p_actor) then raise exception 'Membership required'; end if;
 select count(*),count(distinct c.athlete_id),sum(round(8+34*power((c.overall-55)/44.0,2))::integer)
 into n,distinct_athletes,total
 from unnest(p_ids) with ordinality as x(pid,slot)
 join public.draft_rated_catalog c on c.player_season_id=x.pid and c.position=(array['PG','SG','SF','PF','C'])[x.slot::integer];
 if n<>5 or distinct_athletes<>5 or total>l.salary_cap then raise exception 'Invalid roster or salary cap exceeded'; end if;
 delete from public.draft_league_rosters where league_id=p_league and user_id=p_actor and season_number=l.season_number;
 insert into public.draft_league_rosters(league_id,user_id,season_number,position,player_season_id,athlete_id,salary)
 select p_league,p_actor,l.season_number,c.position,c.player_season_id,c.athlete_id,round(8+34*power((c.overall-55)/44.0,2))::integer
 from unnest(p_ids) with ordinality as x(pid,slot)
 join public.draft_rated_catalog c on c.player_season_id=x.pid and c.position=(array['PG','SG','SF','PF','C'])[x.slot::integer];
end $$;
-- Double round robin, one match per participant per round; odd leagues get a bye.
create function public.draft_schedule_season(p_actor uuid,p_league uuid)
returns integer language plpgsql security invoker set search_path='' as $$
declare l public.draft_leagues%rowtype; members uuid[]; n integer; r integer; i integer; a uuid; b uuid; tmp uuid; games integer:=0;
begin
 select * into l from public.draft_leagues where id=p_league for update;
 if not found or p_actor is distinct from l.commissioner_id or l.status<>'draft' then raise exception 'Commissioner draft required'; end if;
 select array_agg(user_id order by user_id) into members from public.draft_league_members where league_id=p_league;
 if coalesce(cardinality(members),0)<2 then raise exception 'Insufficient members'; end if;
 if exists(select 1 from unnest(members) m(uid) where (select count(*) from public.draft_league_rosters t where t.league_id=p_league and t.user_id=m.uid and t.season_number=l.season_number)<>5 or (select sum(salary) from public.draft_league_rosters t where t.league_id=p_league and t.user_id=m.uid and t.season_number=l.season_number)>l.salary_cap) then raise exception 'All rosters must be ready'; end if;
 if cardinality(members)%2=1 then members:=array_append(members,null::uuid); end if;
 n:=cardinality(members);
 for r in 1..(n-1) loop
  for i in 1..(n/2) loop
   a:=members[i];b:=members[n+1-i];
   if a is not null and b is not null then
    if (r+i)%2=0 then tmp:=a;a:=b;b:=tmp;end if;
    insert into public.draft_league_games(league_id,season_number,round_number,home_id,away_id,seed)
    values(p_league,l.season_number,r,a,b,('x'||substr(md5(p_league::text||':'||l.season_number||':'||r||':'||a||':'||b),1,8))::bit(32)::bigint),
    (p_league,l.season_number,r+n-1,b,a,('x'||substr(md5(p_league::text||':'||l.season_number||':'||(r+n-1)||':'||b||':'||a),1,8))::bit(32)::bigint);
    games:=games+2;
   end if;
  end loop;
  tmp:=members[n];for i in reverse n..3 loop members[i]:=members[i-1];end loop;members[2]:=tmp;
 end loop;
 update public.draft_leagues set status='regular' where id=p_league;
 return games;
end $$;
revoke all on function public.draft_submit_roster(uuid,uuid,text[]),public.draft_schedule_season(uuid,uuid) from public,anon,authenticated;
grant execute on function public.draft_submit_roster(uuid,uuid,text[]),public.draft_schedule_season(uuid,uuid) to service_role;
commit;
