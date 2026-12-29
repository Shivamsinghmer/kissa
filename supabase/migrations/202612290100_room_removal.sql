-- A room is a built-in wing or one of
-- homeFeatures.ts's room sets. A whole house is never deleted here.
-- Keep the editor's row lock through both the check and the revision write.
create or replace function public.kissa_check_room_removal(p_room uuid, old_layout jsonb, new_layout jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  old_floor jsonb;
  new_floor jsonb;
  removed jsonb;
  marker jsonb;
  wing text;
  upstairs boolean;
  prior text;
  current_kind text;
  level_name text;
  room_name text;
  removed_owner text;
  first_owner text;
  section_number int := 0;
  name text;
  prefix text;
  n integer := 0;
  lost_ids text[] := '{}';
  names jsonb := '{"Bedroom":"Bedroom","शयनकक्ष":"Bedroom","Kitchen":"Kitchen","रसोई":"Kitchen",
    "Sitting room":"Sitting room","बैठक":"Sitting room","Dining room":"Dining room","भोजन कक्ष":"Dining room",
    "Toilet":"Toilet","शौचालय":"Toilet","Study":"Study","पढ़ाई का कमरा":"Study",
    "Puja room":"Puja room","पूजा घर":"Puja room","Wash area":"Wash area","कपड़े धोने की जगह":"Wash area",
    "Bathroom":"Bathroom","स्नानघर":"Bathroom","Storeroom":"Storeroom","भंडार कक्ष":"Storeroom"}';
