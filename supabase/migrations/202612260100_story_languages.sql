-- Expand the previous two-language constraints and the four guarded RPCs.
alter table public.room_stories drop constraint room_stories_language_check,
 add constraint room_stories_language_check check (language in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur'));
alter table public.room_questions drop constraint room_questions_language_check,
 add constraint room_questions_language_check check (language in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur'));
alter table public.room_answers drop constraint room_answers_language_check,
 add constraint room_answers_language_check check (language in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur'));
alter table public.story_translations drop constraint story_translations_language_check,
 add constraint story_translations_language_check check (language in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur'));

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
  if p_language not in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur') then
    raise exception 'unsupported story language' using errcode = '22023';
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
  if p_language not in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur') then
    raise exception 'unsupported story language' using errcode = '22023';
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
  if p_language not in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur') then
    raise exception 'unsupported story language' using errcode = '22023';
  end if;
  insert into room_answers (question_id, author_id, body, language)
    values (q.id, auth.uid(), btrim(p_text), p_language)
    returning * into a;
  return a;
end $$;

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
  if p_language not in ('as','bn','brx','doi','en','gu','hi','kn','kok','ks','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur') then
    raise exception 'unsupported story language' using errcode = '22023';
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
