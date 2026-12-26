-- Run after migration 202612261510_layout_geometry.sql in an isolated database.
-- All account, invitation, story and layout changes roll back.
begin;
insert into auth.users(id) values
 ('00000000-1111-4111-8111-111111111111'),
 ('00000000-2222-4222-8222-222222222222'),
 ('00000000-3333-4333-8333-333333333333');
set local role authenticated;
do $$
declare
  host text := '{"sub":"00000000-1111-4111-8111-111111111111","is_anonymous":false}';
  guest text := '{"sub":"00000000-2222-4222-8222-222222222222","is_anonymous":false}';
  other text := '{"sub":"00000000-3333-4333-8333-333333333333","is_anonymous":false}';
  room uuid;
  ticket text := gen_random_uuid()::text;
  base jsonb := '[
    {"id":"a1111111-1111-4111-8111-111111111111","asset":"floor","x":0,"z":0,"rotation":0,"size":[8,0.1,6]},
    {"id":"b1111111-1111-4111-8111-111111111111","asset":"back","x":0,"z":-3,"rotation":0,"size":[8,2,0.16]},
    {"id":"c1111111-1111-4111-8111-111111111111","asset":"door","wallId":"b1111111-1111-4111-8111-111111111111","x":0,"z":-3,"rotation":0,"size":[1.25,1.8,0.16],"offset":4},
    {"id":"d1111111-1111-4111-8111-111111111111","asset":"charpai","x":1.5,"z":1,"rotation":0,"size":[2,0.56,0.94]},
    {"id":"e1111111-1111-4111-8111-111111111111","asset":"charpai","x":-1.5,"z":1,"rotation":0,"size":[2,0.56,0.94]}]';
  bad jsonb;
  preview jsonb;
  moved jsonb := jsonb_set(base,'{4,x}','-1.25');
  bed text := base->4->>'id';
  event_count int;
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('Two beds')).id;
  perform public.kissa_create_invite(room,ticket);
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_redeem_invite(ticket);
  perform set_config('test.room',room::text,true);
  begin
    perform public.kissa_create_invite(room,gen_random_uuid()::text);
    raise exception 'guest minted an invite';
  exception when insufficient_privilege then null; end;

  select count(*) into event_count from public.room_events where room_id=room;
  foreach bad in array array[
    jsonb_set(base,'{4,x}','12'),
    jsonb_set(base,'{4,x}','1'),
    jsonb_set(jsonb_set(base,'{4,x}','0'),'{4,z}','-2.4'),
    jsonb_set(base,'{2,offset}','0.1'),
    jsonb_set(base,'{2,offset}','7.9'),
    jsonb_set(base,'{2,size,1}','2.1'),
    jsonb_set(jsonb_set(base,'{4,z}','2.25'),'{4,rotation}','1.5707963267948966')
  ] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',bad));
      raise exception 'invalid geometry became pending';
    exception when invalid_parameter_value then
      if sqlerrm <> 'invalid layout geometry' then raise; end if;
    end;
  end loop;
  if (select count(*) from public.room_events where room_id=room) <> event_count
    then raise exception 'failed share emitted event'; end if;

  preview := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',base))->'pending';
  perform set_config('request.jwt.claims',host,true);
  perform public.kissa_editor(room,'accept',preview);
  perform public.kissa_add_story(room,bed,'The quilt was folded here.','en');
  preview := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',moved))->'pending';
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_editor(room,'accept',preview);
  if not exists (select 1 from public.room_stories s join public.room_scene_objects o
      using (room_id,object_id) where s.room_id=room and s.object_id=bed and o.x=-1.25)
    then raise exception 'story did not follow bed two'; end if;
  if public.kissa_editor(room,'undo','{"baseRevision":2}')->'objects' is distinct from base
    then raise exception 'guest undo failed'; end if;
  perform set_config('request.jwt.claims',host,true);
  if public.kissa_editor(room,'read','{}')->>'revision' is distinct from '3'
    then raise exception 'host missed guest undo'; end if;
  perform set_config('request.jwt.claims',other,true);
  if exists(select from public.room_events where room_id=room)
    or exists(select from public.rooms where id=room)
    or exists(select from public.room_stories where room_id=room)
    then raise exception 'unrelated account could see room data'; end if;
end $$;

reset role;
update public.room_members set active=false, revoked_at=now()
  where room_id=current_setting('test.room')::uuid and role='guest';
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-2222-4222-8222-222222222222","is_anonymous":false}';
do $$
declare
  room uuid := current_setting('test.room')::uuid;
  action text;
begin
  foreach action in array array['read','share','accept','discard','undo'] loop
    begin
      perform public.kissa_editor(room,action,'{}');
      raise exception 'revoked guest retained %', action;
    exception when insufficient_privilege then null; end;
  end loop;
  if exists(select from public.room_events where room_id=room)
    then raise exception 'revoked guest retained events'; end if;
end $$;
rollback;
