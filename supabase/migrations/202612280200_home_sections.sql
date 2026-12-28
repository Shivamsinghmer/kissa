-- No per-home marker count. Each new section has its own footprint.
-- The floor sets the dimensions of every section. The original walls and
-- openings apply to section zero. Keep a byte budget on untrusted proposals.
-- The editor RPC already checks membership, shape, UUIDs and parent links.
-- The owner can also use this predicate for a preflight on existing rows.
create or replace function public.kissa_geometry_valid(layout jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare invalid boolean;
begin
  if layout is null or layout = '[]'::jsonb then return true; end if;
  with items as (
    select coalesce((x->>'section')::integer,0) as section, x->>'id' as id, x->>'asset' as asset, x->>'wallId' as parent,
      (x->>'offset')::float8 as off,
      (x->>'x')::float8 as px, (x->>'z')::float8 as pz,
      (x->>'rotation')::float8 as angle,
      (x->'size'->>0)::float8 as w, (x->'size'->>1)::float8 as h,
      (x->'size'->>2)::float8 as d
    from jsonb_array_elements(layout) x
  ), openings as (
    select o.off, o.h, wall.h as height,
      case when wall.asset='back' then wall.w else wall.d end as span,
      o.w, o.d, o.angle - case when wall.asset='back' then 0 else pi()/2 end as angle
    from items o join items wall on wall.id=o.parent
  ), footprints as (
    select id, section, asset, px, pz,
      case when asset='neem' then 0.23
           when asset='door' then case when angle=0 then w/2 else 0.8 end
           else (abs(cos(angle))*w + abs(sin(angle))*d)/2 end as dx,
      case when asset='neem' then 0.23
           when asset='door' then case when angle=0 then 0.8 else w/2 end
           else (abs(sin(angle))*w + abs(cos(angle))*d)/2 end as dz
    from items where asset not in ('back','left','right','floor','window')
  )
  select exists (
    select from openings
    where h>height or off < (abs(cos(angle))*w + abs(sin(angle))*d)/2
       or off + (abs(cos(angle))*w + abs(sin(angle))*d)/2 > span
  ) or exists (
    select from footprints a cross join items f
    where f.asset='floor' and a.asset<>'door'
      and (abs(a.px)+a.dx > f.w/2-0.1 or abs(a.pz)+a.dz > f.d/2-0.1)
  ) or exists (
    select from footprints a join footprints b on a.section=b.section and a.id<b.id
    where (a.asset<>'door' or b.asset<>'door')
      and abs(a.px-b.px)<a.dx+b.dx-1e-6 and abs(a.pz-b.pz)<a.dz+b.dz-1e-6
  ) into invalid;
  return not invalid;
end $$;
revoke all on function public.kissa_geometry_valid(jsonb) from public, anon, authenticated;

-- Keep existing layouts readable. Materialize house memory targets only on approval or undo.
create or replace function public.kissa_editor(p_room uuid, p_action text, p_input jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
  l public.room_layouts;
  candidate jsonb;
  item jsonb;
  event_kind text;
  plan jsonb;
  level jsonb;
  wing text;
  kind text;
  pieces text[];
  piece text;
  prefix text;
  root text;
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
    if jsonb_typeof(candidate) is distinct from 'array' or octet_length(candidate::text) > 1048576
      or jsonb_array_length(candidate) < 1 or candidate = l.objects
      or (select count(*) from jsonb_array_elements(candidate) x where x->>'asset'='floor') <> 1
      or (select count(distinct x->>'id') from jsonb_array_elements(candidate) x) <> jsonb_array_length(candidate)
      or exists (select 1 from jsonb_array_elements(candidate) x
        where x->>'asset' <> 'marker' group by coalesce(x->>'wallId',x->>'asset')
        having count(*) > case coalesce(x->>'wallId',x->>'asset') when 'charpai' then 2 else 1 end)
      or exists (select 1 from jsonb_array_elements(l.objects) old_item
        where not (old_item ? 'wallId') and not exists (
          select 1 from jsonb_array_elements(candidate) x
          where x->>'id'=old_item->>'id' and x->>'asset'=old_item->>'asset'
            and (old_item->>'asset'<>'marker' or x->'label'=old_item->'label')))
      then raise exception 'invalid layout' using errcode = '22023'; end if;
    for item in select * from jsonb_array_elements(candidate) loop
      if item ? 'home' then
        plan := item->'home';
        if item->>'asset' is distinct from 'floor' or jsonb_typeof(plan)<>'object'
          or not coalesce(plan->>'setting' in ('village','city') and plan->>'finish' in ('ochre','blue','rose'),false)
          then raise exception 'invalid house' using errcode='22023'; end if;
        foreach level in array array[plan - array['upper','setting','finish'],coalesce(plan->'upper',plan - array['upper','setting','finish'])] loop
          if jsonb_typeof(level)<>'object' or (level - array['left','right','back']) <> '{}'::jsonb
            then raise exception 'invalid floor' using errcode='22023'; end if;
          foreach wing in array array['left','right','back'] loop
            if not coalesce(level->>wing in ('kitchen','living','bedroom','none'),false)
              then raise exception 'invalid wing' using errcode='22023'; end if;
          end loop;
        end loop;
      end if;
      if not coalesce((
        (item->>'id')::uuid::text = item->>'id'
        and item->>'asset' in ('floor','back','left','right','neem','charpai','radio','matka',
          'tulsi','pump','trunk','chair','lantern','tea','door','window','marker')
        and jsonb_typeof(item->'x')='number' and abs((item->>'x')::numeric)<=12
        and jsonb_typeof(item->'z')='number' and abs((item->>'z')::numeric)<=12
        and jsonb_typeof(item->'rotation')='number' and abs((item->>'rotation')::numeric)<=2*pi()
        and jsonb_array_length(item->'size')=3
        and not exists (select 1 from jsonb_array_elements(item->'size') n
          where jsonb_typeof(n)<>'number' or n::numeric<=0 or n::numeric>24)
        and (item - array['id','asset','x','z','rotation','size','wallId','kitchen','offset','label','home','section'])='{}'::jsonb
        and (not item ? 'section' or (
          item->>'asset'='marker' and jsonb_typeof(item->'section')='number'
          and (item->>'section') ~ '^[1-9][0-9]*$'
          and (item->>'section')::numeric <= jsonb_array_length(candidate)))
        and (case when item->>'asset'='marker' then
          jsonb_typeof(item->'label')='string'
          and char_length(item->>'label') between 1 and 48
          and (item->>'label')=btrim(item->>'label')
          and (item->>'label') ~ '[[:alnum:]]'
          and (item->>'label') !~ '[[:cntrl:]]'
          and (item->>'label') !~ U&'[\202A-\202E\2066-\2069]'
          and item->'size'='[0.6,1,0.6]'::jsonb
        else not (item ? 'label') end)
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
        where not (x ? 'wallId') and x->>'asset'<>'marker'), '[]'::jsonb) where id=p_room;
      delete from public.room_scene_objects where room_id=p_room;
      insert into public.room_scene_objects(room_id,object_id,asset,x,z,rotation)
        select p_room,x->>'id',x->>'asset',(x->>'x')::float8,(x->>'z')::float8,
          (x->>'rotation')::float8 from jsonb_array_elements(l.objects) x;
      -- Mirror furnished() and upperItems(). A new floor gets a fresh namespace.
      select x->'home', replace(x->>'id','-','') || '-' into plan,root
        from jsonb_array_elements(l.objects) x where x->>'asset'='floor';
      foreach prefix in array array['','upper-'] loop
        level := case when prefix='' then plan else plan->'upper' end;
        if level is null then continue; end if;
        foreach wing in array array['left','right','back'] loop
          kind := level->>wing;
          pieces := case kind
            when 'kitchen' then array['matka','stove','sink','fridge','pantry']
            when 'living' then array['radio','sofa','television','album','bookcase']
            when 'bedroom' then array['bed','nightstand','wardrobe','vanity']
            else array[]::text[] end;
          foreach piece in array pieces loop
            insert into public.room_scene_objects(room_id,object_id,asset)
            values (p_room,root || prefix || wing || '-' || kind || '-' ||
              case when piece<>pieces[1] then piece when wing='left' then '3'
                   when wing='right' then '4' else '5' end, piece);
          end loop;
        end loop;
      end loop;
    end if;
    insert into public.room_events(room_id,revision,actor_id,kind)
      values (p_room,l.revision,auth.uid(),event_kind);
  end if;
  return jsonb_build_object('roomId',p_room,'layoutVersion',1,'markerVersion',1,'homeVersion',1,'revision',l.revision,
    'objects',l.objects,'pending',l.pending,'canEdit',true,'canUndo',jsonb_array_length(l.history)>0);
end $$;
revoke all on function public.kissa_editor(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.kissa_editor(uuid,text,jsonb) to authenticated;
