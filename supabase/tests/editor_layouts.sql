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
  digest text := gen_random_uuid()::text;
begin
  perform set_config('request.jwt.claims',host,true);
  room := (public.kissa_create_room('Practice kitchen')).id;
  perform public.kissa_create_invite(room,digest);
  perform set_config('request.jwt.claims',guest,true);
  perform public.kissa_redeem_invite(digest);
  begin
    perform public.kissa_redeem_invite(digest);
    raise exception 'replay succeeded';
  exception when raise_exception then if sqlerrm <> 'invite_used' then raise; end if; end;
  perform set_config('request.jwt.claims','{"sub":"00000000-3333-4333-8333-333333333333"}',true);
  begin
    perform public.kissa_editor(room,'read','{}');
    raise exception 'unrelated read succeeded';
  exception when insufficient_privilege then null; end;
  begin
    perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',wall));
    raise exception 'unrelated write succeeded';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',host,true);
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',floor))->'pending';
  perform set_config('request.jwt.claims',guest,true);
  begin
    perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',wall));
    raise exception 'competing proposal succeeded';
  exception when raise_exception then if sqlerrm <> 'stale_revision' then raise; end if; end;
  saved := public.kissa_editor(room,'discard',proposal);
  if saved->>'revision'<>'0' or saved->'objects'<>'[]'::jsonb then raise exception 'discard mutated scene'; end if;
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',0,'objects',wall))->'pending';
  perform set_config('request.jwt.claims',host,true);
  if public.kissa_editor(room,'read','{}')->'pending' is distinct from proposal then raise exception 'missing proposal'; end if;
  perform public.kissa_editor(room,'accept',proposal);
  begin
    perform public.kissa_editor(room,'accept',proposal);
    raise exception 'second acceptance succeeded';
  exception when raise_exception then if sqlerrm <> 'stale_revision' then raise; end if; end;
  perform set_config('request.jwt.claims',guest,true);
  saved := public.kissa_editor(room,'read','{}');
  if saved->>'revision'<>'1' or saved->'objects' is distinct from wall then raise exception 'wall lost'; end if;
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',1,'objects',doorway))->'pending';
  perform public.kissa_editor(room,'accept',proposal);
  if (select count(*) from public.room_scene_objects where room_id=room)<>3 then raise exception 'missing opening'; end if;
  begin
    perform public.kissa_editor(room,'undo','{"baseRevision":1}');
    raise exception 'stale undo succeeded';
  exception when raise_exception then if sqlerrm <> 'stale_revision' then raise; end if; end;
  saved := public.kissa_editor(room,'undo','{"baseRevision":2}');
  if saved->'objects' is distinct from wall or (select count(*) from public.room_scene_objects where room_id=room)<>2
    then raise exception 'undo left an opening'; end if;
  perform set_config('request.jwt.claims',host,true);
  saved := public.kissa_editor(room,'undo','{"baseRevision":3}');
  if saved->>'revision'<>'4' or saved->'objects'<>'[]'::jsonb or saved->>'canUndo'<>'false'
    then raise exception 'undo did not restore empty room'; end if;
  -- A member can call kissa_editor directly, so the boundary itself must reject
  -- a shape-valid layout that does not fit: outside the floor, overlapping, or
  -- blocking a doorway. Nothing may be left pending. Passes with the geometry
  -- check inside kissa_editor or with Shivam's trigger on room_layouts.
  begin
    perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',4,'objects',
      floor || '[{"id":"d1111111-1111-4111-8111-111111111111","asset":"chair","x":12,"z":0,"rotation":0,"size":[1,1,1]}]'::jsonb));
    raise exception 'chair outside the floor succeeded';
  exception when sqlstate '22023' then if sqlerrm not in ('invalid layout','invalid layout geometry') then raise; end if; end;
  begin
    perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',4,'objects',
      floor || '[{"id":"d1111111-1111-4111-8111-111111111111","asset":"chair","x":0,"z":0,"rotation":0,"size":[1,1,1]},
        {"id":"e1111111-1111-4111-8111-111111111111","asset":"trunk","x":0.25,"z":0,"rotation":0,"size":[1,1,1]}]'::jsonb));
    raise exception 'overlapping pieces succeeded';
  exception when sqlstate '22023' then if sqlerrm not in ('invalid layout','invalid layout geometry') then raise; end if; end;
  begin
    perform public.kissa_editor(room,'share',jsonb_build_object('baseRevision',4,'objects',
      doorway || '[{"id":"d1111111-1111-4111-8111-111111111111","asset":"chair","x":0,"z":-2.3,"rotation":0,"size":[1,1,1]}]'::jsonb));
    raise exception 'chair in the doorway succeeded';
  exception when sqlstate '22023' then if sqlerrm not in ('invalid layout','invalid layout geometry') then raise; end if; end;
  if public.kissa_editor(room,'read','{}')->'pending' is distinct from 'null'::jsonb
    then raise exception 'refused proposal left pending state'; end if;
  proposal := public.kissa_editor(room,'share',jsonb_build_object('baseRevision',4,'objects',
    doorway || '[{"id":"d1111111-1111-4111-8111-111111111111","asset":"chair","x":2,"z":1,"rotation":0,"size":[1,1,1]}]'::jsonb))->'pending';
  saved := public.kissa_editor(room,'discard',proposal);
  if saved->>'revision'<>'4' then raise exception 'a layout that fits was refused'; end if;
end $$;
rollback;
