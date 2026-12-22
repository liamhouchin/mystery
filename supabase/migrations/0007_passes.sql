alter table public.profiles add column free_used_at timestamptz;
create table public.passes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  source text not null check (source='comp'),
  starts_at timestamptz not null default now(),
  ends_at timestamptz, granted_by uuid references public.profiles on delete set null,
  note text, revoked_at timestamptz, created_at timestamptz not null default now(),
  check (ends_at is null or ends_at>starts_at)
);
create index passes_owner on public.passes(profile_id) where revoked_at is null;
create table public.host_settings (
  singleton boolean primary key default true check(singleton),
  paused boolean not null default false
);
insert into public.host_settings default values;
alter table public.passes enable row level security;
alter table public.host_settings enable row level security;
alter table public.games
  add column started_at timestamptz,
  add column pass_id uuid references public.passes on delete set null;
update public.games set started_at=created_at where stage<>'lobby' or (gen->>'run')::int>0;
create index games_starts on public.games(started_at);

-- One decision for both lobby creation and the versioned start. Only the latter spends.
create function public.host_access(account uuid, ready boolean, enforce boolean, daily_limit int)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  profile profiles; permit uuid;
  today timestamptz := date_trunc('day',now(),'UTC');
begin
  if not ready then
    if (select paused from host_settings) then return 'paused'; end if;
    if (select count(*) from games where started_at>=today and story_id is null)>=daily_limit
      then return 'rate_limited'; end if;
  end if;
  select * into profile from profiles where id=account;
  if profile.role='admin' then return 'admin'; end if;
  if not enforce then return 'open'; end if;
  if profile.id is null then return 'sign_in'; end if;
  select id into permit from passes where profile_id=account and revoked_at is null
    and starts_at<=now() and (ends_at is null or ends_at>now()) order by ends_at, id limit 1 for update;
  if permit is not null then
    if not ready and (select count(*) from games where pass_id=permit and started_at>=today and story_id is null)>=3
      then return 'rate_limited'; end if;
    return permit::text;
  end if;
  if ready and profile.free_used_at is null then return 'free'; end if;
  return 'pass_required';
end $$;

create function public.reserve_lobby(candidate jsonb, account uuid, creator_limit int, daily_limit int, enforce boolean)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  ready boolean := candidate#>>'{config,storyId}' is not null;
  access text;
begin
  perform pg_advisory_xact_lock(240621,1);
  access := host_access(account,ready,enforce,daily_limit);
  if access in ('sign_in','pass_required','paused','rate_limited') then return access; end if;
  -- Retain the anonymous creator bound. Do not charge the global story budget for lobbies.
  if access='open' and not ready and
    (select count(*) from games where creator_key=candidate->>'creator_key' and story_id is null
      and created_at>=now()-interval '24 hours')>=creator_limit then return 'rate_limited'; end if;
  insert into games(id, code, stage, config, gen, host_guest_id, creator_key, host_profile_id)
    select g.id,g.code,'lobby',g.config,g.gen,g.host_guest_id,g.creator_key,account
    from jsonb_populate_record(null::games,candidate) g;
  return 'ok';
end $$;

create function public.start_case(gid uuid, expected_version int, patch jsonb, daily_limit int, enforce boolean)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare
  g games; access text; ready boolean;
begin
  perform pg_advisory_xact_lock(240621,1);
  select * into g from games where id=gid and version=expected_version and stage in ('lobby','generating') for update;
  if not found then return null; end if;
  ready := g.story_id is not null;
  if (ready and patch->>'stage'<>'briefs') or (not ready and patch->>'stage'<>'generating')
    then raise exception 'invalid start'; end if;
  if g.started_at is null then
    access := host_access(g.host_profile_id,ready,enforce,daily_limit);
    if access in ('sign_in','pass_required','paused','rate_limited') then return jsonb_build_object('denied',access); end if;
    if access='free' then
      update profiles set free_used_at=now() where id=g.host_profile_id and free_used_at is null;
      if not found then return jsonb_build_object('denied','pass_required'); end if;
    elsif access not in ('open','admin') then g.pass_id := access::uuid;
    end if;
  elsif not ready and (select paused from host_settings) then
    return jsonb_build_object('denied','paused');
  end if;
  update games set stage=patch->>'stage', version=version+1, started_at=coalesce(g.started_at,now()),
    pass_id=g.pass_id, gen=coalesce(patch->'gen',g.gen), mystery=coalesce(patch->'mystery',g.mystery),
    murderer_guest_id=coalesce((patch->>'murderer_guest_id')::uuid,g.murderer_guest_id)
  where id=gid returning * into g;
  return to_jsonb(g);
end $$;

-- Never return game records or solution text to the admin screen.
create function public.daily_totals() returns jsonb language sql set search_path=public,pg_temp as $$
  select jsonb_build_object('games', count(*), 'written', count(*) filter(where story_id is null),
    'input',coalesce(sum((gen#>>'{usage,inputTokens}')::bigint),0),
    'output',coalesce(sum((gen#>>'{usage,outputTokens}')::bigint),0),
    'writes',coalesce(sum((gen#>>'{usage,cacheWriteTokens}')::bigint),0),
    'reads',coalesce(sum((gen#>>'{usage,cacheReadTokens}')::bigint),0))
  from games where started_at>=date_trunc('day',now(),'UTC');
$$;
create function public.find_profile(address text) returns uuid language sql set search_path=public,pg_temp as $$
  select id from auth.users where lower(email)=lower(address) limit 1;
$$;
revoke execute on function public.host_access(uuid,boolean,boolean,int), public.reserve_lobby(jsonb,uuid,int,int,boolean),
  public.start_case(uuid,int,jsonb,int,boolean), public.daily_totals(), public.find_profile(text)
  from public,anon,authenticated;
grant execute on function public.host_access(uuid,boolean,boolean,int), public.reserve_lobby(jsonb,uuid,int,int,boolean),
  public.start_case(uuid,int,jsonb,int,boolean), public.daily_totals(), public.find_profile(text)
  to service_role;
