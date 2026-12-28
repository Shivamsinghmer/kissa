-- Roll back both identities, the floor plan and the story.
begin;
insert into auth.users(id) values ('690d494d-f753-4450-a3f2-962f1c07015c'),
 ('bf69a5aa-d906-4d09-a60f-2be51c2d5f57');
set local role authenticated;
do $$
declare
  host text := '{"sub":"690d494d-f753-4450-a3f2-962f1c07015c","is_anonymous":false}';
  guest text := '{"sub":"bf69a5aa-d906-4d09-a60f-2be51c2d5f57","is_anonymous":false}';
  room uuid;
  token text := gen_random_uuid()::text;
  fid uuid := gen_random_uuid();
  bed text := replace(fid::text,'-','') || '-left-bedroom-3';
  original jsonb;
  changed jsonb;
  draft jsonb;
  result jsonb;
  invalid jsonb;
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('Fictional move check')).id;
  perform public.kissa_create_invite(room,token);
  original := jsonb_build_array(jsonb_build_object('asset','floor','id',fid,
    'x',0,'z',0,'rotation',0,'size','[8,0.15,6]'::jsonb,
    'home','{"left":"bedroom","back":"none","right":"kitchen","setting":"city","finish":"rose","upper":{"left":"living","right":"none","back":"bedroom"}}'::jsonb));
  draft := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',original));
  perform public.kissa_editor(room,'accept',jsonb_build_object('id',draft#>>'{pending,id}'));
  perform public.kissa_submit_memory(room,'story',bed,'The old quilt','en',gen_random_uuid(),null);
  changed := jsonb_set(original,'{0,arrangement}',
    '{"0g":{"order":"rbl","pieces":{"l-bedroom-side-bed":[0,0.25]}},"0u":{"order":"blr","pieces":{}}}'::jsonb);
  foreach invalid in array array[
    jsonb_set(changed,'{0,arrangement,0g,order}','"rrr"'),
    jsonb_set(changed,'{0,arrangement,0g,pieces,l-bedroom-side-bed}','[0,0.1]'),
    jsonb_set(changed,'{0,arrangement,0g,pieces,l-bedroom-side-bed}','[50,0]'),
    jsonb_set(changed,'{0,arrangement,0g,pieces}','{"nope":[1,1]}'),
    changed #- '{0,home}'
  ] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',invalid));
      raise exception 'invalid arrangement accepted';
    exception when invalid_parameter_value then null; end;
  end loop;
  draft := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',changed));
  perform set_config('request.jwt.claims',guest,true);
  begin
    perform public.kissa_editor(room,'read','{}');
    raise exception 'nonmember read';
  exception when insufficient_privilege then null; end;
  perform public.kissa_redeem_invite(token);
  result := public.kissa_editor(room,'accept',jsonb_build_object('id',draft#>>'{pending,id}'));
  if result->'objects' is distinct from changed or not exists(
    select from public.room_scene_objects o join public.room_stories s using(room_id, object_id)
    where o.room_id=room and o.object_id=bed
  ) then raise exception 'lost memory after moving room'; end if;
  perform set_config('request.jwt.claims',host,true);
  result := public.kissa_editor(room,'undo','{"baseRevision":2}');
  if result->'objects' is distinct from original then raise exception 'undo did not restore plan'; end if;
end $$;
rollback;
