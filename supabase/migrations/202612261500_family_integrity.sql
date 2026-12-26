create or replace function public.kissa_redeem_invite(p_digest text)
returns uuid language plpgsql security definer set search_path = public as $$
declare i public.room_invitations;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into i from room_invitations
    where token_digest = p_digest for update;
  if i.id is null then raise exception 'invite_not_found' using errcode = 'P0002'; end if;
  if i.redeemed_at is not null then raise exception 'invite_used' using errcode = 'P0001'; end if;
  if i.expires_at <= now() then raise exception 'invite_expired' using errcode = 'P0001'; end if;
  -- Existing members can open their room without spending the guest's link.
  insert into room_members(room_id,user_id,role) values(i.room_id,auth.uid(),'guest')
    on conflict (room_id,user_id) do nothing;
  if not found then
    if exists(select from room_members where room_id=i.room_id and user_id=auth.uid()
              and active and revoked_at is null) then return i.room_id; end if;
    raise exception 'denied' using errcode='42501';
  end if;
  update room_invitations set redeemed_at=now(), redeemed_by=auth.uid() where id=i.id;
  insert into room_events (room_id, revision, actor_id, kind, payload)
    select i.room_id, r.revision, auth.uid(), 'join', '{}'::jsonb from rooms r where r.id = i.room_id;
  return i.room_id;
end $$;

-- Lock the same recording for attachment and removal. Once claimed, an
-- abandoned upload remains reserved for cleanup across storage retries.
alter table public.room_audio_objects add column cleanup_started_at timestamptz;

create function public.kissa_check_attachment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.audio_ref is null then return new; end if;
  perform 1 from public.room_audio_objects a
    where a.storage_path=new.audio_ref and a.room_id=new.room_id
      and a.object_id=new.object_id and a.uploader_id=new.author_id
      and a.deleted_at is null and a.cleanup_started_at is null
      and exists (select from public.room_audio_consents c where c.room_id=a.room_id
        and c.user_id=a.uploader_id and c.revoked_at is null)
    for update;
  if not found then raise exception 'recording unavailable' using errcode='22023'; end if;
  return new;
end $$;
revoke all on function public.kissa_check_attachment() from public,anon,authenticated;
create trigger kissa_story_attachment before insert or update of audio_ref,author_id,room_id,object_id
  on public.room_stories for each row execute function public.kissa_check_attachment();

create function public.kissa_audio_attached(a public.room_audio_objects)
returns boolean language sql stable set search_path = '' as $$
  select exists (select from public.room_stories s
    where s.room_id=a.room_id and s.object_id=a.object_id
      and s.author_id=a.uploader_id and s.audio_ref=a.storage_path);
$$;
revoke all on function public.kissa_audio_attached(public.room_audio_objects) from public,anon,authenticated;

-- This RPC is the cleanup route's first step. Check attachment after taking
-- the lock so a story that committed while waiting is visible.
create or replace function public.kissa_abandoned_audio(p_room uuid, p_hours int default 24)
returns setof public.room_audio_objects language plpgsql security definer set search_path = '' as $$
declare a public.room_audio_objects;
begin
  if not exists(select from public.room_members m where m.room_id=p_room
    and m.user_id=auth.uid() and m.active and m.role='host')
    then raise exception 'denied' using errcode='42501'; end if;
  for a in select * from public.room_audio_objects r where r.room_id=p_room
    and r.deleted_at is null and r.created_at < now()-make_interval(hours=>greatest(24,least(p_hours,720)))
    order by r.id for update
  loop
    if not public.kissa_audio_attached(a) then
      update public.room_audio_objects set cleanup_started_at=coalesce(cleanup_started_at,now())
        where id=a.id returning * into a;
      return next a;
    end if;
  end loop;
end $$;

