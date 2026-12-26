-- Development only. All users, rooms, proposals and events roll back together.
begin;
insert into auth.users(id) values
 ('00000000-1111-4111-8111-111111111111'),
 ('00000000-2222-4222-8222-222222222222'),
 ('00000000-3333-4333-8333-333333333333');
set local role authenticated;
do $$
declare
  room uuid;
  saved jsonb;
  proposal jsonb;
  floor jsonb := '[{"id":"a1111111-1111-4111-8111-111111111111","asset":"floor","x":0,"z":0,"rotation":0,"size":[8,0.1,6]}]';
  wall jsonb := floor || '[{"id":"b1111111-1111-4111-8111-111111111111","asset":"back","x":0,"z":-3,"rotation":0,"size":[8,2,0.16]}]'::jsonb;
  doorway jsonb := wall || '[{"id":"c1111111-1111-4111-8111-111111111111","asset":"door","wallId":"b1111111-1111-4111-8111-111111111111","kitchen":true,"x":0,"z":-3,"rotation":0,"size":[1.25,1.8,0.16],"offset":4}]'::jsonb;
  host text := '{"sub":"00000000-1111-4111-8111-111111111111","is_anonymous":false}';
  guest text := '{"sub":"00000000-2222-4222-8222-222222222222","is_anonymous":false}';
  other_guest text := '{"sub":"00000000-3333-4333-8333-333333333333","is_anonymous":false}';
  digest text := gen_random_uuid()::text;
  fixture jsonb := '{"id":"d1111111-1111-4111-8111-111111111111","asset":"charpai","x":0,"z":0,"rotation":0,"size":[2,1,1]}';
  submission uuid := gen_random_uuid();
  item text := fixture->>'id';
  audio text;
  story uuid;
  q jsonb;
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('Practice kitchen')).id;
  perform public.kissa_create_invite(room,digest);
  perform kissa_redeem_invite(digest);
  if not exists(select from room_members where room_id=room and user_id=auth.uid() and role='host')
    then raise exception 'host changed role'; end if;
  perform set_config('request.jwt.claims',guest,true);
  perform kissa_redeem_invite(digest);
  begin
    perform kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',
      floor || jsonb_set(fixture,'{x}','4')));
    raise exception 'invalid footprint accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',
      jsonb_set(doorway,'{2,offset}','0.1')));
    raise exception 'invalid opening accepted';
  exception when invalid_parameter_value then null; end;
  -- These footprints would clear each other at zero rotation.
  begin
    perform kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',
      floor || fixture || (fixture || jsonb_build_object(
        'id',gen_random_uuid(),'rotation',pi()/2,'z',1.25))));
    raise exception 'rotated collision accepted';
  exception when invalid_parameter_value then null; end;
  proposal:=kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',floor || fixture))->'pending';
  perform kissa_editor(room,'accept',proposal);
  -- Joining after an edit must neither consume another guest's invitation
  -- nor change the existing guest's role.
  perform set_config('request.jwt.claims',host,true);
  digest:=gen_random_uuid()::text;
  perform kissa_create_invite(room,digest);
  perform set_config('request.jwt.claims',guest,true);
  perform kissa_redeem_invite(digest);
  if not exists(select from room_members where room_id=room and user_id=auth.uid() and role='guest')
    then raise exception 'guest changed role'; end if;
  perform set_config('request.jwt.claims',other_guest,true);
  perform kissa_redeem_invite(digest);
  perform set_config('request.jwt.claims',guest,true);
  q:=kissa_submit_memory(room,'question',item,'Who?', 'hi',submission);
  if q is distinct from kissa_submit_memory(room,'question',item,'Who?', 'hi',submission)
    then raise exception 'duplicate question'; end if;
  begin
    perform kissa_submit_memory(room,'question',item,'Other?', 'hi',submission);
    raise exception 'submission reused with different content';
  exception when invalid_parameter_value then null; end;
  submission:=gen_random_uuid();
  perform kissa_submit_memory(room,'answer',upper(q->>'id'),'Mira','mr',submission);
  perform kissa_submit_memory(room,'answer',q->>'id','Mira','mr',submission);
  perform kissa_submit_memory(room,'answer',q->>'id','Asha','hi',gen_random_uuid());
  if (select count(*) from room_answers where question_id=(q->>'id')::uuid)<>2 then raise exception 'lost or duplicate replies'; end if;

  audio:='rooms/'||room||'/fictional.m4a';
  perform kissa_set_audio_consent(room,true);
  perform kissa_register_audio(room,item,audio,'audio/mp4',100);
  story:=(kissa_submit_memory(room,'story',item,'Fictional','en',gen_random_uuid(),audio)->>'id')::uuid;
  perform set_config('request.jwt.claims',host,true);
  if kissa_mark_audio_deleted(audio) then raise exception 'host removed attached audio'; end if;
  begin
    perform kissa_add_story(room,item,'Other author','en',audio);
    raise exception 'other contributor attached audio';
  exception when invalid_parameter_value then null; end;
  if not kissa_recording_available(room,audio,story) or kissa_recording_available(room,audio,gen_random_uuid())
    then raise exception 'recording mismatch'; end if;
  perform set_config('request.jwt.claims',guest,true);
  perform kissa_set_audio_consent(room,false);
  perform kissa_set_audio_consent(room,true);
  perform set_config('request.jwt.claims',host,true);
  if kissa_recording_available(room,audio,story) then raise exception 'withdrawn recording available'; end if;

  -- Simulate a legacy row from before geometry checks. A bad preview must
  -- be discardable even if the saved bed is also outside the floor.
  proposal:=jsonb_build_object('id',gen_random_uuid(),'baseRevision',1,
    'objects',floor || jsonb_set(fixture,'{x}','11'));
  reset role;
  alter table public.room_layouts disable trigger kissa_editor_geometry;
  update public.room_layouts set objects=floor || jsonb_set(fixture,'{x}','12'),pending=proposal
    where room_id=room;
  alter table public.room_layouts enable trigger kissa_editor_geometry;
  set local role authenticated;
  begin
    perform kissa_editor(room,'accept',proposal);
    raise exception 'accepted invalid legacy preview';
  exception when invalid_parameter_value then null; end;
  perform kissa_editor(room,'discard',proposal);
  proposal:=kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',floor || fixture))->'pending';
  saved:=kissa_editor(room,'accept',proposal);
  if saved->'objects' is distinct from (floor || fixture) then raise exception 'repair failed'; end if;
  begin
    perform kissa_editor(room,'undo','{"baseRevision":2}'::jsonb);
    raise exception 'restored invalid history';
  exception when invalid_parameter_value then null; end;

  -- Backdate fictional uploads and revoke one membership as the test owner.
  perform set_config('request.jwt.claims',guest,true);
  audio:='rooms/'||room||'/orphan.m4a';
  perform kissa_register_audio(room,item,audio,'audio/mp4',100);
  perform set_config('request.jwt.claims',host,true);
  if kissa_can_clean_audio(audio) then raise exception 'fresh upload eligible'; end if;
  digest:=gen_random_uuid()::text;
  perform kissa_create_invite(room,digest);
  reset role;
  update room_audio_objects set created_at=now()-interval '25 hours' where storage_path=audio;
  update room_members set active=false,revoked_at=now()
    where room_id=room and user_id=(other_guest::jsonb->>'sub')::uuid;
  set local role authenticated;
  if kissa_can_clean_audio(audio) then raise exception 'unclaimed file removable'; end if;
  perform kissa_abandoned_audio(room);
  if not kissa_can_clean_audio(audio) then raise exception 'guest upload omitted'; end if;
  perform set_config('request.jwt.claims',guest,true);
  if kissa_can_clean_audio(audio) then raise exception 'non-host maintenance'; end if;
  begin
    perform kissa_add_story(room,item,'Late story','en',audio);
    raise exception 'reserved audio attached';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claims',host,true);
  if not kissa_mark_audio_deleted(audio) then raise exception 'failed cleanup'; end if;
  perform set_config('request.jwt.claims',other_guest,true);
  begin
    perform kissa_redeem_invite(digest);
    raise exception 'revoked member restored';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
