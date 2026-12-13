-- Apply only after rounders_multiplayer_v1.sql in isolated development.
begin;
create table public.draft_league_invites (
 token uuid primary key default gen_random_uuid(),
 league_id uuid not null references public.draft_leagues(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '7 days',
 revoked boolean not null default false
);
alter table public.draft_league_invites enable row level security;
revoke all on public.draft_league_invites from public,anon,authenticated;
grant select,insert,update,delete on public.draft_league_invites to service_role;

-- Only a trusted API may call these invoker functions. The API must derive
-- p_actor from a verified user token, never from the request body.
create function public.draft_create_league(p_actor uuid,p_name text,p_mode text,p_cap integer,p_capacity integer)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 if p_actor is null or p_mode is null or p_mode not in ('private-normalized','private-open') then raise exception 'Invalid league'; end if;
 insert into public.draft_leagues(commissioner_id,name,economy_mode,salary_cap,max_members)
 values(p_actor,trim(p_name),p_mode,p_cap,p_capacity) returning id into v_id;
 insert into public.draft_league_members(league_id,user_id) values(v_id,p_actor);
 return v_id;
end $$;

create function public.draft_invite_member(p_actor uuid,p_league uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_token uuid;
begin
 perform 1 from public.draft_leagues where id=p_league and commissioner_id=p_actor and status='lobby' for update;
 if not found then raise exception 'Commissioner lobby required'; end if;
 insert into public.draft_league_invites(league_id) values(p_league) returning token into v_token;
 return v_token;
end $$;

create function public.draft_join_league(p_actor uuid,p_token uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_capacity integer; v_status text;
begin
 if p_actor is null then raise exception 'Authentication required'; end if;
 select league_id into v_id from public.draft_league_invites where token=p_token and not revoked and expires_at>now();
 if not found then raise exception 'Invalid invitation'; end if;
 select max_members,status into v_capacity,v_status from public.draft_leagues where id=v_id for update;
 if not found then raise exception 'Invalid invitation'; end if;
 perform 1 from public.draft_league_invites where token=p_token and league_id=v_id and not revoked and expires_at>now() for update;
 if not found then raise exception 'Invalid invitation'; end if;
 if exists(select 1 from public.draft_league_members where league_id=v_id and user_id=p_actor) then return v_id; end if;
 if v_status<>'lobby' or (select count(*) from public.draft_league_members where league_id=v_id)>=v_capacity then raise exception 'League unavailable'; end if;
 insert into public.draft_league_members(league_id,user_id) values(v_id,p_actor);
 return v_id;
end $$;

create function public.draft_begin_league(p_actor uuid,p_league uuid)
returns void language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.draft_leagues where id=p_league and commissioner_id=p_actor and status='lobby' for update;
 if not found then raise exception 'Commissioner lobby required'; end if;
 if (select count(*) from public.draft_league_members where league_id=p_league)<2 then raise exception 'At least two members required'; end if;
 update public.draft_leagues set status='draft' where id=p_league;
 update public.draft_league_invites set revoked=true where league_id=p_league;
end $$;

revoke all on function public.draft_create_league(uuid,text,text,integer,integer),public.draft_invite_member(uuid,uuid),public.draft_join_league(uuid,uuid),public.draft_begin_league(uuid,uuid) from public,anon,authenticated;
grant execute on function public.draft_create_league(uuid,text,text,integer,integer),public.draft_invite_member(uuid,uuid),public.draft_join_league(uuid,uuid),public.draft_begin_league(uuid,uuid) to service_role;
commit;
