-- Rollback-only checks. Storage writes are exercised on an isolated server.
begin;
do $$
declare
  actor uuid := gen_random_uuid();
  place uuid;
  path text;
  layout jsonb := '[
    {"asset":"floor","id":"cd575420-5bd0-4059-8246-b06533fe0278","size":[8,0.15,6],"x":0,"z":0,"rotation":0,
     "home":{"setting":"village","finish":"blue","left":"kitchen","right":"none","back":"none"}},
    {"asset":"marker","id":"8f584f45-cb4a-4155-8a32-44a385c311cc","size":[0.6,1,0.6],"x":-3,"z":0,"rotation":0,"label":"Kitchen"},
    {"asset":"marker","id":"8990cb02-8fb9-4640-9147-c2da729245d0","size":[0.6,1,0.6],"x":0,"z":0,"rotation":0,"label":"Ground · Kitchen · Kite"}
  ]';
  response jsonb;
begin
  insert into auth.users(id) values(actor);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'is_anonymous',false)::text,true);
  set local role authenticated;
  place := (public.kissa_create_room('Fictional duplicate kitchen')).id;
  path := 'rooms/'||place::text||'/test.m4a';
  if public.kissa_lock_audio_upload(path) then raise exception 'consent missing'; end if;
  perform public.kissa_set_audio_consent(place,true);
  if not public.kissa_lock_audio_upload(path) then raise exception 'upload rejected'; end if;
  response := public.kissa_editor(place,'share',jsonb_build_object('baseRevision',0,'objects',layout));
  perform public.kissa_editor(place,'accept',jsonb_build_object('id',response#>>'{pending,id}'));
  begin
    perform public.kissa_editor(place,'share',jsonb_build_object('baseRevision',1,'objects',layout-2-1));
    raise exception 'duplicate stole original kite';
  exception when invalid_parameter_value then null; end;
  response := public.kissa_editor(place,'share',jsonb_build_object('baseRevision',1,'objects',layout-1));
  response := public.kissa_editor(place,'accept',jsonb_build_object('id',response#>>'{pending,id}'));
  if response->'objects' is distinct from layout-1 then raise exception 'lost kitchen kite'; end if;
  if public.kissa_delete_place(place,2)<>'deleted' then raise exception 'deletion failed'; end if;
  if public.kissa_lock_audio_upload(path) then raise exception 'upload after deletion'; end if;
end $$;
rollback;
