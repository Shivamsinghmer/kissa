-- Stories, questions, answers and cached captions, per room object.
--
-- Additive on top of 202612251400: rooms.scene, room_events and the scene
-- contract are untouched. Reads go through RLS, writes go through
-- membership-checked functions, so a revoked guest cannot write even with a
-- stale session token. Original text is stored once in room_stories; a
-- caption is a separate row keyed by story, version and language, so a
-- translation never overwrites what the family actually said.

create table public.room_stories (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms on delete cascade,
  object_id text not null,
  author_id uuid not null references auth.users on delete cascade,
  body text not null,
  language text not null check (language in ('en','hi')),
  audio_ref text,
  version int not null default 1,
  created_at timestamptz not null default now()
);

create table public.story_translations (
  story_id uuid not null references public.room_stories on delete cascade,
  version int not null,
  language text not null check (language in ('en','hi')),
  body text not null,
  provider text not null default 'sarvam',
  created_at timestamptz not null default now(),
  primary key (story_id, version, language)
);

create table public.room_questions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms on delete cascade,
  object_id text not null,
  author_id uuid not null references auth.users on delete cascade,
  body text not null,
  language text not null check (language in ('en','hi')),
  created_at timestamptz not null default now()
);

create table public.room_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.room_questions on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  body text not null,
  language text not null check (language in ('en','hi')),
  created_at timestamptz not null default now()
);

create index room_stories_object_idx on public.room_stories (room_id, object_id, created_at);
create index room_questions_object_idx on public.room_questions (room_id, object_id, created_at);
create index room_answers_question_idx on public.room_answers (question_id, created_at);

alter table public.room_stories enable row level security;
alter table public.story_translations enable row level security;
alter table public.room_questions enable row level security;
alter table public.room_answers enable row level security;

revoke all on public.room_stories, public.story_translations,
  public.room_questions, public.room_answers from anon, authenticated;
grant select on public.room_stories, public.story_translations,
  public.room_questions, public.room_answers to authenticated;

create policy member_reads_stories on public.room_stories for select to authenticated
  using (public.kissa_is_member(room_id));
create policy member_reads_captions on public.story_translations for select to authenticated
  using (exists (
    select 1 from public.room_stories s
    where s.id = story_id and public.kissa_is_member(s.room_id)
  ));
create policy member_reads_questions on public.room_questions for select to authenticated
  using (public.kissa_is_member(room_id));
create policy member_reads_answers on public.room_answers for select to authenticated
  using (exists (
    select 1 from public.room_questions q
    where q.id = question_id and public.kissa_is_member(q.room_id)
  ));

-- Object IDs are durable, so a memory can point at one. While the object table
-- is still empty (KISSA_SCENE_EVENTS off, legacy array scene), any sane id is
-- accepted; once objects exist, the id has to be one of them.
create or replace function public.kissa_object_ok(p_room uuid, p_object text)
returns boolean language sql stable security definer set search_path = public as $$
  select length(btrim(coalesce(p_object, ''))) between 1 and 64
     and (
       not exists (select 1 from room_scene_objects o where o.room_id = p_room)
       or exists (
         select 1 from room_scene_objects o
         where o.room_id = p_room and o.object_id = btrim(p_object)
       )
     );
$$;

revoke all on function public.kissa_object_ok(uuid, text) from anon, authenticated;

create or replace function public.kissa_add_story(
  p_room uuid,
  p_object text,
  p_text text,
  p_language text,
  p_audio_ref text default null
)
returns public.room_stories language plpgsql security definer set search_path = public as $$
declare s public.room_stories;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not kissa_is_member(p_room) then raise exception 'denied' using errcode = '42501'; end if;
  if length(btrim(coalesce(p_text, ''))) < 1 or length(btrim(p_text)) > 2000 then
    raise exception 'story must be 1 to 2000 characters' using errcode = '22023';
  end if;
  if p_language not in ('en','hi') then
    raise exception 'language must be en or hi' using errcode = '22023';
  end if;
  if p_audio_ref is not null and length(p_audio_ref) > 512 then
    raise exception 'audio reference is too long' using errcode = '22023';
  end if;
  if not kissa_object_ok(p_room, p_object) then
    raise exception 'object_not_found' using errcode = 'P0002';
  end if;
  insert into room_stories (room_id, object_id, author_id, body, language, audio_ref)
    values (p_room, btrim(p_object), auth.uid(), btrim(p_text), p_language, p_audio_ref)
    returning * into s;
  return s;
