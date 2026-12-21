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
