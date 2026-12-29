-- Independent of room removal. Existing room FKs cascade to the place's
-- layout, invitations, memberships, events, questions and stories.
create function public.kissa_delete_place(p_room uuid, p_revision bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare
  current_revision bigint;
begin
  if auth.uid() is null or (auth.jwt()->>'is_anonymous')::boolean is distinct from false then
    return 'denied';
  end if;
  select revision into current_revision from public.rooms
    where id=p_room and owner_id=auth.uid() for update;
  if not found then return 'denied'; end if;
  if current_revision is distinct from p_revision then return 'changed'; end if;
  -- A database cascade cannot erase the underlying files in Storage.
  if exists (select from storage.objects where bucket_id='kissa-audio'
      and name like 'rooms/' || p_room::text || '/%') then
    return 'audio';
  end if;
  delete from public.rooms where id=p_room and owner_id=auth.uid();
  return 'deleted';
end;
$$;
revoke all on function public.kissa_delete_place(uuid,bigint) from public, anon, authenticated;
grant execute on function public.kissa_delete_place(uuid,bigint) to authenticated;
