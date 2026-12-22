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
