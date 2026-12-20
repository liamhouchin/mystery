-- One status row per run of writing the mystery.
-- Paste into the Supabase SQL Editor and run once, after 0001_init.sql.
--
-- The game row (games.gen) still drives what phones see. This row is the
-- durable, queryable record: is a run going, did it pass or fail, how many
-- attempts and tokens it took. It holds no story text. Payments read it to
-- refund a failed run.

create table if not exists generations (
  game_id     uuid not null references games (id) on delete cascade,
  run         int  not null,
  status      text not null check (status in ('running', 'passed', 'failed')),
  attempts    int  not null default 0,
  last_error  text,
  usage       jsonb not null,
  started_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  finished_at timestamptz,
  primary key (game_id, run)
);
create index if not exists generations_status on generations (status, updated_at);

alter table generations enable row level security;
