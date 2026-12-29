-- Rollback-only identities. Never insert into or delete from managed Storage.
begin;
do $$
declare
  owner_uid uuid := gen_random_uuid();
  guest_uid uuid := gen_random_uuid();
  host text := jsonb_build_object('sub',owner_uid,'is_anonymous',false)::text;
  guest text := jsonb_build_object('sub',guest_uid,'is_anonymous',false)::text;
  place uuid;
  target text;
  token text := gen_random_uuid()::text;
begin
  insert into auth.users(id) values(owner_uid),(guest_uid);
  perform set_config('request.jwt.claims',host,true);
  set local role authenticated;
  place := (public.kissa_create_room('Fictional audio check')).id;
  perform public.kissa_create_invite(place,token);
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_redeem_invite(token);
  begin
    perform public.kissa_prepare_place_audio(place,0,true);
    raise exception 'guest allowed';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',host,true);
  begin
    perform public.kissa_prepare_place_audio(place,0,false);
    raise exception 'unconfirmed request allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.kissa_prepare_place_audio(place,1,true);
    raise exception 'stale request allowed';
  exception when insufficient_privilege then null; end;
  if public.kissa_prepare_place_audio(place,0,true) <> '{}'::text[] then raise exception 'wrong files'; end if;
  reset role;
  target:='rooms/'||place::text||'/fictional.m4a';
  insert into public.place_audio_removals values (place,owner_uid,0,target,now()+interval '1 minute');
  set local role authenticated;
  perform set_config('storage.operation','storage.object.get_authenticated',true);
  if public.kissa_place_file_removable(target) then raise exception 'playback expanded'; end if;
  perform set_config('storage.operation','storage.object.delete_many',true);
  if not public.kissa_place_file_removable(target) or public.kissa_place_file_removable(target||'0')
    then raise exception 'reservation scope'; end if;
  perform set_config('request.jwt.claims',guest,true);
  if public.kissa_place_file_removable(target) then raise exception 'guest removal'; end if;
  reset role;
  perform set_config('request.jwt.claims',host,true);
  update public.place_audio_removals set expires_at=now()-interval '1 minute' where room_id=place;
  if public.kissa_place_file_removable(target) then raise exception 'expired reservation'; end if;
  if public.kissa_delete_place(place,0)<>'deleted' then raise exception 'place not deleted'; end if;
  if exists(select from public.place_audio_removals where room_id=place)
    then raise exception 'reservation survived cascade'; end if;
end $$;
rollback;
