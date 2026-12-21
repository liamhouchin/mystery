-- Paste this whole file into Supabase → SQL Editor → New query → Run. Runs as one transaction: if anything fails, nothing changes.
begin;

-- ===== supabase/migrations/0002_spend_guards.sql
-- Serialize only creation. The second statement sees earlier reservations after waiting.
create function public.reserve_game(candidate jsonb, creator_limit int, global_limit int)
returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  g games := jsonb_populate_record(null::games, candidate);
  total bigint;
  own bigint;
begin
  perform pg_advisory_xact_lock(240621, 1);
  select count(*), count(*) filter (where creator_key = g.creator_key)
    into total, own from games where created_at >= now() - interval '24 hours';
  if own >= creator_limit or total >= global_limit then return false; end if;
  insert into games(id, code, stage, config, gen, host_guest_id, creator_key)
    values (g.id, g.code, g.stage, g.config, g.gen, g.host_guest_id, g.creator_key);
  return true;
end $$;
revoke execute on function public.reserve_game(jsonb,int,int) from public, anon, authenticated;
grant execute on function public.reserve_game(jsonb,int,int) to service_role;

-- ===== supabase/migrations/0003_seat_recovery.sql
-- Apply before deploying seat recovery. Keep the old nullable columns for rollout.
begin;
alter table games add column seat_revision bigint not null default 0;
alter table guests add column last_seen_at timestamptz not null default now();

create table rejoin_requests (
  id uuid primary key,
  game_id uuid not null references games on delete cascade,
  guest_id uuid not null references guests on delete cascade,
  token_hash text not null,
  short_code text not null,
  requested_at timestamptz not null,
  approvals uuid[] not null default '{}',
  status text not null default 'open' check (status in ('open','approved','refused','expired'))
);
create index open_requests on rejoin_requests(game_id, guest_id) where status = 'open';
alter table rejoin_requests enable row level security;

create table seat_exits (
  game_id uuid not null references games on delete cascade,
  token_hash text not null,
  reason text not null check (reason in ('removed','replaced')),
  primary key (game_id, token_hash)
);
alter table seat_exits enable row level security;

-- Start uses UPDATE games WHERE version = ... . Both operations lock that row.
-- A join that wins invalidates an older snapshot of the cast.
create function join_seat(gid uuid, seat uuid, player text, digest text, at_time timestamptz)
returns text language plpgsql set search_path = public, pg_temp as $$
begin
  perform 1 from games where id = gid and stage = 'lobby' for update;
  if not found then return 'started'; end if;
  if (select count(*) from guests where game_id = gid) >= 8 then return 'full'; end if;
  insert into guests(id,game_id,name,token_hash,joined_at,last_seen_at)
    values(seat,gid,player,digest,at_time,at_time) on conflict do nothing;
  if not found then return 'duplicate'; end if;
  update games set version = version + 1 where id = gid;
  return 'ok';
end $$;

create function mark_seen(gid uuid, seat uuid, digest text, at_time timestamptz)
returns void language plpgsql set search_path = public, pg_temp as $$
begin
  perform 1 from games where id = gid for update;
  update guests set last_seen_at = at_time
    where game_id = gid and id = seat and token_hash = digest
      and last_seen_at <= at_time - interval '15 seconds';
  if found then update games set seat_revision = seat_revision + 1 where id = gid; end if;
end $$;

-- The server evaluates permissions against the two revisions it read before
-- loading guests and requests. A concurrent change forces a fresh decision.
create function change_seat(gid uuid, expected_version int, expected_revision bigint,
                            change jsonb, at_time timestamptz)
returns boolean language plpgsql set search_path = public, pg_temp as $$
declare
  action text := change->>'kind';
  req jsonb := change->'request';
  seat uuid := coalesce(change->>'guestId', req->>'guestId')::uuid;
  rid uuid := (req->>'id')::uuid;
  old_hash text;
  new_hash text;
  g games%rowtype;
begin
  select * into g from games where id = gid and version = expected_version
    and seat_revision = expected_revision for update;
  if not found then return false; end if;
  select token_hash into old_hash from guests where id = seat and game_id = gid;
  if not found then return false; end if;

  if action = 'remove' then
    if g.stage <> 'lobby' or g.host_guest_id = seat then return false; end if;
    insert into seat_exits values(gid, old_hash, 'removed');
    update games set version = version + 1, detective_guest_id = nullif(detective_guest_id, seat),
      config = config #- array['appearances',seat::text] where id = gid;
    delete from guests where id = seat;
  elsif action = 'request' then
    update rejoin_requests set status = 'expired' where guest_id = seat and status = 'open'
      and requested_at <= at_time - interval '5 minutes';
    if (select count(*) from rejoin_requests where guest_id = seat and status = 'open') >= 3
      then return false; end if;
    insert into rejoin_requests(id,game_id,guest_id,token_hash,short_code,requested_at)
      values(rid,gid,seat,req->>'tokenHash',req->>'shortCode',at_time);
  elsif action = 'answer' then
    update rejoin_requests set status = change->>'status',
      approvals = array(select jsonb_array_elements_text(req->'approvals')::uuid)
      where id = rid and guest_id = seat and game_id = gid and status = 'open'
        and requested_at > at_time - interval '5 minutes'
      returning token_hash into new_hash;
    if not found then return false; end if;
    if change->>'status' = 'approved' then
      insert into seat_exits values(gid, old_hash, 'replaced');
      update guests set token_hash = new_hash, last_seen_at = at_time where id = seat;
      update rejoin_requests set status = 'refused' where guest_id = seat and status = 'open';
    end if;
  else
    return false;
  end if;
  update games set seat_revision = seat_revision + 1 where id = gid;
  return true;
