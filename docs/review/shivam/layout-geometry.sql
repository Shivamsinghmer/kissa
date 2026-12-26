-- Candidate follow-up to 202612261300, for database-owner review.
-- Apply only to an isolated test database until reviewed. No backfill.
-- The editor RPC already checks membership, shape, UUIDs and parent links.
-- Mirror sceneObjectsSchema and fits() at the final transactional write.
create function public.kissa_check_editor_geometry()
returns trigger language plpgsql set search_path = '' as $$
declare
  layout jsonb;
  invalid boolean;
begin
  -- An upsert runs the insert trigger even for an existing room. Check both
  -- versions so a previously invalid pending layout cannot become confirmed.
  foreach layout in array array[new.objects, new.pending->'objects'] loop
    if layout is null or layout = '[]'::jsonb then continue; end if;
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
    if invalid then
      raise exception 'invalid layout geometry' using errcode='22023';
    end if;
  end loop;
  return new;
end $$;

revoke all on function public.kissa_check_editor_geometry() from public, anon, authenticated;
create trigger kissa_editor_geometry before insert or update of objects, pending
  on public.room_layouts for each row execute function public.kissa_check_editor_geometry();
