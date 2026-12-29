-- Delete files through the Storage API before the existing place cascade.
-- A short-lived reservation names an exact file and revision. It does not
-- grant playback, listing, signing, downloads or cross-place deletion.
create table public.place_audio_removals (
  room_id uuid not null references public.rooms on delete cascade,
  actor_id uuid not null references auth.users on delete cascade,
  revision bigint not null,
  path text not null primary key,
  expires_at timestamptz not null
);
alter table public.place_audio_removals enable row level security;
revoke all on public.place_audio_removals from public, anon, authenticated;

create function public.kissa_prepare_place_audio(p_room uuid,p_revision bigint,p_confirm_all boolean)
returns text[] language plpgsql security definer set search_path='' as $$
declare
  paths text[];
begin
  if p_confirm_all is not true or auth.uid() is null or (auth.jwt()->>'is_anonymous')::boolean is distinct from false then
    raise exception 'denied' using errcode='42501';
  end if;
  perform 1 from public.rooms where id=p_room and owner_id=auth.uid() and revision=p_revision for update;
  if not found then raise exception 'denied' using errcode='42501'; end if;
  delete from public.place_audio_removals where room_id=p_room;
  with reserved as (
    insert into public.place_audio_removals(room_id,actor_id,revision,path,expires_at)
    select p_room,auth.uid(),p_revision,name,now()+interval '5 minutes' from storage.objects
      where bucket_id='kissa-audio' and starts_with(name,'rooms/'||p_room::text||'/')
    returning path
  ) select coalesce(array_agg(path),'{}') into paths from reserved;
  return paths;
end $$;

create function public.kissa_place_file_removable(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(current_setting('storage.operation',true) in ('storage.object.delete_many','object.delete_many'),false)
    and (auth.jwt()->>'is_anonymous')::boolean is false
    and exists (
      select from public.place_audio_removals a join public.rooms r on r.id=a.room_id
      where a.path=p_path and a.actor_id=auth.uid() and r.owner_id=auth.uid()
        and r.revision=a.revision and a.expires_at>now()
    )
$$;
revoke all on function public.kissa_prepare_place_audio(uuid,bigint,boolean), public.kissa_place_file_removable(text) from public,anon,authenticated;
grant execute on function public.kissa_prepare_place_audio(uuid,bigint,boolean), public.kissa_place_file_removable(text) to authenticated;

create policy place_audio_removal_lookup on storage.objects for select to authenticated
  using (bucket_id='kissa-audio' and public.kissa_place_file_removable(name));
create policy place_audio_removal_delete on storage.objects for delete to authenticated
  using (bucket_id='kissa-audio' and public.kissa_place_file_removable(name));