end $$;

revoke execute on function join_seat, mark_seen, change_seat from public, anon, authenticated;
grant execute on function join_seat, mark_seen, change_seat to service_role;
grant select, insert, update, delete on rejoin_requests, seat_exits to service_role;
commit;

-- ===== supabase/migrations/0004_vote_window.sql
-- Serialize the final vote with the game update that reveals the answer.
create or replace function public.check_vote_window()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform 1 from public.games where id = new.game_id and stage = 'voting' for update;
  if not found then
    raise exception 'Voting is closed' using errcode = 'P4004';
  end if;
  return new;
end;
$$;

drop trigger if exists check_vote_window on public.votes;
create trigger check_vote_window before insert on public.votes
for each row execute function public.check_vote_window();

-- ===== supabase/migrations/0005_selfies.sql
-- Keep photos off the game row and delete them with their seats.
alter table public.guests
  add column selfie_id uuid,
  add column selfie text check (length(selfie) <= 131072),
  add constraint selfie_pair check ((selfie_id is null) = (selfie is null));

create function public.save_appearance(gid uuid, seat uuid, digest text, expected_version int, look jsonb, photo text)
returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  perform 1 from games where id = gid and version = expected_version and stage = 'lobby' for update;
  if not found then return false; end if;

  update guests set selfie_id = (look->>'selfieId')::uuid,
    selfie = case when look->>'selfieId' is null then null else coalesce(photo, selfie) end
  where game_id = gid and id = seat and token_hash = digest;
  if not found then return false; end if;

  update games set version = version + 1,
    config = jsonb_set(config, '{appearances}', coalesce(config->'appearances', '{}'::jsonb)
      || jsonb_build_object(seat::text, look))
  where id = gid;
  return true;
end;
$$;
revoke execute on function public.save_appearance(uuid,uuid,text,int,jsonb,text) from public, anon, authenticated;
grant execute on function public.save_appearance(uuid,uuid,text,int,jsonb,text) to service_role;

-- ===== supabase/migrations/0006_accounts.sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'player' check (role in ('player','admin')),
  created_at timestamptz not null default now()
);
create table public.game_results (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  game_id uuid not null,
  played_at timestamptz not null,
  title text not null, setting_name text not null, story_id text,
  my_role text not null, culprit text not null,
  caught boolean not null, was_right boolean, players text[] not null,
  unique(profile_id, game_id)
);
alter table public.profiles enable row level security;
alter table public.game_results enable row level security;
alter table public.guests add column profile_id uuid references public.profiles on delete set null,
  add unique(game_id, profile_id);
alter table public.games
  add column story_id text generated always as (config->>'storyId') stored,
  add column host_profile_id uuid references public.profiles on delete set null;

