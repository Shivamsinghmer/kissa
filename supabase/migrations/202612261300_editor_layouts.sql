-- Complete, ordered layouts. Existing asset-only rooms stay on their old reader.
-- All writes serialize on the parent room. An invitation never grants access
-- until its redemption has created an active membership.
create table public.room_layouts (
  room_id uuid primary key references public.rooms on delete cascade,
  revision bigint not null,
  objects jsonb not null default '[]',
  pending jsonb,
  history jsonb not null default '[]'
);
alter table public.room_layouts enable row level security;
revoke all on public.room_layouts from public, anon, authenticated;

alter table public.room_events drop constraint room_events_kind_check,
  add constraint room_events_kind_check check
    (kind in ('create','accept','undo','revoke','join','proposal','discard'));

-- Prevent an older RPC from advancing the revision without changing the layout.
create function public.kissa_check_layout_revision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.room_layouts
             where room_id = new.id and revision <> new.revision) then
    raise exception 'stale_revision';
  end if;
  return new;
end $$;
revoke all on function public.kissa_check_layout_revision() from public, anon, authenticated;
create trigger kissa_layout_revision before update of revision on public.rooms
  for each row execute function public.kissa_check_layout_revision();

create function public.kissa_editor(p_room uuid, p_action text, p_input jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
  l public.room_layouts;
  candidate jsonb;
  item jsonb;
  event_kind text;
begin
  if not public.kissa_is_member(p_room) then
    raise exception 'denied' using errcode = '42501';
  end if;
  if p_action = 'read' then
    select * into r from public.rooms where id = p_room for share;
  else
    select * into r from public.rooms where id = p_room for update;
  end if;
  perform 1 from public.room_members
    where room_id = p_room and user_id = auth.uid() and active for share;
  if not found or r.id is null then raise exception 'denied' using errcode = '42501'; end if;
  select * into l from public.room_layouts where room_id = p_room;
  if not found then
    if r.revision <> 0 or r.scene <> '[]'::jsonb
      or exists(select 1 from public.room_scene_objects where room_id = p_room)
      or exists(select 1 from public.room_proposals where room_id = p_room and status = 'pending') then
      if p_action = 'read' then
        return jsonb_build_object('roomId',p_room,'revision',r.revision,'legacy',r.scene);
      end if;
      raise exception 'denied' using errcode = '42501';
    end if;
    l.room_id := p_room;
    l.revision := 0;
    l.objects := '[]';
    l.history := '[]';
  end if;
  if l.revision <> r.revision then raise exception 'stale_revision'; end if;

  if p_action = 'share' then
    if l.pending is not null or (p_input->>'baseRevision')::bigint is distinct from r.revision
      then raise exception 'stale_revision'; end if;
    candidate := p_input->'objects';
    if jsonb_typeof(candidate) is distinct from 'array' or octet_length(candidate::text) > 32768
      or jsonb_array_length(candidate) not between 1 and 18 or candidate = l.objects
      or (select count(*) from jsonb_array_elements(candidate) x where x->>'asset'='floor') <> 1
      or (select count(distinct x->>'id') from jsonb_array_elements(candidate) x) <> jsonb_array_length(candidate)
      or exists (select 1 from jsonb_array_elements(candidate) x group by coalesce(x->>'wallId',x->>'asset')
        having count(*) > case when coalesce(x->>'wallId',x->>'asset')='charpai' then 2 else 1 end)
      or exists (select 1 from jsonb_array_elements(l.objects) old_item
        where not (old_item ? 'wallId') and not exists (
          select 1 from jsonb_array_elements(candidate) x
          where x->>'id'=old_item->>'id' and x->>'asset'=old_item->>'asset'))
      then raise exception 'invalid layout' using errcode = '22023'; end if;
    for item in select * from jsonb_array_elements(candidate) loop
      if not coalesce((
        (item->>'id')::uuid::text = item->>'id'
        and item->>'asset' in ('floor','back','left','right','neem','charpai','radio','matka',
          'tulsi','pump','trunk','chair','lantern','tea','door','window')
        and jsonb_typeof(item->'x')='number' and abs((item->>'x')::numeric)<=12
        and jsonb_typeof(item->'z')='number' and abs((item->>'z')::numeric)<=12
        and jsonb_typeof(item->'rotation')='number' and abs((item->>'rotation')::numeric)<=2*pi()
        and jsonb_array_length(item->'size')=3
        and not exists (select 1 from jsonb_array_elements(item->'size') n
          where jsonb_typeof(n)<>'number' or n::numeric<=0 or n::numeric>24)
        and (item - array['id','asset','x','z','rotation','size','wallId','kitchen','offset'])='{}'::jsonb
        and ((item->>'asset' not in ('door','window') and not item ?| array['wallId','offset','kitchen']) or
          (item->>'asset' in ('door','window') and (not (item ? 'kitchen') or item->'kitchen'='true'::jsonb)
           and jsonb_typeof(item->'offset')='number' and (item->>'offset')::numeric between 0 and 24
           and exists(select 1 from jsonb_array_elements(candidate) w
             where w->>'id'=item->>'wallId' and w->>'asset' in ('back','left','right'))))
      ),false) then raise exception 'invalid object' using errcode = '22023'; end if;
    end loop;
    l.pending := jsonb_build_object('id',gen_random_uuid(),'baseRevision',r.revision,'objects',candidate);
    event_kind := 'proposal';
  elsif p_action in ('accept','discard') then
    if l.pending is null or (l.pending->>'id') is distinct from (p_input->>'id')
      then raise exception 'stale_revision'; end if;
    if p_action='accept' then
      l.history := l.history || jsonb_build_array(l.objects);
      if jsonb_array_length(l.history)>31 then l.history := l.history - 0; end if;
      l.objects := l.pending->'objects';
    end if;
    l.pending := null;
    event_kind := p_action;
  elsif p_action='undo' then
    if l.pending is not null or jsonb_array_length(l.history)=0
      or (p_input->>'baseRevision')::bigint is distinct from r.revision
      then raise exception 'stale_revision'; end if;
    l.objects := l.history->-1;
    l.history := l.history - (-1);
    event_kind := 'undo';
  elsif p_action is distinct from 'read' then
    raise exception 'invalid action' using errcode = '22023';
  end if;

  if event_kind is not null then
    if event_kind in ('accept','undo') then l.revision := l.revision+1; end if;
    insert into public.room_layouts(room_id,revision,objects,pending,history)
      values (p_room,l.revision,l.objects,l.pending,l.history)
      on conflict (room_id) do update set revision=excluded.revision,
        objects=excluded.objects, pending=excluded.pending, history=excluded.history;
    if event_kind in ('accept','undo') then
      update public.rooms set revision=l.revision, scene=coalesce((
        select jsonb_agg(x->'asset' order by ord)
        from jsonb_array_elements(l.objects) with ordinality as parts(x,ord)
        where not (x ? 'wallId')), '[]'::jsonb) where id=p_room;
      delete from public.room_scene_objects where room_id=p_room;
      insert into public.room_scene_objects(room_id,object_id,asset,x,z,rotation)
        select p_room,x->>'id',x->>'asset',(x->>'x')::float8,(x->>'z')::float8,
          (x->>'rotation')::float8 from jsonb_array_elements(l.objects) x;
    end if;
    insert into public.room_events(room_id,revision,actor_id,kind)
      values (p_room,l.revision,auth.uid(),event_kind);
  end if;
  return jsonb_build_object('roomId',p_room,'layoutVersion',1,'revision',l.revision,
    'objects',l.objects,'pending',l.pending,'canEdit',true,'canUndo',jsonb_array_length(l.history)>0);
end $$;
revoke all on function public.kissa_editor(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.kissa_editor(uuid,text,jsonb) to authenticated;
