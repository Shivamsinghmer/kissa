-- Fictional members and a home spanning more than 18 entries. Never persist.
begin;
insert into auth.users(id) values ('838f9016-f7fc-4fd6-9b03-1c5e26f885a1'),
  ('40768ae8-1cfd-4c64-a0df-5f383805bced');
set local role authenticated;
do $$
declare
  host text := '{"sub":"838f9016-f7fc-4fd6-9b03-1c5e26f885a1","is_anonymous":false}';
  guest text := '{"sub":"40768ae8-1cfd-4c64-a0df-5f383805bced","is_anonymous":false}';
  room uuid;
  digest text := gen_random_uuid()::text;
  items jsonb;
  invalid jsonb;
  draft jsonb;
  saved jsonb;
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('Fictional courtyard')).id;
  perform public.kissa_create_invite(room,digest);
  select jsonb_build_array(jsonb_build_object('asset','floor','id',gen_random_uuid(),
    'x',0,'z',0,'rotation',0,'size','[8,0.15,6]'::jsonb)) ||
    jsonb_agg(jsonb_strip_nulls(jsonb_build_object('asset','marker','id',gen_random_uuid(),
      'label','Shelf '||n,'x',n%7-3,'z',n/7%5-2,'section',nullif(n/35,0),
      'rotation',0,'size','[0.6,1,0.6]'::jsonb)) order by n)
  into items from generate_series(0,209) n;
  foreach invalid in array array[
    items #- '{36,section}',jsonb_set(items,'{120,section}','-1'),
    jsonb_set(items,'{0,section}','1'),jsonb_set(items,'{3,section}','1.5'),
    jsonb_set(items,'{2,x}','7'),jsonb_set(items,'{2,section}','"2"')
  ] loop
    begin
      perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',invalid));
      raise exception 'invalid section or overlap accepted';
    exception when invalid_parameter_value then null; end;
  end loop;
  draft := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',items));
  perform set_config('request.jwt.claims',guest,true);
  begin
    perform public.kissa_editor(room,'read','{}');
    raise exception 'nonmember read';
  exception when insufficient_privilege then null; end;
  perform public.kissa_redeem_invite(digest);
  saved := public.kissa_editor(room,'accept',jsonb_build_object('id',draft#>>'{pending,id}'));
  if saved->'objects' is distinct from items then raise exception 'missing objects'; end if;
  perform public.kissa_submit_memory(room,'story',items#>>'{210,id}','A book','en',gen_random_uuid(),null);
  perform set_config('request.jwt.claims',host,true);
  draft := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',jsonb_set(items,'{210,x}','3.2')));
  perform public.kissa_editor(room,'accept',jsonb_build_object('id',draft#>>'{pending,id}'));
  saved := public.kissa_editor(room,'undo','{"baseRevision":2}');
  if saved->'objects' is distinct from items or not exists (
    select 1 from public.room_stories where room_id=room and object_id=items#>>'{210,id}'
  ) then raise exception 'undo lost last memory'; end if;
end $$;
rollback;
