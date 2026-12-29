begin;
do $$
declare
  owner_uid uuid := gen_random_uuid();
  guest_uid uuid := gen_random_uuid();
  host text := jsonb_build_object('sub',owner_uid,'is_anonymous',false)::text;
  guest text := jsonb_build_object('sub',guest_uid,'is_anonymous',false)::text;
  place uuid;
  keep uuid;
  token text := gen_random_uuid()::text;
begin
  if has_function_privilege('anon','public.kissa_delete_place(uuid,bigint)','execute') then
    raise exception 'anonymous role has access';
  end if;
  insert into auth.users(id) values(owner_uid),(guest_uid);
  perform set_config('request.jwt.claims',host,true);
  set local role authenticated;
  place := (public.kissa_create_room('Fictional deletion check')).id;
  keep := (public.kissa_create_room('Fictional control')).id;
  perform public.kissa_create_invite(place,token);
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_redeem_invite(token);
  if public.kissa_delete_place(place,0) <> 'denied' then raise exception 'guest accepted'; end if;
  perform set_config('request.jwt.claims',host,true);
  if public.kissa_delete_place(place,1) <> 'changed' then raise exception 'stale revision accepted'; end if;
  if public.kissa_delete_place(place,0) <> 'deleted' then raise exception 'owner rejected'; end if;
  if public.kissa_delete_place(place,0) <> 'denied' then raise exception 'repeat accepted'; end if;
  reset role;
  if exists(select from public.rooms where id=place)
    or exists(select from public.room_members where room_id=place)
    or exists(select from public.room_invitations where room_id=place)
    or not exists(select from public.rooms where id=keep) then raise exception 'wrong cascade'; end if;
end;
$$;
rollback;
