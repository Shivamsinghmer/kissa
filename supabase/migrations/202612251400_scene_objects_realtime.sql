-- Object-ID scene writes and Realtime, both behind a switch.
--
-- rooms.scene stays the array of asset names that app/world.tsx renders. This
-- migration adds a durable object table and lets an accepted proposal update
-- it, so the event path can be tried without changing Shivam's renderer
-- contract. Nothing here runs unless the caller asks for it.

create table public.room_scene_objects (
  room_id uuid not null references public.rooms on delete cascade,
  object_id text not null,
  asset text not null,
  x double precision not null default 0,
  z double precision not null default 0,
  rotation double precision not null default 0,
  updated_at timestamptz not null default now(),
  primary key (room_id, object_id)
);

alter table public.room_scene_objects enable row level security;
revoke all on public.room_scene_objects from anon, authenticated;
grant select on public.room_scene_objects to authenticated;

create policy member_reads_objects on public.room_scene_objects for select to authenticated
  using (public.kissa_is_member(room_id));

-- Realtime must be told which tables it may broadcast. Only the event log is
-- published: it carries revisions and payloads, not stories or private audio.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_events'
     ) then
    alter publication supabase_realtime add table public.room_events;
  end if;
end $$;

-- Accepting a proposal can now also write the object rows. The flag defaults
-- to false, so existing callers keep the old behaviour exactly.
--
-- The two-argument version from 1200 is dropped first. Left in place it wins an
-- exact-match call, because Postgres prefers the function that needs no default,
-- so this version would never run and no object row would ever be written.
drop function if exists public.kissa_decide_proposal(uuid, text);

create or replace function public.kissa_decide_proposal(
  p_proposal uuid,
  p_decision text,
  p_object_events boolean default false
)
returns bigint language plpgsql security definer set search_path = public as $$
declare p public.room_proposals; r public.rooms; change jsonb;
begin
  if p_decision not in ('accept','discard') then
    raise exception 'decision must be accept or discard' using errcode = '22023';
  end if;
  select * into p from room_proposals where id = p_proposal for update;
  if p.id is null then raise exception 'proposal_not_found' using errcode = 'P0002'; end if;
  if not kissa_is_member(p.room_id) then raise exception 'denied' using errcode = '42501'; end if;
  if p.status <> 'pending' then
    return (select revision from rooms where id = p.room_id);
  end if;
  select * into r from rooms where id = p.room_id for update;
  if p_decision = 'discard' then
    update room_proposals set status = 'discarded', decided_at = now(), decided_by = auth.uid()
      where id = p.id;
    return r.revision;
  end if;
  if r.revision <> p.base_revision then raise exception 'stale_revision' using errcode = 'P0001'; end if;

  if p_object_events then
    for change in select * from jsonb_array_elements(p.changes) loop
      if change ? 'asset' then
        insert into room_scene_objects (room_id, object_id, asset, x, z, rotation)
        values (
          r.id,
          coalesce(change->>'id', gen_random_uuid()::text),
          change->>'asset',
          coalesce((change->>'x')::double precision, 0),
          coalesce((change->>'z')::double precision, 0),
          coalesce((change->>'rotation')::double precision, 0)
        )
        on conflict (room_id, object_id) do update
          set asset = excluded.asset,
              x = excluded.x,
              z = excluded.z,
              rotation = excluded.rotation,
              updated_at = now();
      else
        update room_scene_objects
          set x = coalesce((change->>'x')::double precision, x),
              z = coalesce((change->>'z')::double precision, z),
              rotation = coalesce((change->>'rotation')::double precision, rotation),
              updated_at = now()
          where room_id = r.id and object_id = change->>'id';
        if not found then
          raise exception 'object_not_found' using errcode = 'P0002';
        end if;
      end if;
    end loop;
  end if;

  update rooms set revision = r.revision + 1 where id = r.id returning * into r;
  update room_proposals set status = 'accepted', decided_at = now(), decided_by = auth.uid()
    where id = p.id;
  insert into room_events (room_id, revision, actor_id, kind, payload)
    values (r.id, r.revision, auth.uid(), 'accept',
      jsonb_build_object('proposal', p.id, 'changes', p.changes, 'objects', p_object_events));
  return r.revision;
end $$;

grant execute on function public.kissa_decide_proposal(uuid, text, boolean) to authenticated;
