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
