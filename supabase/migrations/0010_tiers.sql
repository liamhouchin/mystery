-- Tiers: free case once, pass for everything, admin unlimited. Additive except that the three
-- entitlement functions from 0007 are replaced by versions that take the story and tier settings.
-- Every check runs inside SQL under the same advisory lock as before.

-- Passes can now come from a test checkout or (later) a payment provider. One pass per checkout.
alter table public.passes drop constraint passes_source_check;
alter table public.passes add constraint passes_source_check check (source in ('comp','test','stripe'));
alter table public.passes add column checkout_id text unique;

-- Written-story starts per account. Kept apart from games so the weekly allowance survives game cleanup.
create table public.written_starts (
  game_id uuid primary key,
  profile_id uuid not null references public.profiles on delete cascade,
  started_at timestamptz not null default now()
);
create index written_starts_owner on public.written_starts(profile_id, started_at);

-- Grants for someone who has not signed in yet, keyed by lower-cased email. Applied at first sign-in.
create table public.pending_grants (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  kind text not null check (kind in ('admin','pass')),
  days int check (days between 1 and 365),
  granted_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  check (kind <> 'pass' or days is not null)
);
create unique index pending_admin_once on public.pending_grants(email) where kind = 'admin';

create table public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor uuid references public.profiles on delete set null,
  action text not null,
  target_email text,
  detail jsonb not null default '{}',
  at timestamptz not null default now()
);
alter table public.written_starts enable row level security;
alter table public.pending_grants enable row level security;
alter table public.admin_audit enable row level security;

drop function public.reserve_lobby(jsonb,uuid,int,int,boolean);
drop function public.start_case(uuid,int,jsonb,int,boolean);
drop function public.host_access(uuid,boolean,boolean,int);

-- One decision for lobby creation and the versioned start. Only the start spends.
-- story is null for a written story. free_case is the one ready-made case every account gets once.
create function public.host_access(account uuid, story text, enforce boolean, daily_limit int, free_case text, weekly_limit int)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  profile profiles; permit uuid;
  ready boolean := story is not null;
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
  if profile.id is null then
    -- No account: the free case only.
    return case when ready and story=free_case then 'open' else 'sign_in' end;
  end if;
  select id into permit from passes where profile_id=account and revoked_at is null
    and starts_at<=now() and (ends_at is null or ends_at>now()) order by ends_at, id limit 1 for update;
  if permit is not null then
    if not ready and (select count(*) from written_starts where profile_id=account
      and started_at>now()-interval '7 days')>=weekly_limit then return 'weekly_limit'; end if;
    return permit::text;
  end if;
  if ready and story=free_case and profile.free_used_at is null then return 'free'; end if;
  return 'pass_required';
end $$;

create function public.reserve_lobby(candidate jsonb, account uuid, creator_limit int, daily_limit int,
  enforce boolean, free_case text, weekly_limit int)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  story text := candidate#>>'{config,storyId}';
  access text;
begin
  perform pg_advisory_xact_lock(240621,1);
  access := host_access(account,story,enforce,daily_limit,free_case,weekly_limit);
  if access in ('sign_in','pass_required','paused','rate_limited','weekly_limit') then return access; end if;
  if access='open' and story is null and
    (select count(*) from games where creator_key=candidate->>'creator_key' and story_id is null
      and created_at>=now()-interval '24 hours')>=creator_limit then return 'rate_limited'; end if;
  insert into games(id, code, stage, config, gen, host_guest_id, creator_key, host_profile_id)
    select g.id,g.code,'lobby',g.config,g.gen,g.host_guest_id,g.creator_key,account
    from jsonb_populate_record(null::games,candidate) g;
  return 'ok';
end $$;

create function public.start_case(gid uuid, expected_version int, patch jsonb, daily_limit int,
  enforce boolean, free_case text, weekly_limit int)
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
    access := host_access(g.host_profile_id,g.story_id,enforce,daily_limit,free_case,weekly_limit);
    if access in ('sign_in','pass_required','paused','rate_limited','weekly_limit')
      then return jsonb_build_object('denied',access); end if;
    if access='free' then
      update profiles set free_used_at=now() where id=g.host_profile_id and free_used_at is null;
      if not found then return jsonb_build_object('denied','pass_required'); end if;
    elsif access not in ('open','admin') then g.pass_id := access::uuid;
    end if;
    if not ready and g.host_profile_id is not null then
      insert into written_starts(game_id, profile_id) values (g.id, g.host_profile_id) on conflict do nothing;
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

