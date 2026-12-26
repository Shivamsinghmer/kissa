-- The editor RPC already checks membership, shape, UUIDs and parent links.
-- The owner can also use this predicate for a preflight on existing rows.
create function public.kissa_geometry_valid(layout jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare invalid boolean;
begin
  if layout is null or layout = '[]'::jsonb then return true; end if;
  with items as (
    select x->>'id' as id, x->>'asset' as asset, x->>'wallId' as parent,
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
    select id, asset, px, pz,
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
    select from footprints a join footprints b on a.id<b.id
    where (a.asset<>'door' or b.asset<>'door')
      and abs(a.px-b.px)<a.dx+b.dx-1e-6 and abs(a.pz-b.pz)<a.dz+b.dz-1e-6
  ) into invalid;
  return not invalid;
end $$;
revoke all on function public.kissa_geometry_valid(jsonb) from public, anon, authenticated;

create function public.kissa_check_editor_geometry()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- AFTER runs on the actual UPSERT outcome. A legacy confirmed layout may
  -- stay in place for discard/share only. Acceptance and undo advance revision.
  if tg_op='INSERT' or new.revision is distinct from old.revision
      or new.objects is distinct from old.objects then
    if not public.kissa_geometry_valid(new.objects) then
      raise exception 'invalid layout geometry' using errcode='22023';
    end if;
  end if;
  if not public.kissa_geometry_valid(new.pending->'objects') then
    raise exception 'invalid layout geometry' using errcode='22023';
  end if;
  return new;
end $$;

revoke all on function public.kissa_check_editor_geometry() from public, anon, authenticated;
create trigger kissa_editor_geometry after insert or update of objects, pending, revision
on public.room_layouts for each row execute function public.kissa_check_editor_geometry();
