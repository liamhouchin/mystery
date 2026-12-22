-- Guest lists and character cards for ready-made parties planned ahead.
-- The host types everyone's name; the server fixes who plays which character
-- then and keeps it here. Each guest's personal link is stored only as a hash.
-- RLS on with no policies, like every other table: only the server reads these.

-- A signed-in host can manage the party from any device.
alter table public.events add column host_profile_id uuid references public.profiles (id) on delete set null;
create index events_host_profile on public.events (host_profile_id) where host_profile_id is not null;

create table public.event_guests (
  id            uuid primary key,
  event_id      uuid not null references public.events (id) on delete cascade,
  position      int not null check (position between 0 and 7),
  name          text not null check (char_length(name) between 1 and 24),
  seat          text not null check (seat ~ '^\{\{p[1-8]\}\}$'),
  is_host       boolean not null default false,
  is_detective  boolean not null default false,
  rev           int not null default 0,
  token_hash    text not null,
  answer        text not null default 'pending' check (answer in ('pending', 'going', 'no')),
  updated_at    timestamptz not null default now()
);
create unique index event_guests_position on public.event_guests (event_id, position);
create unique index event_guests_name on public.event_guests (event_id, lower(name));
create unique index event_guests_seat on public.event_guests (event_id, seat);
create index event_guests_token on public.event_guests (event_id, token_hash);

alter table public.event_guests enable row level security;

-- Swaps the whole list while the party is planned, unstarted and unchanged.
create function public.replace_guest_list(eid uuid, expected_version int, list jsonb)
returns boolean language plpgsql set search_path=public,pg_temp as $$
declare
  e events;
begin
  select * into e from events where id=eid for update;
  if not found or e.status<>'planned' or e.game_code is not null or e.version<>expected_version then return false; end if;
  delete from event_guests where event_id=eid;
  insert into event_guests(id, event_id, position, name, seat, is_host, is_detective, rev, token_hash, answer, updated_at)
    select r.id, eid, r.position, r.name, r.seat, r.is_host, r.is_detective, r.rev, r.token_hash, r.answer, r.updated_at
    from jsonb_populate_recordset(null::event_guests, list) r;
  update events set version=version+1 where id=eid;
  return true;
exception when unique_violation then
  return false;
end $$;

-- Gives one card to someone else. The old link stops working.
create function public.swap_event_guest(eid uuid, gid uuid, expected_rev int, new_name text, digest text, at_time timestamptz)
returns text language plpgsql set search_path=public,pg_temp as $$
declare
  e events;
begin
  select * into e from events where id=eid for update;
  if not found or e.status<>'planned' or e.game_code is not null then return 'closed'; end if;
  update event_guests set name=new_name, token_hash=digest, rev=rev+1, answer='pending', updated_at=at_time
    where id=gid and event_id=eid and rev=expected_rev and not is_host;
  if not found then return 'stale'; end if;
  return 'ok';
exception when unique_violation then
  return 'duplicate';
end $$;

-- A guest's "I'm in" or "Can't make it", only before the game starts.
create function public.answer_event_guest(eid uuid, digest text, reply text, at_time timestamptz)
returns boolean language plpgsql set search_path=public,pg_temp as $$
declare
  e events;
begin
  select * into e from events where id=eid for share;
  if not found or e.status<>'planned' or e.game_code is not null then return false; end if;
  update event_guests set answer=reply, updated_at=at_time where event_id=eid and token_hash=digest and not is_host;
  return found;
end $$;

revoke execute on function public.replace_guest_list(uuid,int,jsonb), public.swap_event_guest(uuid,uuid,int,text,text,timestamptz),
  public.answer_event_guest(uuid,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.replace_guest_list(uuid,int,jsonb), public.swap_event_guest(uuid,uuid,int,text,text,timestamptz),
  public.answer_event_guest(uuid,text,text,timestamptz) to service_role;
grant select, insert, update, delete on public.event_guests to service_role;