-- A profile exists only after sign-in. Anyone else is "pending".
create function public.profile_by_email(address text) returns uuid
language sql set search_path=public,pg_temp as $$
  select p.id from profiles p join auth.users u on u.id=p.id where lower(u.email)=lower(address) limit 1;
$$;

create function public.is_admin(account uuid) returns boolean
language sql set search_path=public,pg_temp as $$
  select coalesce((select role='admin' from profiles where id=account), false);
$$;

-- Called at every sign-in with the verified email. bootstrap is true when the email is in ADMIN_EMAILS.
create function public.claim_grants(account uuid, address text, bootstrap boolean) returns void
language plpgsql set search_path=public,pg_temp as $$
declare a text := lower(address); r pending_grants;
begin
  perform pg_advisory_xact_lock(240621,1);
  if bootstrap then
    update profiles set role='admin' where id=account and role<>'admin';
    if found then insert into admin_audit(actor,action,target_email) values (null,'bootstrap_admin',a); end if;
  end if;
  for r in select * from pending_grants where email=a order by created_at for update loop
    if r.kind='admin' then
      update profiles set role='admin' where id=account;
    else
      insert into passes(profile_id,source,granted_by,ends_at,note)
        values (account,'comp',r.granted_by,now()+make_interval(days=>r.days),'pending grant');
    end if;
    insert into admin_audit(actor,action,target_email,detail)
      values (r.granted_by,'claim_'||r.kind,a,jsonb_build_object('days',r.days));
    delete from pending_grants where id=r.id;
  end loop;
end $$;

create function public.grant_admin(actor uuid, address text) returns text
language plpgsql set search_path=public,pg_temp as $$
declare a text := lower(address); t uuid;
begin
  perform pg_advisory_xact_lock(240621,1);
  if not is_admin(actor) then return 'forbidden'; end if;
  t := profile_by_email(a);
  if t is not null then
    if is_admin(t) then return 'already'; end if;
    update profiles set role='admin' where id=t;
    insert into admin_audit(actor,action,target_email) values (actor,'grant_admin',a);
    return 'granted';
  end if;
  insert into pending_grants(email,kind,granted_by) values (a,'admin',actor) on conflict do nothing;
  if not found then return 'already'; end if;
  insert into admin_audit(actor,action,target_email,detail) values (actor,'grant_admin',a,'{"pending":true}');
  return 'pending';
end $$;

create function public.revoke_admin(actor uuid, address text) returns text
language plpgsql set search_path=public,pg_temp as $$
declare a text := lower(address); t uuid;
begin
  perform pg_advisory_xact_lock(240621,1);
  if not is_admin(actor) then return 'forbidden'; end if;
  t := profile_by_email(a);
  if t = actor then return 'self'; end if;
  if t is null then
    delete from pending_grants where email=a and kind='admin';
    if not found then return 'not_found'; end if;
    insert into admin_audit(actor,action,target_email,detail) values (actor,'revoke_admin',a,'{"pending":true}');
    return 'cancelled';
  end if;
  if not is_admin(t) then return 'not_found'; end if;
  if (select count(*) from profiles where role='admin')<=1 then return 'last_admin'; end if;
  update profiles set role='player' where id=t;
  insert into admin_audit(actor,action,target_email) values (actor,'revoke_admin',a);
  return 'revoked';
end $$;

create function public.grant_comp_pass(actor uuid, address text, days int) returns text
language plpgsql set search_path=public,pg_temp as $$
declare a text := lower(address); t uuid;
begin
  perform pg_advisory_xact_lock(240621,1);
  if not is_admin(actor) then return 'forbidden'; end if;
  if days is null or days<1 or days>365 then return 'bad_days'; end if;
  t := profile_by_email(a);
  if t is not null then
    insert into passes(profile_id,source,granted_by,ends_at) values (t,'comp',actor,now()+make_interval(days=>days));
    insert into admin_audit(actor,action,target_email,detail) values (actor,'comp_pass',a,jsonb_build_object('days',days));
    return 'granted';
  end if;
  insert into pending_grants(email,kind,days,granted_by) values (a,'pass',days,actor);
  insert into admin_audit(actor,action,target_email,detail)
    values (actor,'comp_pass',a,jsonb_build_object('days',days,'pending',true));
  return 'pending';