-- Check the recording, story and contributor together, including after re-consent.
create function public.kissa_recording_available(p_room uuid, p_path text, p_story uuid default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.kissa_is_member(p_room) and exists (
    select from public.room_audio_objects a
    join public.room_audio_consents c on c.room_id=a.room_id and c.user_id=a.uploader_id
    join public.room_stories s on s.room_id=a.room_id and s.object_id=a.object_id
      and s.author_id=a.uploader_id and s.audio_ref=a.storage_path
    where a.room_id=p_room and a.storage_path=p_path and a.deleted_at is null and a.cleanup_started_at is null
      and c.revoked_at is null and (p_story is null or s.id=p_story)
  );
$$;

-- Storage removal requires both SELECT and DELETE. Limit the maintenance
-- exception to the host and old unattached uploads eligible for cleanup.
create function public.kissa_can_clean_audio(p_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.room_audio_objects a
    join public.room_members m on m.room_id=a.room_id
    where a.storage_path=p_path and a.deleted_at is null
      and m.user_id=auth.uid() and m.active and m.role='host'
      and a.created_at < now()-interval '24 hours'
      and a.cleanup_started_at is not null and not public.kissa_audio_attached(a)
  );
$$;
revoke all on function public.kissa_can_clean_audio(text), public.kissa_recording_available(uuid,text,uuid) from public,anon;
grant execute on function public.kissa_can_clean_audio(text), public.kissa_recording_available(uuid,text,uuid) to authenticated;

-- Contributor withdrawal stays in kissa_set_audio_consent. Only acknowledge
-- a reserved cleanup after Storage has committed removal of the object.
create or replace function public.kissa_mark_audio_deleted(p_path text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.kissa_can_clean_audio(p_path) or exists (
    select from storage.objects where bucket_id='kissa-audio' and name=p_path
  ) then return false; end if;
  update public.room_audio_objects set deleted_at=now()
    where storage_path=p_path and deleted_at is null and cleanup_started_at is not null;
  return found;
end $$;
revoke all on function public.kissa_mark_audio_deleted(text),public.kissa_abandoned_audio(uuid,int) from public,anon;

-- Permit the owner to roll back a failed registration only.
create function public.kissa_audio_registered(p_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select from public.room_audio_objects where storage_path=p_path);
$$;
revoke all on function public.kissa_audio_registered(text) from public,anon;
grant execute on function public.kissa_audio_registered(text) to authenticated;

drop policy member_reads_room_audio on storage.objects;
create policy member_reads_room_audio on storage.objects for select to authenticated using (
  bucket_id='kissa-audio' and (
    public.kissa_recording_available(public.kissa_audio_room(name),name)
    or public.kissa_can_clean_audio(name)
    -- Rollback must still work if consent changed during registration.
    or (owner=auth.uid()
        and public.kissa_is_member(public.kissa_audio_room(name))
        and not public.kissa_audio_registered(name))
  )
);
create policy host_cleans_abandoned on storage.objects for delete to authenticated
  using (bucket_id='kissa-audio' and public.kissa_can_clean_audio(name));

-- Keep receipts separate from content. A duplicate request must match
-- the same actor, room, operation and payload. No duplicate story text.
create table public.memory_receipts (
  actor uuid not null references auth.users on delete cascade,
  request_id uuid not null,
  room_id uuid not null references public.rooms on delete cascade,
  kind text not null check (kind in ('story','question','answer')),
  record_id uuid,
  primary key (actor, request_id)
);
alter table public.memory_receipts enable row level security;
revoke all on public.memory_receipts from public, anon, authenticated;

create function public.kissa_submit_memory(
  p_room uuid, p_kind text, p_target text, p_text text, p_language text,
  p_request uuid, p_audio_ref text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare receipt public.memory_receipts; result jsonb;
begin
  if not public.kissa_is_member(p_room) then raise exception 'denied' using errcode='42501'; end if;
  if p_kind='answer' and not exists (
    select from room_questions where id=p_target::uuid and room_id=p_room
  ) then raise exception 'question_not_found' using errcode='P0002'; end if;
  insert into memory_receipts(actor,request_id,room_id,kind)
    values(auth.uid(),p_request,p_room,p_kind) on conflict do nothing;
  select * into strict receipt from memory_receipts
    where actor=auth.uid() and request_id=p_request for update;
  if receipt.room_id<>p_room or receipt.kind<>p_kind then
    raise exception 'submission conflict' using errcode='22023';
  end if;
  if receipt.record_id is not null then
    case p_kind
      when 'story' then select to_jsonb(s) into result from room_stories s where id=receipt.record_id;
      when 'question' then select to_jsonb(q) into result from room_questions q where id=receipt.record_id;
      when 'answer' then select to_jsonb(a) into result from room_answers a where id=receipt.record_id;
    end case;
    if result is null or (case when p_kind='answer'
         then (result->>'question_id')::uuid is distinct from p_target::uuid
         else result->>'object_id' is distinct from p_target end)
       or result->>'body' is distinct from btrim(p_text) or result->>'language' is distinct from p_language
       or result->>'audio_ref' is distinct from p_audio_ref then
      raise exception 'submission conflict' using errcode='22023';
    end if;
    return result;
  end if;
  case p_kind
    when 'story' then result:=to_jsonb(kissa_add_story(p_room,p_target,p_text,p_language,p_audio_ref));
    when 'question' then result:=to_jsonb(kissa_add_question(p_room,p_target,p_text,p_language));
    when 'answer' then result:=to_jsonb(kissa_answer_question(p_target::uuid,p_text,p_language));
  end case;
  update memory_receipts set record_id=(result->>'id')::uuid
    where actor=auth.uid() and request_id=p_request;
  return result;
end $$;
revoke all on function public.kissa_submit_memory(uuid,text,text,text,text,uuid,text) from public,anon;
grant execute on function public.kissa_submit_memory(uuid,text,text,text,text,uuid,text) to authenticated;
