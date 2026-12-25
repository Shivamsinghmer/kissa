# Nandi · Kissa · December 25–29, 2026

**First outcome.** Give everyone the same typed client and a working fixture implementation. Two devices should eventually open one private room, agree on a change and see the same saved revision.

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
git switch -c feat/backend-contracts
npm ci
npm run dev
```

Work at [127.0.0.1:3000](http://127.0.0.1:3000). With no keys, use fixtures. If keys exist, set `KISSA_FIXTURE_MODE=1` locally for offline work. Keep `.env.local` private. Dates below use IST. Check the tree before creating proposed files. Do not repeat completed Day 1 work.

## Files and page connections

You do not need to create a browser page. Return predictable data and errors to each of these screens. The paths in the right column are your proposed files.

| Screen or interaction | Contract and your files |
|---|---|
| Login, onboarding, settings | `lib/supabase/browser.ts`, `lib/supabase/server.ts`, `lib/auth/`, `app/api/profile/route.ts`. Expose email request, verification, session changes, sign-out and preference reads/writes. Anshika edits `app/login.tsx`. |
| Dashboard and create | `app/api/rooms/route.ts` lists permitted rooms and creates a titled room in a transaction. |
| Invite and join | `app/api/rooms/[roomId]/invites/route.ts` issues links. `app/api/invitations/redeem/route.ts` accepts a token in a POST body. |
| Studio | `app/api/rooms/[roomId]/scene/route.ts`, `app/api/rooms/[roomId]/proposals/`, `lib/realtime/`. Publish snapshots and validate decisions for Shivam. |
| Object panel | `app/api/rooms/[roomId]/memories/`, `lib/storage/`. Scope all Janvi’s reads, writes and playback to the requested room and object. |
| Cross-page data | `lib/contracts/rooms.ts`, `lib/client/kissa.ts`, `lib/client/fixture.ts`. Keep the browser interface separate from server-only implementations. |
| Existing integrations and tests | `app/api/memory/route.ts`, `lib/api.test.ts`, `integration/`, `scripts/live.mjs`, `scripts/synthetic-clip.ps1`, `supabase/`. New tests in `lib/client/` and `e2e/backend.spec.ts`. |

Read Shivam’s scene schema. Ask him for additions. Anshika and Janvi own their forms and client-side validation. Keep the current multipart endpoint compatible and avoid adding another translation or transcription endpoint with a different contract.

## December 25 · Let the other three start immediately

- [ ] Review the existing email login and the applied `202612250001_rooms.sql`. It permits authenticated non-anonymous creation and owner reads. There are no shared rooms yet. Do not rerun or rewrite that migration. The seven opt-in live checks passed already. A real email callback remains to be verified with the participant.
- [ ] Publish `KissaClient` and the methods in [the common contract](../CONTRIBUTING.md#proposed-client-calls). Keep the client factory synchronous. Use `getClient("fixture")` without keys. Never create a Supabase client during fixture imports. Add `requestSignIn(email)`, `verifyCode(email,code)`, `signOut()` and a session observer that returns cleanup. Explain how a magic-link callback and code verification reach the same application session.
- [ ] Support a blank room and a seeded test room with `neem-1`, `bed-1`, `bed-2`. Return a question on the tree, none on the beds. Exercise loading, expired invite, denied, stale and network failures deterministically. Keep test objects isolated between tests. Return explicit unavailable errors for incomplete live methods.
- [ ] Send the import paths, a one-call example and error codes to all three people. If the scene type has not landed, merge auth, profile and room summaries first. Add the scene import after Shivam’s PR. Keep credentials out of samples.

**Pass** when one fixture client can create an empty room, list it and look up objects by ID offline. Demonstrate what is still fake.

## December 26 · Rooms, invitations and shared approval

- [ ] Add timestamped migrations for preferences, membership, invitations, proposals and events. Include active membership and revocation, unique room/user pairs, revision constraints and essential indexes. Backfill existing owners safely. Update policies and grants together. Test against an isolated development project before requesting a shared migration.
- [ ] Verify identity server-side for every request. Never accept an asserted user ID from the browser. Room creation must include the creator’s membership atomically. List only readable rooms. Keep one-time token digests server-side, expire after 24 hours and restrict creation to authorized hosts.
- [ ] On explicit join, reuse or create the permitted guest session and redeem the token once in a transaction. Return the room ID. Handle simultaneous redemptions, expired links, existing membership and revocation. Strip tokens from logs and analytics. A sign-in link preview must not consume an invitation.
- [ ] Validate scene changes with Shivam’s schema. On acceptance recheck membership and policy, lock the room, compare revision, store the event and snapshot, then increment once. Duplicate accepts must not duplicate objects. Return a conflict on stale writes. For undo append a compensating event. Make pending proposals visible separately from the confirmed scene.
- [ ] Subscribe only authorized members. Reconnect by fetching a fresh snapshot. Stop subscriptions on logout or revoked access. Run two browser contexts plus an unrelated account. Send Anshika and Shivam a fixture-to-live checklist.

**Pass** when a second user can join once, read the same confirmed revision and reopen the room. An unrelated account gets no scene or event data. Record failures even if the happy path works.

## December 27 · Make stories and conversation durable

- [ ] Add stories, questions, answers and translation records in a new migration. Validate every object ID against the room and actor. Store original text and language separately from translations. Cache captions by content version and target language. Refuse cross-room references.
- [ ] Implement Janvi’s read, add, reply and delete calls. Return stable IDs and timestamps. Deduplicate retried submissions. Notify subscribers of the affected object only. On missing objects return a specific safe error so the panel can refresh.
- [ ] Extend the existing Sarvam route with a versioned path for context, selected IDs and clarification. Continue returning the current response shape to old clients. Validate outputs, time out failed requests and enforce session, membership, body limits and per-user usage budgets before public deployment.
- [ ] Coordinate language codes with Anshika. Generate catalogue candidates into a private staging location for her review. Never write directly into her message files. Use fictional samples and record provider usage without recording transcripts.

**Pass** when a saved answer survives reconnect and stays private to its room. Invalid AI output must leave the scene unchanged.

## December 28 · Privacy and failure testing

- [ ] After text persistence passes, add private audio paths, explicit storage consent, short-lived playback links, contributor deletion and cleanup of abandoned uploads. Test denied playback after revocation and expiry. Never expose privileged keys or use public storage.
- [ ] Run the [SQL isolation checks](../supabase/tests/rooms.sql) and extend them for revoked guests, simultaneous accepts, replayed invites and unauthorized deletes. Test quota errors with mocks. Report the results and deployment blockers to Shivam.
- [ ] If time remains, connect Bulbul for user-requested prompts with text fallback. Verify the actual supported languages. Leave phone agents and document ingestion for later.

## December 29 · Validate production readiness

- [ ] 08:00 observe the return visit and compare both clients’ revision numbers. 10:00 fix access, save and reconnect failures. Document migration order, environment variable names, rollback plan and failed checks in `supabase/README.md`.
- [ ] Noon verify live versus fixture indicators and share safe evidence for the demo. At 13:00 test login, permissions and room reopening on the intended release. Stay available for regressions through submission.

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

`rooms.scene` is still the array of asset names `app/world.tsx` renders, and nothing in this branch changes it. Accepted proposals also record their changes in `room_events`, and with `KISSA_SCENE_EVENTS=1` they additionally write `room_scene_objects` (one row per object ID, metres on X/Z, radians around Y). The switch is off by default, so today's renderer keeps reading the array and nothing regresses.

When to flip it: once Shivam's scene contract returns objects with stable IDs, the renderer should read `room_scene_objects` for the confirmed state and treat `rooms.scene` as a derived cache. Then the array is a projection of the object table, the flag becomes the only path, and `rooms.scene` can be dropped in a later migration. Until then the array can be one decision behind the object table, which is why the flag defaults off.

Realtime is also behind a flag (`NEXT_PUBLIC_KISSA_REALTIME=1`). The channel only listens to `room_events`, the one table published to `supabase_realtime`; member-only RLS applies to it, so a non-member receives nothing. A revision gap still needs a fresh snapshot, and none of this is verified against a live project yet.

## Day 3 note · stories, questions and captions (schema unapplied)

Stories, questions, answers and cached captions are written: `supabase/migrations/202612251600_memories.sql`, the memories and caption routes, the per-object actions route, and the live client methods behind them. The original text is stored once and each caption is a separate row keyed by story, version and language, so a translation never replaces what a relative actually said.

**The schema is not applied to any database.** Nobody should treat stories or questions as live. Whoever owns the Kissa Supabase project needs to run, in order: `202612250001_rooms.sql`, `202612251200_membership.sql`, `202612251400_scene_objects_realtime.sql`, then `202612251600_memories.sql`, and re-run `supabase/tests/rooms.sql` afterwards. Until then the routes exist and refuse, and the fixture client is the only working path for Janvi's panel.

Two decisions worth knowing. Deleting a memory is the contributor's own act; a host cannot delete a relative's words. And while `room_scene_objects` is empty the server cannot check an object ID, so the actions route reports `checkedAgainst: "legacy_scene"` instead of claiming the ID was verified.

## Day 4 note · private audio, written and switched off

Consent, a private bucket and short-lived playback links are written and off. `supabase/migrations/202612251800_private_audio.sql` creates the private `kissa-audio` bucket, `room_audio_consents` and `room_audio_objects`, plus storage policies that only let a member touch `rooms/<room id>/…` and only let a contributor upload after recording consent. Revoking consent marks that contributor's recordings deleted, so a signed link cannot be minted for withdrawn audio. Playback is a signed URL that expires in 60 seconds; nothing public is ever created, and no service key is used anywhere.

Everything sits behind `KISSA_AUDIO=1`. Without it the audio routes answer "unavailable", so a deployment that has not applied the migration refuses instead of pretending to save a voice. Cleanup for recordings uploaded and never attached to a story is a host-only route, `POST /api/rooms/[roomId]/audio/cleanup`, and it removes the blob before marking the row gone.

**Team item for whoever owns the Kissa Supabase project:** apply `202612251600_memories.sql` and then `202612251800_private_audio.sql`, check that the `kissa-audio` bucket exists and is private, and only then set `KISSA_AUDIO=1`. Until that happens no recording can be stored, and the fixture client remains the only working path.
