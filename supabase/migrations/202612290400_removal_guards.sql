-- Follow-up for databases already running the room and place changes.
-- Prevent concurrent Storage inserts from outliving a place. The original
-- insert policy still applies. This restrictive policy only narrows access.
create function public.kissa_lock_audio_upload(p_path text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  target uuid := public.kissa_audio_room(p_path);
begin
  if target is null or auth.uid() is null or not public.kissa_is_member(target)
    or not public.kissa_has_audio_consent(target) then return false; end if;
  -- Conflicts with the owner's FOR UPDATE through the end of the INSERT.
  perform 1 from public.rooms where id=target for key share;
  return found;
end $$;
revoke all on function public.kissa_lock_audio_upload(text) from public, anon, authenticated;
grant execute on function public.kissa_lock_audio_upload(text) to authenticated;

create policy serialize_place_audio_insert on storage.objects as restrictive
  for insert to authenticated with check (
    case when bucket_id='kissa-audio' then public.kissa_lock_audio_upload(name) else true end
  );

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
    -- placeFeatures resolves built-in wings before duplicate marker rooms.
    if section_number=0 and level_name in ('Upper','Ground') then
      foreach wing in array array['left','right','back'] loop
        prior := (case when level_name='Upper' then old_floor#>'{home,upper}' else old_floor->'home' end)->>wing;
        if room_name=(case prior when 'bedroom' then 'Bedroom' when 'living' then 'Sitting room' when 'kitchen' then 'Kitchen' end)
          then first_owner:=wing; exit; end if;
      end loop;
    end if;
    if first_owner is null then
      select m->>'id' into first_owner
        from jsonb_array_elements(old_layout) with ordinality as slots(m,ord)
        where m->>'asset'='marker' and coalesce((m->>'section')::int,0)=section_number
          and case when m->>'label' ~ '^(Upstairs|ऊपर) · ' then 'Upper'
            when m->>'label' ~ '^Floor [0-9]+ · ' then split_part(m->>'label',' · ',1)
            else 'Ground' end = level_name
          and names->>regexp_replace(m->>'label','^(Upstairs|ऊपर|Floor [0-9]+) · ','')=room_name
        order by ord limit 1;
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
