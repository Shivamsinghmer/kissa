-- Disposable identities and room. Exercises the same authenticated RPC as the app.
begin;
insert into auth.users(id) values
  ('b2ee12eb-c07e-492f-aa12-7618b9eca126'),
  ('b7267cf5-aba9-44cb-ba60-e5cd8bc8b70f');
set local role authenticated;
do $$
declare
  host text := '{"sub":"b2ee12eb-c07e-492f-aa12-7618b9eca126","is_anonymous":false}';
  guest text := '{"sub":"b7267cf5-aba9-44cb-ba60-e5cd8bc8b70f","is_anonymous":false}';
  room uuid;
  digest text := gen_random_uuid()::text;
  items jsonb := '[{"asset":"floor","id":"cd575420-5bd0-4059-8246-b06533fe0278","size":[8,0.15,6],"x":0,"z":0,"rotation":0},
    {"asset":"marker","id":"734b3ba2-5669-42c3-9365-d44efac90e78","size":[0.6,1,0.6],"x":0,"z":0,"rotation":0,"label":"सिलाई मशीन"}]';
  invalid jsonb;
  saved jsonb;
  recording text;
  story uuid;
  question jsonb;
  radio text := 'cd5754205bd040598246b06533fe0278-back-living-5';
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('House test')).id;
  perform public.kissa_create_invite(room,digest);
  items := jsonb_set(items,'{0,home}', '{"setting":"village","finish":"blue","left":"kitchen","right":"bedroom","back":"living","upper":{"left":"living","right":"bedroom","back":"none"}}');
  foreach invalid in array array[
    items #- '{0,home,left}', jsonb_set(items,'{0,home,upper,left}','"office"'),
    jsonb_set(items,'{0,home,title}','"unexpected"'), jsonb_set(items,'{1,home}',items#>'{0,home}')
  ] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',invalid));
      raise exception 'invalid house accepted';
    exception when invalid_parameter_value then null; end;
  end loop;
  saved := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',items));
  if saved->>'homeVersion' is distinct from '1' or exists(select 1 from public.room_scene_objects where room_id=room)
    then raise exception 'unapproved objects exposed'; end if;
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_redeem_invite(digest);
  saved := public.kissa_editor(room,'accept',jsonb_build_object('id',saved#>>'{pending,id}'));
  if saved->'objects' is distinct from items or (select count(*) from public.room_scene_objects where room_id=room) <> 25
    then raise exception 'wrong number of objects'; end if;
  perform public.kissa_submit_memory(room,'story','cd5754205bd040598246b06533fe0278-upper-right-bedroom-nightstand',
      'A lamp','en',gen_random_uuid(),null);
  recording := 'rooms/' || room || '/fictional.m4a';
  perform public.kissa_set_audio_consent(room,true);
  perform public.kissa_register_audio(room,radio,recording,'audio/mp4',100);
  story := (public.kissa_submit_memory(room,'story',radio,'रेडियो की याद','hi',
            gen_random_uuid(),recording)->>'id')::uuid;
  perform set_config('request.jwt.claims',host,true);
  if not public.kissa_recording_available(room,recording,story)
    then raise exception 'host cannot play the approved radio story'; end if;
  question := public.kissa_submit_memory(room,'question',radio,
      'Which station?','en',gen_random_uuid(),null);
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_submit_memory(room,'answer',question->>'id','विविध भारती','hi',gen_random_uuid());
  perform public.kissa_set_audio_consent(room,false);
  perform set_config('request.jwt.claims',host,true);
  if public.kissa_recording_available(room,recording,story) or not exists(
    select 1 from public.room_stories where room_id=room and id=story and body='रेडियो की याद'
  ) then raise exception 'voice withdrawal should preserve the text'; end if;
  if not exists(select 1 from public.room_answers where question_id=(question->>'id')::uuid)
    then raise exception 'host cannot see the guest reply'; end if;
  if not exists(select 1 from public.room_stories where room_id=room and body='A lamp')
    then raise exception 'missing story'; end if;
  perform public.kissa_editor(room,'undo','{"baseRevision":1}');
  if exists(select 1 from public.room_scene_objects where room_id=room)
    then raise exception 'undo left stale targets'; end if;
end $$;
rollback;
