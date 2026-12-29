-- Exercise the full RPC including pending decisions. Roll back all fixtures.
begin;
insert into auth.users(id) values ('0ea5d550-18d1-4300-a8bf-25b1c732f788');
set local role authenticated;
do $$
declare
  room uuid;
  original jsonb := '[
    {"asset":"floor","id":"cd575420-5bd0-4059-8246-b06533fe0278","size":[8,0.15,6],"x":0,"z":0,"rotation":0,
     "home":{"setting":"village","finish":"blue","left":"kitchen","right":"none","back":"none"}},
    {"asset":"marker","id":"8f584f45-cb4a-4155-8a32-44a385c311cc","size":[0.6,1,0.6],"x":-3,"z":0,"rotation":0,"label":"Puja room"},
    {"asset":"marker","id":"d244043f-9cf4-415c-908e-eac9aa1bd255","size":[0.6,1,0.6],"x":-2,"z":0,"rotation":0,"label":"Ground · Puja room · Diya"},
    {"asset":"marker","id":"a28f7abe-7951-41f3-861a-962425abbfa0","size":[0.6,1,0.6],"x":-1,"z":0,"rotation":0,"label":"Water well"},
    {"asset":"marker","id":"8990cb02-8fb9-4640-9147-c2da729245d0","size":[0.6,1,0.6],"x":0,"z":0,"rotation":0,"label":"Ground · Kitchen · Kite"}
  ]';
  proposal jsonb;
  result jsonb;
  changed jsonb := original - 2 - 1;
  bad jsonb;
begin
  perform set_config('request.jwt.claims','{"sub":"0ea5d550-18d1-4300-a8bf-25b1c732f788","is_anonymous":false}',true);
  room := (public.kissa_create_room('Fictional room removal')).id;
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',original));
  result := public.kissa_editor(room,'accept',jsonb_build_object('id',proposal#>>'{pending,id}'));
  if result->>'removalVersion' is distinct from '1' then raise exception 'missing capability'; end if;
  foreach bad in array array[original-3, original-2, original-1, changed-1, changed-2,
    jsonb_set(original,'{1,label}','"Study"'), original-0] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',bad));
      raise exception 'unrelated marker, rename, standalone keepsake or floor removed';
    exception when invalid_parameter_value then null; end;
  end loop;
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',changed));
  if proposal->'objects' is distinct from original then raise exception 'preview wrote layout'; end if;
  result := public.kissa_editor(room,'accept',jsonb_build_object('id',proposal#>>'{pending,id}'));
  if result->'objects' is distinct from changed then raise exception 'removal failed'; end if;
  result := public.kissa_editor(room,'undo','{"baseRevision":2}');
  if result->'objects' is distinct from original then raise exception 'undo failed'; end if;
  -- A built-in room can be removed and restored with its original item IDs.
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',3,
    'objects',jsonb_set(original-4,'{0,home,left}','"none"')));
  result := public.kissa_editor(room,'accept',jsonb_build_object('id',proposal#>>'{pending,id}'));
  if exists(select from public.room_scene_objects where room_id=room and asset='stove')
    then raise exception 'stale kitchen furniture'; end if;
  result := public.kissa_editor(room,'undo','{"baseRevision":4}');
  if result->'objects' is distinct from original then raise exception 'kitchen undo failed'; end if;
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',5,'objects',changed));
  perform public.kissa_submit_memory(room,'question',original#>>'{2,id}','Which festival?','en',gen_random_uuid(),null);
  begin
    perform public.kissa_editor(room,'accept',jsonb_build_object('id',proposal#>>'{pending,id}'));
    raise exception 'late question lost';
  exception when invalid_parameter_value then if sqlerrm<>'room_has_memories' then raise; end if; end;
  result := public.kissa_editor(room,'discard',jsonb_build_object('id',proposal#>>'{pending,id}'));
  if result->'objects' is distinct from original or result->>'revision'<>'5' then raise exception 'discard lost layout'; end if;
  perform public.kissa_submit_memory(room,'story','cd5754205bd040598246b06533fe0278-left-kitchen-stove','Tea at four','en',gen_random_uuid(),null);
  foreach bad in array array[changed, jsonb_set(original-4,'{0,home,left}','"none"')] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',5,'objects',bad));
      raise exception 'protected layout shared';
    exception when invalid_parameter_value then if sqlerrm<>'room_has_memories' then raise; end if; end;
  end loop;
end $$;
rollback;
