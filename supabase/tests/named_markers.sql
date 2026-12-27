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
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('Test sewing room')).id;
  perform public.kissa_create_invite(room,digest);
  foreach invalid in array array[
    items #- '{1,label}', jsonb_set(items,'{1,label}','"   "'),
    jsonb_set(items,'{1,label}',to_jsonb(repeat('x',49))),
    jsonb_set(items,'{0,label}','"bad"'), jsonb_set(items,'{1,size}','[1,1,1]')
  ] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',invalid));
      raise exception 'malformed marker accepted';
    exception when invalid_parameter_value then null; end;
  end loop;
  saved := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',items));
  if saved->'objects' <> '[]'::jsonb or saved->>'markerVersion' is distinct from '1'
    then raise exception 'preview affected confirmed room'; end if;
  perform set_config('request.jwt.claims',guest,true);
  begin
    perform public.kissa_editor(room,'read','{}');
    raise exception 'outsider read marker';
  exception when insufficient_privilege then null; end;
  perform public.kissa_redeem_invite(digest);
  saved := public.kissa_editor(room,'accept',jsonb_build_object('id',saved#>>'{pending,id}'));
  if saved->'objects' is distinct from items or
    (select scene from public.rooms where id=room) is distinct from '["floor"]'::jsonb
    then raise exception 'marker round trip or legacy projection failed'; end if;
  perform public.kissa_submit_memory(room,'story',items#>>'{1,id}','Sewing time','en',gen_random_uuid(),null);
  begin
    perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',jsonb_set(items,'{1,label}','"changed"')));
    raise exception 'marker identity changed';
  exception when invalid_parameter_value then null; end;
  saved := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',jsonb_set(items,'{1,x}','0.25')));
  perform set_config('request.jwt.claims',host,true);
  perform public.kissa_editor(room,'accept',jsonb_build_object('id',saved#>>'{pending,id}'));
  saved := public.kissa_editor(room,'undo','{"baseRevision":2}');
  if saved->'objects' is distinct from items or not exists(
    select 1 from public.room_stories where room_id=room and object_id=items#>>'{1,id}'
  ) then raise exception 'marker story lost on undo'; end if;
end $$;
rollback;
