# Kissa database: migrations, environment and rollback

Six migrations are checked in. [The test log](../TESTING.md#day-1-live-checks--dec-25) records application of the initial rooms migration and a rollback-based isolation check. Confirm the actual migration history of the target development project before applying pending files. Never replay the original migration on an existing rooms table.

## Migration order

Review these files in order. Only the first has a recorded application on the shared project. The language extension has an isolated PostgreSQL test. Shared application of steps 2–6 remains unverified.

| Order | File | Adds |
|---|---|---|
| 1 | `202612250001_rooms.sql` | `rooms` with owner-only row level security. The original studio table. |
| 2 | `202612251200_membership.sql` | `profiles`, `room_members`, `room_invitations`, `room_proposals`, `room_events`, the membership helper and the room, invite, propose, decide and undo functions. |
| 3 | `202612251400_scene_objects_realtime.sql` | `room_scene_objects` (one row per object ID), `room_events` added to the `supabase_realtime` publication, and `kissa_decide_proposal` with an opt-in object write. |
| 4 | `202612251600_memories.sql` | `room_stories`, `story_translations`, `room_questions`, `room_answers`, with membership-checked writes and contributor-only deletion. |
| 5 | `202612251800_private_audio.sql` | Private `kissa-audio` bucket, `room_audio_consents`, `room_audio_objects`, storage policies and the abandoned-recording cleanup function. |
| 6 | `202612260100_story_languages.sql` | Extends the language checks and guarded functions for stories, questions, replies and captions to 23 language codes. |

**Day 2 blockers before a shared trial**

- In [membership SQL](migrations/202612251200_membership.sql), a join inserts an event at the same revision used by creation or acceptance. The unique room and revision pair would reject that insert. Fix and test the event sequencing in isolation, including simultaneous joins and replay.
- Check membership for pre-existing owners. Test a host, an invited guest and an unrelated account. Run [the rollback-based isolation checks](tests/rooms.sql) against a development database.
- The live reader still uses the asset array. Object writes are optional, and the undo function advances the revision without restoring the previous geometry. Verify a full read, write, reopen and undo cycle before enabling shared editing. See [Nandi’s checklist](../team/NANDI.md#december-26--rooms-invitations-and-shared-approval).

For later audio testing confirm that the storage bucket is private and the consent and playback policies work before enabling uploads.

## Environment variables

Server-side unless marked public. Nothing here is a service-role key, and no route uses one.

| Name | Where | What it does | Default |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | both | Project URL. Absent means the fixture client is the only option. | none |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | both | Publishable (anon) key. Every query carries the caller's own token, so row level security applies. | none |
| `SARVAM_API_KEY` | server | Scene extraction, transcription and captions. Never in browser code. | none |
| `KISSA_FIXTURE_MODE` | server | `1` answers scene extraction offline with the fixture parser. | off |
| `KISSA_SCENE_EVENTS` | server | `1` makes an accepted proposal also write `room_scene_objects`. Leave off while the renderer reads the array. | off |
| `NEXT_PUBLIC_KISSA_REALTIME` | public | `1` opens the `room_events` subscription. Off means polling and refetch only. | off |
| `KISSA_AUDIO` | server | `1` switches on consent, upload and signed playback. Requires the audio migration and the private bucket. | off |

Order to switch things on: migrations, then `KISSA_AUDIO=1` last, because audio is the only feature that writes to storage.

## Rollback

The historical teardown below covers the first five migrations only. It is destructive and has not been validated for the six-file schema. For an existing project, preserve its baseline and use a reviewed restore plan. Disable the optional features before investigating a failed deployment.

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
