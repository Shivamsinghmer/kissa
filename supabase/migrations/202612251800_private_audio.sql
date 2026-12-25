-- Private audio for stories: consent, a private bucket, short-lived links.
--
-- Nothing here is public. A recording lives in a private bucket under
-- rooms/<room id>/, only a member of that room may read or write the path, and
-- only a contributor with a recorded consent may upload. Playback is a signed
-- URL that expires in a minute; no public URL exists at any point.
--
-- The bucket and the storage policies are part of this migration because a
-- private bucket without them is either useless or public.

insert into storage.buckets (id, name, public)
  values ('kissa-audio', 'kissa-audio', false)
  on conflict (id) do nothing;

create table public.room_audio_consents (
  room_id uuid not null references public.rooms on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (room_id, user_id)
);

create table public.room_audio_objects (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms on delete cascade,
  object_id text not null,
  uploader_id uuid not null references auth.users on delete cascade,
  storage_path text not null unique,
  mime_type text not null,
  byte_size int not null check (byte_size > 0 and byte_size <= 4194304),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index room_audio_room_idx on public.room_audio_objects (room_id, created_at);

alter table public.room_audio_consents enable row level security;
alter table public.room_audio_objects enable row level security;

revoke all on public.room_audio_consents, public.room_audio_objects from anon, authenticated;
grant select on public.room_audio_consents, public.room_audio_objects to authenticated;

create policy self_reads_consent on public.room_audio_consents for select to authenticated
  using (user_id = auth.uid());
create policy member_reads_audio_rows on public.room_audio_objects for select to authenticated
  using (public.kissa_is_member(room_id) and deleted_at is null);

-- Consent is the contributor's own switch. Revoking it also marks their rows
-- gone, so a signed URL cannot be minted for audio they withdrew.
create or replace function public.kissa_set_audio_consent(p_room uuid, p_consent boolean)
returns public.room_audio_consents language plpgsql security definer set search_path = public as $$
declare c public.room_audio_consents;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not kissa_is_member(p_room) then raise exception 'denied' using errcode = '42501'; end if;
  insert into room_audio_consents (room_id, user_id, granted_at, revoked_at)
    values (p_room, auth.uid(), now(), case when p_consent then null else now() end)
    on conflict (room_id, user_id) do update
      set granted_at = case when p_consent then now() else room_audio_consents.granted_at end,
          revoked_at = case when p_consent then null else now() end
    returning * into c;
  if not p_consent then
    update room_audio_objects set deleted_at = now()
      where room_id = p_room and uploader_id = auth.uid() and deleted_at is null;
  end if;
  return c;
end $$;

create or replace function public.kissa_has_audio_consent(p_room uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from room_audio_consents c
    where c.room_id = p_room and c.user_id = auth.uid() and c.revoked_at is null
  );
$$;

revoke all on function public.kissa_has_audio_consent(uuid) from anon, authenticated;
grant execute on function public.kissa_has_audio_consent(uuid) to authenticated;

-- The path is fixed by the server, never by the browser: rooms/<room>/<file>.
create or replace function public.kissa_register_audio(
  p_room uuid,
  p_object text,
  p_path text,
  p_mime text,
  p_bytes int
)
returns public.room_audio_objects language plpgsql security definer set search_path = public as $$
declare a public.room_audio_objects;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not kissa_is_member(p_room) then raise exception 'denied' using errcode = '42501'; end if;
  if not kissa_has_audio_consent(p_room) then
    raise exception 'consent_required' using errcode = '42501';
  end if;
  if p_path not like 'rooms/' || p_room::text || '/%' then
    raise exception 'path must stay inside the room folder' using errcode = '22023';
  end if;
  if p_mime is null or p_mime not like 'audio/%' then
    raise exception 'only audio can be stored here' using errcode = '22023';
  end if;
  if p_bytes is null or p_bytes <= 0 or p_bytes > 4194304 then
    raise exception 'recording must be under 4 MB' using errcode = '22023';
  end if;
  if not kissa_object_ok(p_room, p_object) then
    raise exception 'object_not_found' using errcode = 'P0002';
  end if;
  insert into room_audio_objects (room_id, object_id, uploader_id, storage_path, mime_type, byte_size)
    values (p_room, btrim(p_object), auth.uid(), p_path, p_mime, p_bytes)
    returning * into a;
  return a;
end $$;

-- Uploaded but never attached to a story: the cleanup route asks for these.
create or replace function public.kissa_abandoned_audio(p_room uuid, p_hours int default 24)
returns setof public.room_audio_objects language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from room_members m
    where m.room_id = p_room and m.user_id = auth.uid() and m.active and m.role = 'host'
  ) then raise exception 'denied' using errcode = '42501'; end if;
  return query
    select * from room_audio_objects a
    where a.room_id = p_room
      and a.deleted_at is null
      and a.created_at < now() - make_interval(hours => greatest(1, least(p_hours, 720)))
      and not exists (
        select 1 from room_stories s where s.room_id = p_room and s.audio_ref = a.storage_path
      );
end $$;

create or replace function public.kissa_mark_audio_deleted(p_path text)
returns boolean language plpgsql security definer set search_path = public as $$
declare a public.room_audio_objects;
begin
  select * into a from room_audio_objects where storage_path = p_path;
  if a.id is null then return false; end if;
  if a.uploader_id <> auth.uid() and not exists (
    select 1 from room_members m
    where m.room_id = a.room_id and m.user_id = auth.uid() and m.active and m.role = 'host'
  ) then raise exception 'denied' using errcode = '42501'; end if;
  update room_audio_objects set deleted_at = now() where id = a.id;
  return true;
end $$;

grant execute on function public.kissa_set_audio_consent(uuid, boolean) to authenticated;
grant execute on function public.kissa_register_audio(uuid, text, text, text, int) to authenticated;
grant execute on function public.kissa_abandoned_audio(uuid, int) to authenticated;
grant execute on function public.kissa_mark_audio_deleted(text) to authenticated;

-- A path is rooms/<room uuid>/<file>; anything else is not ours to judge, so
-- the helper answers null instead of raising a cast error on unrelated rows.
create or replace function public.kissa_audio_room(p_name text)
returns uuid language sql immutable as $$
  select case
    when p_name ~ '^rooms/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      then split_part(p_name, '/', 2)::uuid
    else null
  end;
$$;

revoke all on function public.kissa_audio_room(text) from anon, authenticated;
grant execute on function public.kissa_audio_room(text) to authenticated;

-- Storage policies: one room, one folder, members only, and an upload also
-- needs the uploader's consent on record.
create policy member_reads_room_audio on storage.objects for select to authenticated
  using (
    bucket_id = 'kissa-audio'
    and public.kissa_is_member(public.kissa_audio_room(name))
  );
create policy contributor_writes_room_audio on storage.objects for insert to authenticated
  with check (
    bucket_id = 'kissa-audio'
    and public.kissa_is_member(((storage.foldername(name))[2])::uuid)
    and public.kissa_has_audio_consent(public.kissa_audio_room(name))
  );
create policy contributor_deletes_own_audio on storage.objects for delete to authenticated
  using (
    bucket_id = 'kissa-audio'
    and owner = auth.uid()
    and public.kissa_is_member(public.kissa_audio_room(name))
  );