end $$;

-- The contributor deletes their own memory; a host cannot delete a relative's
-- words. Cached captions go with the story through the foreign key.
create or replace function public.kissa_delete_story(p_story uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare s public.room_stories;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into s from room_stories where id = p_story for update;
  if s.id is null then raise exception 'story_not_found' using errcode = 'P0002'; end if;
  if s.author_id <> auth.uid() then raise exception 'denied' using errcode = '42501'; end if;
  delete from room_stories where id = s.id;
  return true;
end $$;

create or replace function public.kissa_add_question(
  p_room uuid,
  p_object text,
  p_text text,
  p_language text
)
returns public.room_questions language plpgsql security definer set search_path = public as $$
declare q public.room_questions;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not kissa_is_member(p_room) then raise exception 'denied' using errcode = '42501'; end if;
  if length(btrim(coalesce(p_text, ''))) < 1 or length(btrim(p_text)) > 300 then
    raise exception 'question must be 1 to 300 characters' using errcode = '22023';
  end if;
  if p_language not in ('en','hi') then
    raise exception 'language must be en or hi' using errcode = '22023';
  end if;
  if not kissa_object_ok(p_room, p_object) then
    raise exception 'object_not_found' using errcode = 'P0002';
  end if;
  insert into room_questions (room_id, object_id, author_id, body, language)
    values (p_room, btrim(p_object), auth.uid(), btrim(p_text), p_language)
    returning * into q;
  return q;
end $$;

create or replace function public.kissa_answer_question(
  p_question uuid,
  p_text text,
  p_language text
)
returns public.room_answers language plpgsql security definer set search_path = public as $$
declare q public.room_questions; a public.room_answers;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into q from room_questions where id = p_question;
  if q.id is null then raise exception 'question_not_found' using errcode = 'P0002'; end if;
  if not kissa_is_member(q.room_id) then raise exception 'denied' using errcode = '42501'; end if;
  if length(btrim(coalesce(p_text, ''))) < 1 or length(btrim(p_text)) > 1000 then
    raise exception 'answer must be 1 to 1000 characters' using errcode = '22023';
  end if;
  if p_language not in ('en','hi') then
    raise exception 'language must be en or hi' using errcode = '22023';
  end if;
  insert into room_answers (question_id, author_id, body, language)
    values (q.id, auth.uid(), btrim(p_text), p_language)
    returning * into a;
  return a;
end $$;

-- Captions are cached per story version, so an unchanged story costs no
-- provider call and an edited one gets a fresh row instead of a stale caption.
create or replace function public.kissa_remember_caption(
  p_story uuid,
  p_language text,
  p_body text
)
returns public.story_translations language plpgsql security definer set search_path = public as $$
declare s public.room_stories; t public.story_translations;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into s from room_stories where id = p_story;
  if s.id is null then raise exception 'story_not_found' using errcode = 'P0002'; end if;
  if not kissa_is_member(s.room_id) then raise exception 'denied' using errcode = '42501'; end if;
  if p_language not in ('en','hi') then
    raise exception 'language must be en or hi' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_body, ''))) < 1 or length(p_body) > 2000 then
    raise exception 'caption must be 1 to 2000 characters' using errcode = '22023';
  end if;
  insert into story_translations (story_id, version, language, body)
    values (s.id, s.version, p_language, btrim(p_body))
    on conflict (story_id, version, language) do nothing;
  select * into t from story_translations
    where story_id = s.id and version = s.version and language = p_language;
  return t;
end $$;

grant execute on function public.kissa_add_story(uuid, text, text, text, text) to authenticated;
grant execute on function public.kissa_delete_story(uuid) to authenticated;
grant execute on function public.kissa_add_question(uuid, text, text, text) to authenticated;
grant execute on function public.kissa_answer_question(uuid, text, text) to authenticated;
grant execute on function public.kissa_remember_caption(uuid, text, text) to authenticated;
