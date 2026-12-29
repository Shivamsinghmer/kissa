# Janvi · Kissa · December 25–29, 2026

## Dec 29 · Kitchen panel follow-up

`components/memories/MemoryPanel.module.css` now lets the title wrap before the close button. The [fixture checks](../TESTING.md#responsive-room-and-landing-checks) include the pressure cooker and spice cupboard. Retest these with the next deployment. Keep private screen recordings out of outreach.

**Current handoff** · Use [Day 5](../DAY-5.md) and [the judge script](../docs/demo-script.md). The [two-phone session](../tests/usability/2026-12-28-family-session.md) and [Shivam’s original account return](../TESTING.md#day-5-release-evidence) passed. A participant return and the full-team rehearsal are still open. Earlier checklists record development history.

## Paste this into your coding agent

```text
I am Janvi. Read AGENTS.md, HANDOFF.md, CONTRIBUTING.md and team/JANVI.md.
Check git status, current branch, recent commits and actual exports first.
Work on my next unfinished task for the requested day. Respect the paths in my guide.
Build object memories in an isolated panel. Keep fixtures fictional and scope all reads and writes to room and object IDs.
Do not modify app/studio.tsx, the scene renderer or database. Use explicit consent for any stored recording.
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
git switch -c feat/memories-panel
npm ci
npm run dev
```

Work at [127.0.0.1:3000](http://127.0.0.1:3000). With no keys, use fixtures. If keys exist, set `KISSA_FIXTURE_MODE=1` locally for offline work. Keep `.env.local` private. Dates below use IST. Check the tree before creating proposed files. Do not repeat completed Day 1 work.

## Screens and files

Your main screen is an overlay inside `/room/[roomId]`. On desktop use a side panel. On a phone use a bottom sheet with a clear close action. Keep people in the room while they read, write and listen. No separate public story, question or recording URLs are needed.

| Your paths | What to build |
|---|---|
| `components/memories/MemoryPanel.tsx` | Named export `MemoryPanel` with the object label, tabs for stories and questions, accessible loading and retry states, and close behavior. |
| `components/stories/StoryCard.tsx` and `StoryEditor.tsx` in the same folder | Author, date, original text, optional translated caption, playback when available, write and confirm deletion. |
| `components/questions/` | Question list, ask form, answer form and clear open or answered status. |
| `components/recordings/` and `lib/audio/` | User-initiated recording, elapsed time, stop, listen, discard, storage consent and upload state. |
| `lib/memories/`, `messages/memories/`, `e2e/memories.spec.ts` | Typed fixtures, tests for data transitions, local message keys and browser coverage. |
| `docs/demo/` and `tests/usability/` | Demo script, safe sample content, anonymous observation template and retest evidence. Keep recordings and real user notes out of Git. |

For independent development, create `app/dev/memories/page.tsx` if you need a visual harness. It must return a 404 outside development and use only fictional local data. Mount the panel with a room selector and two bed buttons. Test the state functions with Vitest until Shivam mounts the panel. Production browser tests target the integrated flow, never a dev-only page. Remove the harness when it is unnecessary.

## December 25 · Design the story interaction

- [x] Read [the charpai story](../KISSA-STORY.md). Seed room `demo-home` with `neem-1`, `bed-1` and `bed-2`. Put “Who planted it?” on the neem and a fictional first-hot-roti story on bed two. Bed one starts empty. Add another room to check isolation.
- [x] Create a local fixture adapter implementing the subset of [client methods](../CONTRIBUTING.md#proposed-client-calls) you need. Do not edit Nandi’s client files. Import the actual type after it lands. Return fresh copies of fixtures for each test.
- [x] Build the panel, story card and question card with scoped CSS modules. Include loading, empty, error, retry and populated examples. Keep text selectable and controls usable by keyboard. Escape and a visible close button should return focus to the original object control.
- [x] Confirm that the panel receives `roomId, objectId, objectLabel, client, onClose, onChanged`. The label can change language. The object ID stays constant. Call `onChanged(objectId)` after successful writes when the write flows are added.
- [ ] Send Shivam the export and example invocation. The working invocation is linked below for PR review. A separate message was skipped.

**Pass** when the panel displays different content for each bed even though they have identical asset names. Show the mobile and desktop versions.

### Day 1 PR notes · `feat/memories-panel`

- Open `/room/demo-home`. If the room is empty, choose **Try a furnished courtyard** and **Keep changes**. Select a saved neem tree or charpai, then choose **Open memories**. The neem shows its question, Charpai 1 is empty, and Charpai 2 shows the fictional first hot roti story. Janvi manually confirmed that selecting a charpai directly in the 3D scene lets her open its memories.
- [MemoryPanel](../components/memories/MemoryPanel.tsx) is the named export. [RoomEditor](../components/studio/room/RoomEditor.tsx) shows the working invocation and [the room stylesheet](../components/studio/room/room.module.css) styles the opener. The panel uses [StoryCard](../components/stories/StoryCard.tsx), [QuestionCard](../components/questions/QuestionCard.tsx), and the [fixture adapter](../lib/memories/fixture.ts).
- The latest run passed 152 unit tests, the production build, and all three [focused Chrome tests](../e2e/memories-room.spec.ts). The browser tests cover the empty and populated states, both close controls, focus return, desktop and phone layouts, and a late neem response after switching to a charpai. The unit tests cover fixture isolation, fresh copies, loading markup, and read failure and retry.
- The full suite passed 41 browser tests before the final cleanup with a separately started fixture server. The standard `npm run verify` run stalled during Playwright shutdown. These results use fictional fixtures. Live room reads and writes still need separate verification.
- After merging the shared room editor from `main` at `2bc4b9a`, [PR #28](https://github.com/Shivamsinghmer/kissa/pull/28) uses the editor's `memoryTarget` for confirmed selections. The browser regression checks that **Open memories** is hidden during a draft and returns after discard. The merged tree passed 159 unit tests, the production build, and all 43 browser tests with a separately started fixture server.
- The next milestone is story and question writing. The Day 1 panel reads only, so `onChanged` has no successful write to report yet.
- PR #28 review follow-up. Retrying a memory read keeps keyboard focus inside the dialog. The [browser regression](../e2e/memories-room.spec.ts) reproduced the focus loss and passed after the fix. All four focused browser tests, 163 unit tests, and the production build passed. Practice room support still needs coordination with the room editor.
- X draft, unsent — “Two charpais, two different memories. In Kissa’s local courtyard, open one charpai for a fictional family story about the first hot roti. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”
- Sarvam social claim and project update are both unsent. Wait for a public post URL before the social claim and verified public demo evidence before the project update.

## December 26 · Write, ask and answer

The implementation merged in [PR #33](https://github.com/Shivamsinghmer/kissa/pull/33) covers [the panel](../components/memories/MemoryPanel.tsx), [practice storage](../lib/memories/practice.ts) and multilingual reply history. [Browser tests](../e2e/family-integrity.spec.ts) simulate a lost acknowledgement, retry and reload. Verify shared writes on two real accounts after [migration 8](../supabase/README.md). Use fictional stories only.

- [x] Build **Add a story** with original text, language and save/cancel. Reject blank text, prevent duplicate submits and retain unsaved edits after a network failure. Ask before discarding a dirty draft on close or object switch.
- [x] Build **Ask a question** and **Answer**. Keep the original question visible with its replies. Mark it answered only after a successful save. Use stable record IDs so a retry cannot append duplicate copies.
- [ ] Call `getMemories(roomId,objectId)` on open. Key state by both IDs. Cancel or ignore stale loads when switching objects. Clear drafts, private captions and playback URLs after logout or loss of access. Test a slow tree request resolving after a bed request.
- [ ] Verify the overlay with Shivam. It should receive taps and scroll gestures without moving the camera. Never offer story editing on an unaccepted object preview.

**Pass** when cancel makes no write, a failed write offers retry and the original story stays on the correct bed after a move.

### Day 2 follow-up · `feat/memories-answers`

- [MemoryPanel](../components/memories/MemoryPanel.tsx) clears displayed memories, drafts and playback on an access denial and ignores late write results after the room, object, or client changes.
- [Browser regressions](../e2e/memories-room.spec.ts) cover simulated revocation and sign-out, late reads, and touch and scroll isolation from the 3D canvas. Physical-phone review with Shivam and live account verification are pending.
- Local checks passed 181 unit tests, the production build, and 22 browser tests across Memories, family integrity, and private audio. The browser tests used a separately started fixture server.
- Outreach note. This follow-up covers access handling and regression tests for the existing Memories feature. A separate post, social claim and project update remain unsent.
- Review follow-up for [#42](https://github.com/Shivamsinghmer/kissa/pull/42). [PrivateAudio](../components/memories/PrivateAudio.tsx) now tells the panel when playback reports lost room access. Three simulated browser cases passed for denied access, expired sessions and missing recordings. Repeat with live membership withdrawal when a second device is available.
- Unsent X draft — “In Kissa, losing room access should hide a story even if you find out by tapping Play. If only the recording is gone, you can still read the story. We tested both cases in Chrome. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon” Social and project checks remain queued. Five post links have already been submitted for Dec 26.

## December 27 · Connect saved stories and languages

- [x] Replace the temporary adapter with Nandi’s `getMemories`, `addStory`, `addQuestion` and `answerQuestion` calls. Keep the fictional harness isolated. Show refresh or reconnect if a remote update arrives during editing. Avoid overwriting a draft.
- [x] Show the original first and add a language-labelled caption when available. Translation failure must leave the original readable. Supply English and Hindi `memories` keys to Anshika. Ask for the selected caption preference from her provider.
- [x] Have device A ask a question on the tree. Device B answers. Reload A, check the answer, switch to another object and verify it is absent. Report the exact missing step if the backend is incomplete.
- [x] Prepare the audio controls independently with a fake recorder and no permission request on mount. Coordinate microphone use with Shivam so a scene command and story recording cannot run together.

**Pass** when a persisted answer is visible after reopening and unauthorized users see no story content. Keep failed live checks separate from fixture results.

### Dec 28 · Memories regression checks

Verified on `fix/memories-refresh-and-captions` with 224 unit tests, a production build, 94 Chrome tests, the synthetic scene microphone check and four isolated SQL suites. The live suite passed 24 cases on the first run. The remaining Prism case passed after its expected response included the engine field. Browser refresh tests use fictional data. Next, review the branch against main.

The [panel](../components/memories/MemoryPanel.tsx) offers each distinct interface and saved caption language except the original. The [read helper](../lib/memories/load.ts) cancels after 12 seconds, including when a client ignores the abort signal. The optional signal travels through `getMemories` and `routeCall` to the live fetch. No migration is required.

The [browser cases](../e2e/memories-room.spec.ts) exercise Hindi controls with English captions, both choices on a Tamil reply, timeout recovery, stale responses and immediate reconnect. [Transport tests](../lib/memories/load.test.ts) check cancellation and timer cleanup. To verify manually, keep a story open during a stalled refresh. The current text should stay readable and a later reply should appear without reopening the room. The live Prism test now checks the engine field already returned by the route.

### Day 3 handoff · `feat/janvi-memories-captions`

- [RoomEditor](../components/studio/room/RoomEditor.tsx) already passes Nandi’s live client in a signed-in room and keeps practice data in its own adapter. [MemoryPanel](../components/memories/MemoryPanel.tsx) checks the selected object every five seconds while visible and on focus or reconnect. It applies changes automatically, announces the update near the tabs and marks newly added items. It holds new results while a draft is open, offers retry after a failed check, and shows reconnect while offline. If access is lost, it clears private content and the draft.
- For Anshika, see the [English](../messages/memories/en.json) and [Hindi](../messages/memories/hi.json) Memories keys. New drafts default to the current interface language and can be changed independently. [MemoryCaption](../components/memories/MemoryCaption.tsx) offers on-demand captions for saved stories, questions and replies using the interface and saved caption preferences. The original stays visible through loading and failure.
- Janvi confirmed the Day 3 live check with two accounts in separate Chrome windows. A saw B’s neem reply after reloading and found it absent on Charpai 1. A nonmember saw no private content, and Hindi translation worked in the signed-in room.
- All 221 unit tests, the production build and 32 focused Chrome tests passed in fixture mode. The [Memories checks](../e2e/memories-room.spec.ts) cover captions, language defaults, automatic updates, retry, draft protection and access loss. The full run with a separately managed fixture server passed 88 of 89 browser tests. The [room-marker selection test](../e2e/room.spec.ts#L8) failed at the same assertion on retry.
- Unsent X draft — “Day 3 on Kissa: you can read a caption beside the original family story. And if a reply arrives while you’re typing, your draft stays safe. We tested both with fictional memories. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon” Social check queued for the published permalink. Project check queued for merged code and a verified live walkthrough. Both remain unsent.

## December 28 · Record with consent and run the family test

[PrivateAudio](../components/memories/PrivateAudio.tsx) and [MemoryPanel](../components/memories/MemoryPanel.tsx) use the shared client for consent and playback. The [two-phone report](../tests/usability/2026-12-28-family-session.md) covers saving, listening, withdrawal, text-only saving and cancellation. The separate [browser test](../e2e/private-audio.spec.ts) confirmed that a nonblank story enables saving when a take and consent are present.

- [x] Request microphone access only on **Record**. Show a timer and **Stop**. Let the person listen locally, re-record or discard. Stop all tracks on cancel, close and unmount. Release temporary object URLs. Offer a written story when recording is unavailable.
- [x] Ask separately before uploading audio. If consent is declined, allow text only. Use `uploadRecording` and the returned private reference, then request short-lived playback access. Confirm deletion with the contributor and let Nandi handle removal. Disable recording persistence if the private path is not ready.
- [x] Observe a consenting participant create, correct, attach, ask and leave. Record anonymous task completion, hesitation, unexpected behavior and a retest in `tests/usability/`. Never publish family content. Prepare feedback from observed Sarvam issues and a draft for the day’s post.

### Day 4 follow-up · `feat/janvi-private-audio-ui`

- [x] Janvi confirmed the physical-phone voice-note checks and the participant session. The [anonymous notes](../tests/usability/2026-12-28-family-session.md) record the results, the save-button observation and the retest.
- [x] Prepared an unsent X draft in the session notes. No Sarvam provider issue was reported. The [Day 4 total](../TASKS.md#day-4-x-posts) already includes five additional credits. Hold the draft and both submission checks.
- [x] Retest Floor plan → 3D on the original device and browser mode. Compare with the [live Motorola run](../TESTING.md#day-4-release-evidence). Use a fictional room.
- [ ] Share the phone-test results with Nandi and Shivam and confirm the 20:00 feature freeze with the team.

## December 29 · Return visit and demonstration

- [x] [#67](https://github.com/Shivamsinghmer/kissa/pull/67) records three successful returns from Floor plan to 3D.
- [ ] Confirm the device, browser mode and selection outcome with Shivam and Nandi. Repeat only missing checks.
- [ ] Use a separate fictional question for a consenting relative. Verify access, object and language after return. Leave the already answered room untouched. If nobody is available, mark this unobserved.
- [ ] Join Nandi on the guest phone for rehearsal. Check that scrolling a panel leaves the camera steady. Verify speech correction and caption fallback separately from saved voice notes. Gather safe screenshots from Anshika by noon and record your [privacy and demo decision](../REVIEW.md).
- [ ] At 13:00 record a two-minute fictional walkthrough. Use 0–15s for the photograph, 15–30s for the room and invite, 30–65s for the spoken build, 65–80s for a correction, 80–95s for a story and 95–120s for a question and return. Use only working features and hide links, codes, contact details and private messages.
- [ ] By 15:00 send a playable link, setup steps, limitations and a held draft to Shivam. Check sound, captions and signed-out link access. At 20:00 verify the entry receipt and leaderboard separately. Five social claims and one project update already have receipts.

**If time runs short**, keep text stories, questions, answers and correct attachment. Skip audio, timeline and activity feed until storage and consent work.

## Before sharing a change

Run `npx vitest run lib/memories` once the test exists, then `npm run verify` with port 3189 free. Record which checks used fake data. Follow [the branch steps](../CONTRIBUTING.md#from-branch-to-review) to stage only your paths, review the diff and open a small PR. Run `npm run outreach` after commits. Log notes in your PR or this file. Send shared tracker changes to Shivam.

At 13:00 IST tell Shivam, Nandi and Anshika which exports are ready and what is missing. At 20:00 IST demonstrate the joined path. If blocked, show the local fixture and the exact contract you still need.

```text
Janvi · date · branch / commit
Working user action and route:
Files and exports changed:
Checks passed / failed / skipped:
Fixture or live evidence:
Dependency needed from whom:
Next safe change:
X draft or existing post covering this work, project update needed:
```

## Dec 29 · Family evidence

The [fictional film](../docs/FINAL-SUBMISSION.md) captures two accounts and a reply on the second bed. MemoryPanel now honors an early Questions choice across a slow first read. [Verification](../TESTING.md#release-verification) is separate from a returning relative’s experience. Keep that observation and the team rehearsal pending. No new social claims sent.
