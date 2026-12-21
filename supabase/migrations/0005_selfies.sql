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