end $$;

create function public.list_admins() returns jsonb language sql set search_path=public,pg_temp as $$
  select jsonb_build_object(
    'admins', coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'email',lower(u.email)) order by u.email)
      from profiles p join auth.users u on u.id=p.id where p.role='admin'),'[]'),
    'pending', coalesce((select jsonb_agg(email order by email) from pending_grants where kind='admin'),'[]'));
$$;

-- Idempotent on checkout_id. A second call with the same id returns the first pass and creates nothing.
-- A purchase made while a purchased pass is still running starts when that pass ends.
create function public.grant_checkout(account uuid, checkout text, provider text, days int) returns jsonb
language plpgsql set search_path=public,pg_temp as $$
declare pid uuid; owner uuid; base timestamptz;
begin
  perform pg_advisory_xact_lock(240621,1);
  select id, profile_id into pid, owner from passes where checkout_id=checkout;
  if pid is not null then
    return jsonb_build_object('created', false, 'mine', owner=account, 'pass', pid);
  end if;
  select coalesce(max(ends_at), now()) into base from passes where profile_id=account and revoked_at is null
    and source in ('test','stripe') and ends_at>now();
  insert into passes(profile_id,source,checkout_id,starts_at,ends_at)
    values (account,provider,checkout,base,base+make_interval(days=>days)) returning id into pid;
  return jsonb_build_object('created', true, 'mine', true, 'pass', pid);
end $$;

create function public.account_status(account uuid, weekly_limit int) returns jsonb
language plpgsql set search_path=public,pg_temp as $$
declare
  p profiles; ends timestamptz; active boolean; used int; oldest timestamptz;
begin
  select * into p from profiles where id=account;
  if p.id is null then return null; end if;
  select count(*)>0, case when bool_or(ends_at is null) then null else max(ends_at) end into active, ends from passes
    where profile_id=account and revoked_at is null and starts_at<=now() and (ends_at is null or ends_at>now());
  select count(*), min(started_at) into used, oldest from written_starts
    where profile_id=account and started_at>now()-interval '7 days';
  return jsonb_build_object('role',p.role,'freeUsed',p.free_used_at is not null,
    'passActive',coalesce(active,false),'passEnds',ends,
    'writtenUsed',used,'writtenLeft',greatest(weekly_limit-used,0),
    'writtenAgainAt',case when used>=weekly_limit then oldest+interval '7 days' end);
end $$;

revoke execute on function public.host_access(uuid,text,boolean,int,text,int),
  public.reserve_lobby(jsonb,uuid,int,int,boolean,text,int), public.start_case(uuid,int,jsonb,int,boolean,text,int),
  public.profile_by_email(text), public.is_admin(uuid), public.claim_grants(uuid,text,boolean),
  public.grant_admin(uuid,text), public.revoke_admin(uuid,text), public.grant_comp_pass(uuid,text,int),
  public.list_admins(), public.grant_checkout(uuid,text,text,int), public.account_status(uuid,int)
  from public,anon,authenticated;
grant execute on function public.host_access(uuid,text,boolean,int,text,int),
  public.reserve_lobby(jsonb,uuid,int,int,boolean,text,int), public.start_case(uuid,int,jsonb,int,boolean,text,int),
  public.profile_by_email(text), public.is_admin(uuid), public.claim_grants(uuid,text,boolean),
  public.grant_admin(uuid,text), public.revoke_admin(uuid,text), public.grant_comp_pass(uuid,text,int),
  public.list_admins(), public.grant_checkout(uuid,text,text,int), public.account_status(uuid,int)
  to service_role;

-- Supabase exposes everything in public to anon and authenticated over its REST API. Only the server
-- (service_role) uses this schema, so close it: row security stays on, and no function or table, old or
-- future, is reachable by the public keys.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