-- Explicit allowlist. Match verdict() including absent votes and excluding the culprit.
create function public.record_results(gid uuid) returns void
language sql set search_path = public, pg_temp as $$
  insert into game_results(profile_id, game_id, played_at, title, setting_name, story_id,
                           my_role, culprit, caught, was_right, players)
  select seat.profile_id, g.id, g.created_at, g.mystery->>'title',
    coalesce(g.config#>>'{setting,name}', 'Country manor'), g.story_id,
    case seat.id when g.murderer_guest_id then 'murderer'
                 when g.detective_guest_id then 'detective' else 'guest' end,
    culprit.name,
    (select count(*) from votes v where v.game_id=g.id and v.guest_id<>culprit.id
      and v.suspect_guest_id=culprit.id) * 2 > cardinality(roster.names)-1,
    case when seat.id<>culprit.id then coalesce(mine.suspect_guest_id=culprit.id,false) end,
    roster.names
  from games g join guests seat on seat.game_id=g.id
  join guests culprit on culprit.id=g.murderer_guest_id and culprit.game_id=g.id
  left join votes mine on mine.guest_id=seat.id and mine.game_id=g.id
  cross join lateral (select array_agg(name order by joined_at) as names from guests where game_id=g.id) roster
  -- Only once the detective has shown everyone the answer (room_index past the last room).
  where g.id=gid and g.stage='reveal' and g.room_index >= jsonb_array_length(g.config->'rooms')
    and seat.profile_id is not null
  on conflict (profile_id, game_id) do nothing;
$$;

create function public.on_reveal() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  perform record_results(new.id);
  return new;
end $$;
create trigger save_history after update of stage, room_index on public.games
  for each row when (new.stage='reveal'
    and (old.stage is distinct from new.stage or old.room_index is distinct from new.room_index))
  execute function public.on_reveal();

create function public.link_seat(room_code text, digest text, account uuid) returns boolean
language plpgsql set search_path = public, pg_temp as $$
declare
  g games;
  seat uuid;
begin
  select * into g from games where code=room_code for update;
  if not found then return false; end if;
  update guests set profile_id=account where game_id=g.id and token_hash=digest
    and (profile_id is null or profile_id=account)
    and not exists (select 1 from guests other where other.game_id=g.id
      and other.profile_id=account and other.token_hash<>digest)
    returning id into seat;
  if not found then return false; end if;
  if g.host_guest_id=seat then
    update games set host_profile_id=account where id=g.id and host_profile_id is null;
  end if;
  if g.stage='reveal' then perform record_results(g.id); end if;
  return true;
end $$;

revoke execute on function public.link_seat(text,text,uuid), public.record_results(uuid), public.on_reveal() from public, anon, authenticated;
grant execute on function public.link_seat(text,text,uuid), public.record_results(uuid), public.on_reveal() to service_role;

-- ===== supabase/migrations/0007_passes.sql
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

-- ===== supabase/migrations/0008_events.sql
-- Planned parties and their replies. Scheduling stays apart from live game
-- state: a game row exists only after the host presses Start.
-- RLS on with no policies, like every other table: only the server reads these.

create table public.events (
  id               uuid primary key,
  code             text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  host_token_hash  text not null,
  host_name        text not null check (char_length(host_name) between 1 and 24),
  title            text not null check (char_length(title) between 1 and 60),
  starts_at        timestamptz not null,
  time_zone        text not null check (char_length(time_zone) <= 64),
  venue            text not null default '' check (char_length(venue) <= 120),
  notes            text not null default '' check (char_length(notes) <= 300),
  setup            jsonb not null,
  status           text not null default 'planned' check (status in ('planned', 'cancelled')),
  game_id          uuid references public.games (id) on delete set null,
  game_code        text,
  version          int not null default 0,
  creator_key      text not null,
  created_at       timestamptz not null default now()
);
create index events_starts_at on public.events (starts_at);
create index events_creator on public.events (creator_key, created_at);
create index events_game on public.events (game_id) where game_id is not null;

create table public.rsvps (
  id          uuid primary key,
  event_id    uuid not null references public.events (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 24),
  answer      text not null check (answer in ('going', 'maybe', 'no')),
  token_hash  text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index rsvps_name_per_event on public.rsvps (event_id, lower(name));
create index rsvps_event on public.rsvps (event_id, created_at);
create index rsvps_token on public.rsvps (event_id, token_hash);

alter table public.events enable row level security;
alter table public.rsvps  enable row level security;

-- One reply per first name, a cap per party, and none once it is cancelled or started.
create function public.add_rsvp(candidate jsonb, max_rsvps int)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  e events;
begin
  select * into e from events where id=(candidate->>'event_id')::uuid for update;
  if not found or e.status<>'planned' or e.game_code is not null then return 'closed'; end if;
  if exists(select from rsvps where event_id=e.id and lower(name)=lower(candidate->>'name')) then return 'duplicate'; end if;
  if (select count(*) from rsvps where event_id=e.id)>=max_rsvps then return 'full'; end if;
  insert into rsvps(id, event_id, name, answer, token_hash, created_at, updated_at)
    select r.id, r.event_id, r.name, r.answer, r.token_hash, r.created_at, r.updated_at
    from jsonb_populate_record(null::rsvps, candidate) r;
  return 'ok';
exception when unique_violation then
  return 'duplicate';
end $$;

-- Starting links a game once. A concurrent loser gets the winner's code back.
create function public.link_event_game(eid uuid, gid uuid, gcode text)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  e events;
begin
  select * into e from events where id=eid for update;
  if not found or e.status<>'planned' then return null; end if;
  if e.game_code is null then
    update events set game_id=gid, game_code=gcode, version=version+1 where id=eid;
    return gcode;
  end if;
  return e.game_code;
end $$;

revoke execute on function public.add_rsvp(jsonb,int), public.link_event_game(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.add_rsvp(jsonb,int), public.link_event_game(uuid,uuid,text) to service_role;
grant select, insert, update, delete on public.events, public.rsvps to service_role;

commit;
