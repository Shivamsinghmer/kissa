# Kissa database: migrations, environment and rollback

Seven migrations are checked in. The shared development database already has all seven. The SQL Editor applied these changes without a CLI migration ledger. Check the schema before running any migration. Never replay them on an existing installation.

## Migration order

For an empty development project, apply these files in timestamp order.

| Order | File | Adds |
|---|---|---|
| 1 | `202612250001_rooms.sql` | `rooms` with owner-only row level security. The original studio table. |
| 2 | `202612251200_membership.sql` | `profiles`, `room_members`, `room_invitations`, `room_proposals`, `room_events`, the membership helper and the room, invite, propose, decide and undo functions. |
| 3 | `202612251400_scene_objects_realtime.sql` | `room_scene_objects` (one row per object ID), `room_events` added to the `supabase_realtime` publication, and `kissa_decide_proposal` with an opt-in object write. |
| 4 | `202612251600_memories.sql` | `room_stories`, `story_translations`, `room_questions`, `room_answers`, with membership-checked writes and contributor-only deletion. |
| 5 | `202612251800_private_audio.sql` | Private `kissa-audio` bucket, `room_audio_consents`, `room_audio_objects`, storage policies and the abandoned-recording cleanup function. |
| 6 | `202612260100_story_languages.sql` | Extends the language checks and guarded functions for stories, questions, replies and captions to 23 language codes. |
| 7 | `202612261300_editor_layouts.sql` | Complete layouts, pending preview, bounded undo, revision guard and proposal events. |

## Shared trial

Run [room isolation](tests/rooms.sql) and [editor integration](tests/editor_layouts.sql) on development only. Both scripts roll back. The second exercises guest membership, single-use joins, access denials, competing previews, decisions, revision checks and undo. It passed on the shared database on Dec 26.

The versioned endpoint calls `kissa_editor` with the signed-in user's token. Any active member can propose, decide or undo. The editor serializes changes per room and retains up to 31 previous layouts. Only empty new rooms or rooms with a versioned layout can be edited. Existing legacy rooms remain read-only. Leave the public build flag off until review and a complete device test. To disable editor writes from the app, turn off the flag and rebuild. This leaves the database function and its grants in place.

The audio bucket is private. Consent, upload and playback need separate verification.

## Environment variables

Server-side unless marked public. Nothing here is a service-role key, and no route uses one.

| Name | Where | What it does | Default |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | both | Project URL. Absent means the fixture client is the only option. | none |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | both | Publishable (anon) key. Every query carries the caller's own token, so row level security applies. | none |
| `SARVAM_API_KEY` | server | Scene extraction, transcription and captions. Never in browser code. | none |
| `KISSA_FIXTURE_MODE` | server | `1` answers scene extraction offline with the fixture parser. | off |
| `NEXT_PUBLIC_KISSA_SHARED_LAYOUTS` | both | Set to `1` at build and runtime after migration 7 for the versioned editor. | off |
| `KISSA_SCENE_EVENTS` | server | `1` makes an accepted proposal also write `room_scene_objects`. Leave off while the renderer reads the array. | off |
| `NEXT_PUBLIC_KISSA_REALTIME` | public | `1` opens the `room_events` subscription. Off means polling and refetch only. | off |
| `KISSA_AUDIO` | server | `1` switches on consent, upload and signed playback. Requires the audio migration and the private bucket. | off |

Order to switch things on: migrations, then `KISSA_AUDIO=1` last, because audio is the only feature that writes to storage.

## Rollback

The historical teardown below covers the first five migrations only. It is destructive and has not been validated for the seven-file schema. For an existing project, preserve its baseline and use a reviewed restore plan. Disable the optional features before investigating a failed deployment.

```sql
-- 5
drop function if exists public.kissa_abandoned_audio(uuid, int);
drop function if exists public.kissa_register_audio(uuid, text, text, text, int);
drop function if exists public.kissa_set_audio_consent(uuid, boolean);
drop table if exists public.room_audio_objects, public.room_audio_consents;
delete from storage.buckets where id = 'kissa-audio';
-- 4
drop table if exists public.room_answers, public.room_questions, public.story_translations, public.room_stories;
-- 3
drop function if exists public.kissa_decide_proposal(uuid, text, boolean);
drop table if exists public.room_scene_objects;
alter publication supabase_realtime drop table public.room_events;
-- 2
drop function if exists public.kissa_undo(uuid, bigint), public.kissa_decide_proposal(uuid, text),
  public.kissa_propose(uuid, bigint, jsonb), public.kissa_redeem_invite(text),
  public.kissa_create_invite(uuid, text, int), public.kissa_create_room(text),
  public.kissa_is_member(uuid);
drop table if exists public.room_events, public.room_proposals, public.room_invitations,
  public.room_members, public.profiles;
-- 1 (only if the studio itself is going away)
drop table if exists public.rooms;
```

Dropping tables loses their rows. Rooms, members, stories and questions are the only data that cannot be reconstructed from the repo, so export them first if they matter:

```sql
copy (select * from public.rooms) to stdout with (format csv, header true);
```

Run the same `copy` for `room_members`, `room_stories`, `room_questions` and `room_answers` before a rollback.

## What is verified and what is not

[Main verification](https://github.com/Shivamsinghmer/kissa/actions/runs/51830858706) covers client and server logic with fixtures. The separate 19 live checks included Supabase email configuration and anonymous room read denial. The owner isolation check is documented in [TESTING.md](../TESTING.md).

Still awaiting evidence from the shared development project

- Real OTP or link completion, session restoration, active membership and the post-migration room routes.
- Two-browser join, one-time invite redemption, stale-revision refusal and reopening a room are unproven against a live project.
- Realtime has never received a live event.
- No recording has been stored, no signed playback link has been minted, and no storage policy has been exercised.
- Caption caching has only been proven against a fake store and a fake provider.

A deploy is not "done" on the strength of CI. The four room flows have to be clicked through on the deployed preview, and this file should be corrected the moment one of them fails.

## Failed checks so far

Both failures were the same mistake, and both are worth remembering because the pattern will recur: a test that asserted a feature was unimplemented kept failing once the feature landed.

| Run | Failed | Cause | Fix |
|---|---|---|---|
| PR #5 first run | `lib/client/live.test.ts` expected `unavailable` | `getMemories` was implemented, so it correctly asked for a session instead | Test now lists only genuinely unimplemented calls and asserts memories need a session |
| PR #6 first run | same test, `uploadRecording` | Audio upload was implemented in the same PR | Test updated to assert memories, playback and upload all require a session |
