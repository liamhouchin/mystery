-- Run before deploying the store adapter. Serialize only bookings by the same creator.
create function public.reserve_event(candidate jsonb, creator_limit integer)
returns boolean language plpgsql set search_path = public, pg_temp as $$
declare
  creator text := candidate->>'creator_key';
begin
  perform pg_advisory_xact_lock(240622, hashtext(creator));
  if creator_limit is null or (select count(*) from public.events
    where creator_key = creator and created_at >= now() - interval '24 hours') >= creator_limit
  then return false;
  end if;
  insert into public.events (id, code, host_token_hash, host_name, title, starts_at,
    time_zone, venue, notes, setup, creator_key, host_profile_id)
  values ((candidate->>'id')::uuid, candidate->>'code', candidate->>'host_token_hash',
    candidate->>'host_name', candidate->>'title', (candidate->>'starts_at')::timestamptz,
    candidate->>'time_zone', candidate->>'venue', candidate->>'notes', candidate->'setup',
    creator, (candidate->>'host_profile_id')::uuid);
  return true;
end;
$$;
revoke execute on function public.reserve_event(jsonb, integer) from public, anon, authenticated;
grant execute on function public.reserve_event(jsonb, integer) to service_role;
