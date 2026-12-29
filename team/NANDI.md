# Nandi · Kissa · December 25–29, 2026

**Current handoff** · [Day 5](../DAY-5.md) and [production evidence](../TESTING.md#day-5-release-evidence) supersede the early implementation lists. Shared layouts, invites, decisions, undo and object memories are deployed. Migrations through 13 are applied. #72 and #73 require no further schema change. Access and service capacity were confirmed earlier.

## Paste this into your coding agent

```text
I am Nandi. Read AGENTS.md, HANDOFF.md, CONTRIBUTING.md and team/NANDI.md.
Check git status, current branch, recent commits and actual exports first.
Work on my next unfinished task for the requested day. Respect the paths in my guide.
Publish small typed interfaces and key-free fixtures first. Keep server credentials private.
Do not edit screen components or run migrations on a shared project without approval.
Use a small local fixture when a dependency is missing. Do not invent a live success.
Keep main buildable. No unmerged imports, unrelated formatting or edits in another person's files.
Run focused tests and npm run verify. Report exactly what ran and any blockers.
Return the files changed, how to exercise the feature, the next handoff and an outreach draft.
Never post, deploy, submit forms or change a shared database without explicit authorization.
```

## First session

Read the [story](../KISSA-STORY.md), [current status](../HANDOFF.md) and [page and interface agreements](../CONTRIBUTING.md#how-the-pages-connect). Use Node 24, npm and Chrome. In a fresh clone, run the following once. If resuming, switch to your existing branch and preserve local work.

```sh
git status -sb
git switch main
git pull --ff-only origin main
git switch -c feat/shared-room-persistence
npm ci
npm run dev
```

Work at [127.0.0.1:3000](http://127.0.0.1:3000). With no keys, use fixtures. If keys exist, set `KISSA_FIXTURE_MODE=1` locally for offline work. Keep `.env.local` private. Dates below use IST. Check the tree before creating proposed files. Do not repeat completed Day 1 work.

## Files and page connections

You do not need to create a browser page. Return predictable data and errors to each of these screens. Use the merged paths below. Coordinate changes to the entry adapter with Anshika.

| Screen or interaction | Contract and your files |
|---|---|
| Login, onboarding, settings | `lib/client/kissa.ts` and `lib/server/session.ts` handle session and identity. Anshika’s `lib/i18n/entryClient.ts` handles profile preferences and entry routes. |
| Dashboard and create | `app/api/rooms/route.ts` lists permitted rooms and creates a titled room in a transaction. |
| Invite and join | `app/api/rooms/[roomId]/invites/route.ts` issues links. `app/api/invitations/redeem/route.ts` accepts a token in a POST body. |
| Studio | `app/api/rooms/[roomId]/scene/route.ts`, `app/api/rooms/[roomId]/proposals/`, `lib/realtime/`. Publish snapshots and validate decisions for Shivam. |
| Object panel | `app/api/rooms/[roomId]/memories/`, `lib/storage/`. Scope all Janvi’s reads, writes and playback to the requested room and object. |
| Cross-page data | `lib/contracts/rooms.ts`, `lib/client/kissa.ts`, `lib/client/fixture.ts`. Keep the browser interface separate from server-only implementations. |
| Existing integrations and tests | `app/api/memory/route.ts`, `lib/api.test.ts`, `integration/`, `scripts/live.mjs`, `scripts/synthetic-clip.ps1`, `supabase/`. New tests in `lib/client/` and `e2e/backend.spec.ts`. |

Read Shivam’s scene schema. Ask him for additions. Anshika and Janvi own their forms and client-side validation. Keep the current multipart endpoint compatible and avoid adding another translation or transcription endpoint with a different contract.

## December 25 · Let the other three start immediately

- [x] The initial rooms migration and owner isolation check are recorded in [TESTING.md](../TESTING.md). The team ran 19 live checks including auth configuration, anonymous read denial and Sarvam integrations. Email delivery was confirmed separately.
- [ ] With Anshika, verify an actual browser callback or OTP, reload the session and sign out. Confirm an invalid or expired code cannot create a session. Record your architecture decision in [REVIEW.md](../REVIEW.md).
- [x] Publish [KissaClient](../lib/contracts/rooms.ts), the synchronous [factory](../lib/client/index.ts), sign-in, verification, session observation and logout. Email links return to `/login`. Code entry uses `verifyOtp`. Both paths depend on the same Supabase session listener.
- [x] [Fixture tests](../lib/client/fixture.test.ts) cover empty room creation, room listing, stable object IDs, one-use invitations, revisions and failure paths. Use `getClient("fixture")` for an isolated store with no keys.
- [x] Example for all three teammates with imports from the repository root

```ts
import { getClient } from "./lib/client";
import { FIXTURE_ROOM_ID, FIXTURE_OBJECTS } from "./lib/contracts/rooms";

const client = getClient("fixture");
const tree = await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem);
```

The tree has “Who planted it?” and both beds start empty. Janvi should add the bed-two example in her own test data. See `ErrorCode` in the contract for `invite_used`, `invite_expired`, `denied`, `stale_revision`, `network` and `unavailable`.

**Verified offline.** The [entry adapter](../lib/i18n/entryClient.ts) supplies profile and invitation behavior that the base live client still marks unavailable. Keep the two paths distinct.

## December 26 · Rooms, invitations and shared approval

- [x] Added migration files for profiles, membership, invitations, proposals, events and scene objects. Added the [server routes](../app/api/rooms), membership checks and the [Realtime adapter](../lib/realtime/room.ts). Deployment and end-to-end validation are separate.
- [ ] Check the development database migration history. Preserve the existing rooms table. Backfill existing hosts, verify grants and room access policies, then test the outstanding membership and object migrations in isolation.
- [x] Separate join events from layout revisions in the membership migration. [Migration 8](../supabase/migrations/202612261500_family_integrity.sql) also preserves active roles and refuses revoked membership. [Isolated regression tests](../supabase/tests/family_integrity.sql) cover joins before and after an edit. Shared rollout pending.
- [ ] Verify host-only, 24-hour invitations and explicit guest redemption with Anshika. Test two simultaneous redemptions, replay, expiry, link previews, existing members, revocation and an unrelated third account. Confirm only the intended room is visible.
- [x] Use the versioned [layout endpoint](../app/api/rooms/[roomId]/layout/route.ts) for complete editor snapshots, pending previews, approval, discard and undo. Keep old scene proposals separate. Review the placement trigger before deploying.
- [ ] Repeat [the two-device trial](SHIVAM.md#two-device-check--dec-26) after migrations 8 and 9. Check both IDs and transforms after approval, a move and undo using the updated family script. Verify abandoned guest upload cleanup, consent withdrawal and signed URL expiry with synthetic audio before enabling storage.
- [ ] Enable Realtime in a development environment after access and snapshot checks. Refetch after a revision gap, clean up on logout or revocation and test reconnect. Use [the family script](../scripts/family-test.mjs) with two test accounts. Its self-check only exercises a stand-in server. All nine steps exited cleanly on Windows with Node 24.22.3. Node 24.15.0 and 24.14.1 reported all steps passed and then hit a libuv assertion during shutdown.

**Pass** when a second user can join once, read the same confirmed revision and reopen the room. An unrelated account gets no scene or event data. Record failures even if the happy path works.

## December 27 · Make stories and conversation durable

- [x] Added the memory schema, story, question and reply routes and versioned caption cache.
- [ ] Apply the required migrations in development and verify room membership, object identity and original text retention with separate users.
- [ ] Exercise the existing memory client with Janvi. Verify stable IDs, contributor deletion, retry deduplication, object-specific refresh and missing-object handling after reconnect.
- [ ] Extend the existing Sarvam route with a versioned path for context, selected IDs and clarification. Continue returning the current response shape to old clients. Validate outputs, time out failed requests and enforce session, membership, body limits and per-user usage budgets before public deployment.
- [ ] Coordinate language codes with Anshika. Generate catalogue candidates into a private staging location for her review. Never write directly into her message files. Use fictional samples and record provider usage without recording transcripts.

**Pass** when a saved answer survives reconnect and stays private to its room. Invalid AI output must leave the scene unchanged.

## December 28 · Privacy and failure testing

- [x] Added consent, private upload, signed playback and cleanup code behind the audio flag.
- [x] [Production checks](../TESTING.md#production-verification) covered the private bucket, withdrawal, 60-second link expiry, contributor deletion and abandoned guest upload cleanup. [Janvi’s two-phone session](../tests/usability/2026-12-28-family-session.md) confirmed the player disappeared while text remained.
- [x] [Five SQL suites](../TESTING.md#day-4-public-device-check) passed in isolation. Revocation, invite replay, unauthorized deletion and [mocked HTTP 429 handling](../lib/memoryTools.test.ts) have evidence.
- [ ] Check two simultaneous approvals of one proposal against the same revision. Report any remaining blockers and record the [access decision](../REVIEW.md#decision-for-nandi--pending).
- [x] [#63](https://github.com/Shivamsinghmer/kissa/pull/63) reports WAV responses for 11 languages and a browser fallback for unsupported narration. [The merged run](../TESTING.md#day-4-release-evidence) includes route tests.

## December 29 · Validate production readiness

- [x] Server-side duration validation and localized scene notices from [#72](https://github.com/Shivamsinghmer/kissa/pull/72) and [#73](https://github.com/Shivamsinghmer/kissa/pull/73) are live. The single-account return passed. Storage cleanup and two-phone withdrawal evidence are recorded above.
- [ ] With Shivam, approve the same proposal concurrently from two clients at the same revision. Confirm one commit, compare IDs and revisions after reload and check interrupted-save recovery before retrying.
- [ ] Finish the [permission review](../REVIEW.md). Check host invitations, member decisions and undo, contributor deletion, simultaneous invite redemption, invalid or expired codes, revocation and reconnect. Reuse valid evidence and flag any missing cases.
- [ ] Verify environment names, migration order and rollback against [the runbook](../supabase/README.md). Do not replay migrations. Report blockers and the tested SHA by noon.
- [ ] Confirm live versus practice indicators and repeat sign-in, permissions and reopening on the agreed build at 13:00. Stay available through submission.

**If time runs short**, keep private access, expiring invitations, approval transactions and durable text. Postpone optional products.

## Before sharing a change

Run `npx vitest run lib/api.test.ts lib/client` once the test exists, then `npm run verify` with port 3189 free. Record which checks used fake data. Follow [the branch steps](../CONTRIBUTING.md#from-branch-to-review) to stage only your paths, review the diff and open a small PR. Run `npm run outreach` after commits. Log notes in your PR or this file. Send shared tracker changes to Shivam.

At 13:00 IST tell Shivam, Anshika and Janvi which exports are ready and what is missing. At 20:00 IST demonstrate the joined path. If blocked, show the local fixture and the exact contract you still need.

```text
Nandi · date · branch / commit
Working user action and route:
Files and exports changed:
Checks passed / failed / skipped:
Fixture or live evidence:
Dependency needed from whom:
Next safe change:
X draft or existing post covering this work, project update needed:
```

## Day 2 note · object IDs, events and the switch

The [room reader](../components/studio/room/useRoom.ts) currently reconstructs positions from the legacy scene. The event and object migrations are in Git. The object write path is guarded by `KISSA_SCENE_EVENTS=1`.

Keep object writes off until the confirmed read and undo paths agree. The typed [scene contract](../lib/contracts/scene.ts) is on main. Test migration of legacy layouts and retain a rollback path before retiring the array.

Realtime is also behind a flag (`NEXT_PUBLIC_KISSA_REALTIME=1`). The channel only listens to `room_events`, the one table published to `supabase_realtime`; member-only RLS applies to it, so a non-member receives nothing. A revision gap still needs a fresh snapshot, and none of this is verified against a live project yet.

## Day 3 note · stories, questions and captions

Stories, questions, answers and cached captions are written: `supabase/migrations/202612251600_memories.sql`, the memories and caption routes, the per-object actions route, and the live client methods behind them. The original text is stored once and each caption is a separate row keyed by story, version and language, so a translation never replaces what a relative actually said.

Only the original rooms migration has recorded application evidence on the shared project. Check [migration order and status](../supabase/README.md#migration-order) before applying anything. Janvi can develop against the fixture now. Verify the 23-language constraints before claiming multilingual cloud storage.

Two decisions worth knowing. Deleting a memory is the contributor's own act; a host cannot delete a relative's words. And while `room_scene_objects` is empty the server cannot check an object ID, so the actions route reports `checkedAgainst: "legacy_scene"` instead of claiming the ID was verified.

## Day 4 note · private audio in production

The shared deployment enables private audio. [Migration 5](../supabase/migrations/202612251800_private_audio.sql) creates the private `kissa-audio` bucket, `room_audio_consents`, `room_audio_objects` and room-scoped storage policies. Contributors must consent before uploading. Withdrawal marks their recording metadata unavailable for new playback requests.

Everything sits behind `KISSA_AUDIO=1`. Without it the audio routes answer "unavailable", so a deployment that has not applied the migration refuses instead of pretending to save a voice. Cleanup for recordings uploaded and never attached to a story is a host-only route, `POST /api/rooms/[roomId]/audio/cleanup`, and it removes the blob before marking the row gone.

The [shared database](../supabase/README.md#migration-order) has 11 migrations. Do not replay them. Withdrawal prevents issuing new links. A previously issued link can still work for up to 60 seconds. Physical deletion is separate.

## Dec 29 · Shared release evidence

[Supabase changes](../supabase/README.md#recording-cleanup) are installed. [Live checks](../TESTING.md#release-verification) covered the owner and guest boundary, stale simultaneous approval, undo and exact-file cleanup. Review the batch interruption case before sign-off. No manual review is inferred.
