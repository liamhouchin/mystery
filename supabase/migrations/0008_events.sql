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
