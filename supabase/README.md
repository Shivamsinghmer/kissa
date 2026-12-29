# Kissa database: migrations, environment and rollback

The shared Kissa project uses the dated SQL files listed below as of Dec 29. See [the first eleven](../TESTING.md#day-4-public-device-check) and [the larger-home rollout](#larger-homes). The first seven were applied via the SQL Editor. Migrations 8 and 9 were applied together from the merged commit `814a9aa` using the Supabase CLI SQL command. This database has no CLI migration ledger. Check the schema before applying later changes. Do not replay the existing files.

## Owner-only place deletion

The independent [delete place function](migrations/202612290200_delete_place.sql) runs after floor arrangement independently of room removal. [The rollback test](tests/delete_place.sql) checks the anonymous role, an invited guest, stale revisions, a repeated request, the cascade and a control place. It passed in isolation and during a rollback trial on the shared project. The encrypted pre-change data snapshot was verified locally. A post-install comparison found no changes to existing place records.

To disable this action, remove the UI and run `drop function public.kissa_delete_place(uuid,bigint);`. This only removes the capability. It does not restore deleted places. The function blocks deletion if the room has files in private Storage.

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
| 8 | `202612261500_family_integrity.sql` | Preserve active membership on join, reject withdrawn members, check recording access, scope cleanup and deduplicate story, question and reply submissions. |
| 9 | `202612261510_layout_geometry.sql` | Validate confirmed and pending footprints, openings and clearance on write. No backfill. |
| 10 | `202612270100_named_markers.sql` | Named markers with stable object identity. |
| 11 | `202612280100_family_homes.sql` | Shared family layouts and object targets across rooms and floors. |
| 12 | [`202612280200_home_sections.sql`](migrations/202612280200_home_sections.sql) | Replace the editor and geometry functions to allow additional rooms and objects in separate sections. |
| 13 | [`202612280300_floor_arrangement.sql`](migrations/202612280300_floor_arrangement.sql) | Extend the existing editor function with room order and furniture coordinates. |
| 14 | [Room removal](migrations/202612290100_room_removal.sql) | Preview and protect remembered rooms during approval. |
| 15 | [Whole place](migrations/202612290200_delete_place.sql) | Owner only, revision checked, refuses remaining files. |
| 16 | [Recording cleanup](migrations/202612290300_place_audio_cleanup.sql) | Separate owner confirmation for private recordings. |
| 17 | [Review fixes](migrations/202612290400_removal_guards.sql) | Prioritize original wings for keepsakes and serialize audio insertion with place deletion. |

### Recording cleanup

Apply file 17 after the three preceding removal files. It preserves the original insert policy and adds a restrictive one. An authorized insert holds a key-share lock on the place until commit. The owner’s deletion waits and rechecks files, or the insert sees no place and fails. Run [the guard test](tests/removal_guards.sql) on an isolated copy. To roll back the guard only, stop deletion first, drop policy `serialize_place_audio_insert` on `storage.objects`, then drop `public.kissa_lock_audio_upload(text)` and restore just the prior `kissa_check_room_removal` definition. Avoid replaying the trigger creation.

The [tests](tests/place_audio_cleanup.sql) cover confirmation, ownership, revision, path and expiry. Kissa reserves only the current place’s exact files for five minutes. The Storage policies allow batch removal only. They grant no additional download or listing permission. The UI removes up to 100 files per request, then requests whole-place deletion under the original revision. Storage and Postgres cannot commit atomically. An interruption can leave a place with missing recordings. Reopen the place list and retry after checking its state.

To disable new removals, disable the UI, drop both place_audio_removal policies on storage.objects, then remove the two functions and the reservation table in reverse dependency order. This cannot restore recordings. Keep the original file guard on whole-place deletion.

### Room removal review

Migration 14 and its [rollback test](tests/room_removal.sql) passed in isolation and the shared project now runs the updated editor. The new editor response advertises `removalVersion: 1`. Earlier clients and databases can still read the original layout format.

Review against migration 13. The proposal preserves floor IDs and marker labels, allows omission of a room set and its matching keepsakes, and checks stories and questions when sharing and accepting. The room row lock also covers incoming story and question inserts. Keep the room aliases and keepsake list aligned with `homeFeatures.ts`, `household.ts` and `catalogue.ts`. Existing history and undo semantics are unchanged.

Run the local rollback test on an isolated database. Check the two insert triggers, furniture IDs after a swap, rejection of unrelated deletions and the late-question case. Before any shared rollout, obtain owner approval, verify a restorable backup and check pending previews. For a transaction trial, roll back before committing and compare the original editor definition and permissions. After deployment, review in-flight removal proposals before reverting the editor to migration 13 and removing the two new triggers and helper functions.

### Floor arrangement

Migration 13 was applied on Dec 28 after all seven SQL suites passed in isolation. A restorable encrypted snapshot, the original function and its permissions were checked. The [rollback trial](tests/floor_arrangement.sql) exercised a member approving another member’s room swap, the bed’s original story target, undo and invalid input. The trial was rolled back. All eight stored layouts and the function permissions were checked after committing the replacement. No rows needed conversion.

Before rolling back, check current layouts, history and pending proposals for `arrangement`. The old validator cannot write those layouts. Preserve a verified backup and prefer a forward fix if any have been saved.

### Larger homes

Migration 12 was applied to the shared Kissa database on Dec 28. Verified an encrypted snapshot, rehearsed the two-function restore and rolled back fictional changes before committing only the functions. Permissions and all eight stored layouts, pending previews and histories matched after commit.

The first section retains the original layout. Additional markers may specify a positive integer `section`. Each section reuses floor dimensions and validates collisions independently. The editor still checks membership, IDs, object types, revisions and a 1 MiB serialized layout budget. There is no four-marker or 18-entry ceiling. The existing structure and furniture types retain their original identities. Extra copies use markers.

Run [the rollback test](tests/home_sections.sql) with fictional accounts after the previous migrations. It covers 210 objects, approval by a second member, a story on the last object, undo, read denial and malformed proposals. For a shared project, preserve the previous function definitions, permissions and layouts including pending changes and history first. Check that all three layout states pass geometry validation before committing.

Deploy a section-aware client before sharing expanded homes with older clients. Older parsers can reject larger layouts. If reverting, pause writes and check saved, pending and historical layouts for compatibility before restoring previous functions. Keep expanded layouts intact and use a compatible client to recover them.

## Preflight for existing layouts

Before applying migration 9, pause shared editing and take a restorable snapshot. As the database owner, run migration 9 inside a transaction on a development copy. Run this query before rolling back the trial. Keep results private.

```sql
select room_id, revision,
  not public.kissa_geometry_valid(objects) as invalid_confirmed,
  not public.kissa_geometry_valid(pending->'objects') as invalid_pending,
  exists(select from jsonb_array_elements(history) h(obj)
    where not public.kissa_geometry_valid(h.obj)) as invalid_undo
from public.room_layouts
where not public.kissa_geometry_valid(objects)
   or not public.kissa_geometry_valid(pending->'objects')
   or exists(select from jsonb_array_elements(history) h(obj)
     where not public.kissa_geometry_valid(h.obj));
```

Rehearse each affected room on the copy before the shared rollout. With the trigger installed, use the member editor RPC to discard a bad pending ID, share corrected positions against the current revision and accept the corrected preview. The trigger permits an unchanged confirmed layout during discard and share. It checks every new preview, acceptance and undo. Keep existing object IDs, room members, story links and the revision sequence. A repair may move a bad layout into undo history. For flagged history entries, have the owner review corrected placements on the copy, then replace just the affected snapshots under a row lock in a maintenance transaction with editing paused. Preserve their order, IDs and lengths. Never clear the history to bypass validation. Rerun the query, compare room and object IDs and test undo on a disposable copy. Roll back on any mismatch. Resume editing only after preflight returns no rows on the repaired data.

## Shared trial

Run [family integrity](tests/family_integrity.sql) and [the room journey](../docs/review/shivam/room-journey.sql) after migration 9 in an isolated database. Both roll back. The geometry trigger is included in 9. Skip the previous review copy.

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
| `NEXT_PUBLIC_KISSA_SHARED_LAYOUTS` | both | Set to `1` at build and runtime after migration 9 and review for the versioned editor. | off |
| `KISSA_SCENE_EVENTS` | server | `1` makes an accepted proposal also write `room_scene_objects`. Leave off while the renderer reads the array. | off |
| `NEXT_PUBLIC_KISSA_REALTIME` | public | `1` opens the `room_events` subscription. Off means polling and refetch only. | off |
| `KISSA_AUDIO` | server | `1` switches on consent, upload and signed playback. Requires the audio migration and the private bucket. | off |

Keep `KISSA_AUDIO` off until testing with fictional recordings in development. Check that only a matching, consented recording can receive a signed URL. Withdrawal blocks new links even after re-consent. A URL already issued can still work for up to 60 seconds. Verify expiry and confirm that cleanup removes a guest's unattached file older than 24 hours, leaves attached files intact and reports partial removal. The cleanup RPC reserves old unattached recordings under a row lock. A partial removal leaves those files reserved for retry. Only the uploader can attach a matching room and object before reservation. Host acknowledgement requires the Storage object to be gone. Withdrawal marks metadata deleted. It does not purge stored bytes.

## Rollback

The historical teardown below covers the first five migrations only. It is destructive and has not been validated for the nine-file schema. For an existing project, preserve its baseline and use a reviewed restore plan. Disable the optional features before investigating a failed deployment.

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

The [earlier two-device trial](../team/SHIVAM.md#two-device-check--dec-26) covered separate email sessions, invite redemption and replay, preview, approval, reload and undo before migrations 8 and 9.

### December 26 production rollout

The encrypted backup covered existing layouts, stories, recording metadata, function definitions, grants and Storage policies. Both prior layouts passed a preflight on an isolated copy. A transactional rehearsal rolled back cleanly before the live commit. The two original layouts, revisions, history and one pending preview matched the backup after rollout. The audio bucket remains private.

The production server has `KISSA_AUDIO=1`. Only enable it on another environment after repeating the [live checks](../TESTING.md#production-verification). To suspend the API, turn off the flag and redeploy that environment. Existing signed links expire separately. The [Dec 28 phone session](../tests/usability/2026-12-28-family-session.md) verified the recording, consent and playback controls. Keep test identities and recording links out of public evidence.

## Failed checks so far

Both failures were the same mistake, and both are worth remembering because the pattern will recur: a test that asserted a feature was unimplemented kept failing once the feature landed.

| Run | Failed | Cause | Fix |
|---|---|---|---|
| PR #5 first run | `lib/client/live.test.ts` expected `unavailable` | `getMemories` was implemented, so it correctly asked for a session instead | Test now lists only genuinely unimplemented calls and asserts memories need a session |
| PR #6 first run | same test, `uploadRecording` | Audio upload was implemented in the same PR | Test updated to assert memories, playback and upload all require a session |
