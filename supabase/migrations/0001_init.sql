-- Dreadful: games, guests and sealed accusations.
-- Paste into the Supabase SQL Editor and run once.
--
-- Phones never talk to the database. Only the server does, with the secret
-- key, which bypasses row level security. RLS is on with no policies, so the
-- public (publishable) key can read and write nothing.

create table if not exists games (
  id                 uuid primary key,
  code               text not null unique,
  stage              text not null check (stage in ('lobby', 'generating', 'briefs', 'room', 'voting', 'reveal')),
  room_index         int  not null default 0,
  config             jsonb not null,
  mystery            jsonb,
  gen                jsonb not null,
  host_guest_id      uuid,
  detective_guest_id uuid,
  murderer_guest_id  uuid,
  room_started_at    timestamptz,
  version            int  not null default 0,
  creator_key        text not null,
  created_at         timestamptz not null default now()
);
create index if not exists games_created_at on games (created_at);
create index if not exists games_creator on games (creator_key, created_at);

create table if not exists guests (
  id                  uuid primary key,
  game_id             uuid not null references games (id) on delete cascade,
  name                text not null,
  token_hash          text not null,
  joined_at           timestamptz not null default now(),
  rejoin_token_hash   text,
  rejoin_requested_at timestamptz
);
create unique index if not exists guests_name_per_game on guests (game_id, lower(name));
create index if not exists guests_game on guests (game_id);

create table if not exists votes (
  game_id          uuid not null references games (id) on delete cascade,
  guest_id         uuid not null references guests (id) on delete cascade,
  suspect_guest_id uuid not null references guests (id) on delete cascade,
  created_at       timestamptz not null default now(),
  primary key (game_id, guest_id)
);

alter table games  enable row level security;
alter table guests enable row level security;
alter table votes  enable row level security;