begin
  select x into old_floor from jsonb_array_elements(old_layout) x where x->>'asset'='floor';
  select x into new_floor from jsonb_array_elements(new_layout) x where x->>'asset'='floor';
  select coalesce(jsonb_agg(m),'[]') into removed from jsonb_array_elements(old_layout) m
    where m->>'asset'='marker' and not exists (
      select 1 from jsonb_array_elements(new_layout) y where y->>'id'=m->>'id');
  foreach upstairs in array array[false,true] loop
    foreach wing in array array['left','right','back'] loop
      prior := (case when upstairs then old_floor#>'{home,upper}' else old_floor->'home' end)->>wing;
      current_kind := (case when upstairs then new_floor#>'{home,upper}' else new_floor->'home' end)->>wing;
      if prior is null or prior='none' or prior=current_kind then continue; end if;
      -- Furniture identity uses the original wing, including after drag swaps.
      prefix := replace(old_floor->>'id','-','') || '-' ||
        case when upstairs then 'upper-' else '' end || wing || '-' || prior || '-';
      lost_ids := lost_ids || array(select object_id from public.room_scene_objects
        where room_id=p_room and starts_with(object_id,prefix));
      if current_kind='none' then
        n := n+1;
        removed_owner := wing;
        level_name := case when upstairs then 'Upper' else 'Ground' end;
        room_name := case prior when 'bedroom' then 'Bedroom' when 'living' then 'Sitting room' else 'Kitchen' end;
      end if;
    end loop;
  end loop;
  for marker in select * from jsonb_array_elements(removed) loop
    lost_ids := array_append(lost_ids, marker->>'id');
    name := marker->>'label';
    if name ~ '^(Ground|Upper|Floor ([3-9]|[1-9][0-9]{1,2})) · .+ · .+$' then continue; end if;
    n := n+1;
    removed_owner := marker->>'id';
    section_number := coalesce((marker->>'section')::int,0);
    level_name := case
      when name ~ '^(Upstairs|ऊपर) · ' then 'Upper'
      when name ~ '^Floor ([3-9]|[1-9][0-9]{1,2}) · ' then split_part(name,' · ',1)
      else 'Ground' end;
    room_name := names ->> regexp_replace(name,'^(Upstairs|ऊपर|Floor ([3-9]|[1-9][0-9]{1,2})) · ','');
  end loop;
  if n>1 then raise exception 'remove one room at a time' using errcode='22023'; end if;
  if removed <> '[]' then
    if n<>1 or room_name is null or old_floor->'home' is null or new_floor->'home' is null then
      raise exception 'invalid room removal' using errcode='22023';
    end if;
  end if;
  if n=1 then
    -- Match placeFeatures: the first matching marker owns a keepsake,
    -- otherwise use the first matching original wing. Never silently attach
    -- a retained keepsake to a different room of the same kind.
    select m->>'id' into first_owner
      from jsonb_array_elements(old_layout) with ordinality as slots(m,ord)
      where m->>'asset'='marker' and coalesce((m->>'section')::int,0)=section_number
        and case when m->>'label' ~ '^(Upstairs|ऊपर) · ' then 'Upper'
          when m->>'label' ~ '^Floor [0-9]+ · ' then split_part(m->>'label',' · ',1)
          else 'Ground' end = level_name
        and names->>regexp_replace(m->>'label','^(Upstairs|ऊपर|Floor [0-9]+) · ','')=room_name
      order by ord limit 1;
    if first_owner is null and section_number=0 then
      foreach wing in array array['left','right','back'] loop
        prior := (case when level_name='Upper' then old_floor#>'{home,upper}' else old_floor->'home' end)->>wing;
        if room_name=(case prior when 'bedroom' then 'Bedroom' when 'living' then 'Sitting room' when 'kitchen' then 'Kitchen' end)
          then first_owner:=wing; exit; end if;
      end loop;
    end if;
    for marker in select * from jsonb_array_elements(old_layout) m where m->>'asset'='marker' loop
      name := marker->>'label';
      if name !~ '^(Ground|Upper|Floor ([3-9]|[1-9][0-9]{1,2})) · .+ · .+$' then continue; end if;
      if first_owner is distinct from removed_owner
        or coalesce((marker->>'section')::int,0)<>section_number
        or split_part(name,' · ',1)<>level_name
        or (names->>split_part(name,' · ',2)) is distinct from room_name
        or array_length(string_to_array(name,' · '),1)<>3
        or lower(split_part(name,' · ',3)) not in (
        'pressure cooker','प्रेशर कुकर','kadai','कड़ाही','roti tawa','रोटी का तवा',
        'masala dabba','मसाला डिब्बा','chakla belan','चकला बेलन','sil batta','सिल बट्टा',
        'tiffin carrier','टिफ़िन','idli stand','इडली स्टैंड','thali','थाली',
        'filter coffee','फ़िल्टर कॉफ़ी','chai kettle','चाय की केतली','pickle jar','अचार की बरनी',
        'mixer grinder','मिक्सर ग्राइंडर','hamam dasta','हमाम दस्ता','steel water filter','स्टील का पानी फ़िल्टर',
        'sabzi tokri','सब्ज़ी की टोकरी','clay chulha','मिट्टी का चूल्हा','dish rack','बर्तन का रैक',
        'diya','दीया','puja thali','पूजा की थाली','brass ghanti','पीतल की घंटी',
        'kalash','कलश','flower urli','फूलों की उरली','kuthuvilakku','कुत्तुविलक्कु',
        'sewing machine','सिलाई मशीन','table fan','टेबल पंखा','charcoal iron','कोयले की इस्त्री',
        'mantel clock','मेज़ घड़ी','bangle stand','चूड़ी स्टैंड','harmonium','हारमोनियम',
        'tabla','तबला','dholak','ढोलक','carrom board','कैरम बोर्ड',
        'clay gullak','मिट्टी की गुल्लक','woven moorha','बुना हुआ मूढ़ा','hand chakki','हाथ की चक्की',
        'badminton','बैडमिंटन','cricket bat','क्रिकेट बैट','kite','पतंग',
        'football','फ़ुटबॉल','gilli danda','गिल्ली डंडा','kanche','कंचे',
        'bucket','बाल्टी','water mug','मग्गा','lota','लोटा',
        'plastic stool','प्लास्टिक का स्टूल','water drum','पानी का ड्रम','water tap','पानी का नल',
        'air cooler','कूलर','courtyard','neem tree','charpai','water pot',
        'tulsi planter','hand pump','storage trunk','cane chair','lantern','brass tea set',
        'radio')
      then
        if marker->>'id'=any(lost_ids) then raise exception 'invalid room contents' using errcode='22023'; end if;
      elsif not (marker->>'id'=any(lost_ids)) then
        raise exception 'orphaned room contents' using errcode='22023';
      end if;
    end loop;
  end if;
  if exists(select from public.room_stories where room_id=p_room and object_id=any(lost_ids))
    or exists(select from public.room_questions where room_id=p_room and object_id=any(lost_ids))
    then raise exception 'room_has_memories' using errcode='22023'; end if;
end $$;
revoke all on function public.kissa_check_room_removal(uuid,jsonb,jsonb) from public, anon, authenticated;

-- A family member can add a memory while someone else is reviewing. If the
-- editor wins the lock first, recheck the target after waiting for its commit.
create or replace function public.kissa_lock_memory_target()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.rooms where id=new.room_id for share;
  if not public.kissa_object_ok(new.room_id,new.object_id) then
    raise exception 'object_not_found' using errcode='22023';
  end if;
  return new;
end $$;
revoke all on function public.kissa_lock_memory_target() from public, anon, authenticated;
create trigger lock_story_target before insert on public.room_stories
  for each row execute function public.kissa_lock_memory_target();
create trigger lock_question_target before insert on public.room_questions
  for each row execute function public.kissa_lock_memory_target();

-- Preserve migration 13 validation, history, event and object projection.
-- Check the proposal twice, including any preview pending during migration.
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
  area record;
  placement record;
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
        where not (old_item ? 'wallId') and
          (old_item->>'asset'<>'marker' or exists (
            select from jsonb_array_elements(candidate) y where y->>'id'=old_item->>'id'))
          and not exists (
          select 1 from jsonb_array_elements(candidate) x
          where x->>'id'=old_item->>'id' and x->>'asset'=old_item->>'asset'
            and (old_item->>'asset'<>'marker' or x->'label'=old_item->'label')))
      then raise exception 'invalid layout' using errcode = '22023'; end if;
    for item in select * from jsonb_array_elements(candidate) loop
      if item ? 'arrangement' then
        if item->>'asset' is distinct from 'floor' or not item ? 'home'
          or jsonb_typeof(item->'arrangement') is distinct from 'object'
          then raise exception 'invalid arrangement' using errcode='22023'; end if;
        for area in select key,value from jsonb_each(item->'arrangement') loop
          if area.key !~ '^(0|[1-9][0-9]{0,5})[gu]$'
            or jsonb_typeof(area.value) is distinct from 'object'
            or (area.value - array['order','pieces']) <> '{}'::jsonb
            or not coalesce(area.value->>'order' in ('lbr','lrb','blr','brl','rlb','rbl'),false)
            or jsonb_typeof(area.value->'pieces') is distinct from 'object'
            then raise exception 'invalid room order' using errcode='22023'; end if;
          for placement in select key,value from jsonb_each(area.value->'pieces') loop
            if placement.key !~ '^[lbr]-(kitchen|bedroom|living)-(back|side)-(bed|nightstand|wardrobe|vanity|matka|stove|sink|fridge|pantry|radio|television|sofa|album|bookcase)$'
              or jsonb_typeof(placement.value) is distinct from 'array'
              or jsonb_array_length(placement.value) <> 2
              or jsonb_typeof(placement.value->0) is distinct from 'number'
              or jsonb_typeof(placement.value->1) is distinct from 'number'
              or abs((placement.value->>0)::numeric) > 4 or abs((placement.value->>1)::numeric) > 3
              or mod((placement.value->>0)::numeric,0.25) <> 0 or mod((placement.value->>1)::numeric,0.25) <> 0
              then raise exception 'invalid furniture position' using errcode='22023'; end if;
          end loop;
        end loop;
      end if;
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
        and (item - array['id','asset','x','z','rotation','size','wallId','kitchen','offset','label','home','section','arrangement'])='{}'::jsonb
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
    perform public.kissa_check_room_removal(p_room,l.objects,candidate);
    l.pending := jsonb_build_object('id',gen_random_uuid(),'baseRevision',r.revision,'objects',candidate);
    event_kind := 'proposal';
  elsif p_action in ('accept','discard') then
    if l.pending is null or (l.pending->>'id') is distinct from (p_input->>'id')
      then raise exception 'stale_revision'; end if;
    if p_action='accept' then
      perform public.kissa_check_room_removal(p_room,l.objects,l.pending->'objects');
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
  return jsonb_build_object('roomId',p_room,'layoutVersion',1,'markerVersion',1,'homeVersion',1,'removalVersion',1,'revision',l.revision,
    'objects',l.objects,'pending',l.pending,'canEdit',true,'canUndo',jsonb_array_length(l.history)>0);
end $$;
revoke all on function public.kissa_editor(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.kissa_editor(uuid,text,jsonb) to authenticated;
