# Janvi · Kissa · December 25–29, 2026

**First outcome.** Click the neem tree, see “Who planted it?”, answer it, and switch to a charpai without carrying the answer or draft across. Reopen the tree and see the answer on the right object.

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

- [ ] Read [the charpai story](../KISSA-STORY.md). Seed room `demo-home` with `neem-1`, `bed-1` and `bed-2`. Put “Who planted it?” on the neem and a fictional first-hot-roti story on bed two. Bed one starts empty. Add another room to check isolation.
- [ ] Create a local fixture adapter implementing the subset of [client methods](../CONTRIBUTING.md#proposed-client-calls) you need. Do not edit Nandi’s client files. Import the actual type after it lands. Return fresh copies of fixtures for each test.
- [ ] Build the panel, story card and question card with scoped CSS modules. Include loading, empty, error, retry and populated examples. Keep text selectable and controls usable by keyboard. Escape and a visible close button should return focus to the original object control.
- [ ] Send Shivam the export and example invocation. Confirm that the panel receives `roomId, objectId, objectLabel, client, onClose, onChanged`. The label can change language. The object ID stays constant. Report changes through `onChanged(objectId)` after successful writes.

**Pass** when the panel displays different content for each bed even though they have identical asset names. Show the mobile and desktop versions.

## December 26 · Write, ask and answer

- [ ] Build **Add a story** with original text, language and save/cancel. Reject blank text, prevent duplicate submits and retain unsaved edits after a network failure. Ask before discarding a dirty draft on close or object switch.
- [ ] Build **Ask a question** and **Answer**. Keep the original question visible with its replies. Mark it answered only after a successful save. Use stable record IDs so a retry cannot append duplicate copies.
- [ ] Call `getMemories(roomId,objectId)` on open. Key state by both IDs. Cancel or ignore stale loads when switching objects. Clear drafts, private captions and playback URLs after logout or loss of access. Test a slow tree request resolving after a bed request.
- [ ] Verify the overlay with Shivam. It should receive taps and scroll gestures without moving the camera. Never offer story editing on an unaccepted object preview.

**Pass** when cancel makes no write, a failed write offers retry and the original story stays on the correct bed after a move.

## December 27 · Connect saved stories and languages

- [ ] Replace the temporary adapter with Nandi’s `getMemories`, `addStory`, `addQuestion` and `answerQuestion` calls. Keep the fictional harness isolated. Show refresh or reconnect if a remote update arrives during editing. Avoid overwriting a draft.
- [ ] Show the original first and add a language-labelled caption when available. Translation failure must leave the original readable. Supply English and Hindi `memories` keys to Anshika. Ask for the selected caption preference from her provider.
- [ ] Have device A ask a question on the tree. Device B answers. Reload A, check the answer, switch to another object and verify it is absent. Report the exact missing step if the backend is incomplete.
- [ ] Prepare the audio controls independently with a fake recorder and no permission request on mount. Coordinate microphone use with Shivam so a scene command and story recording cannot run together.

**Pass** when a persisted answer is visible after reopening and unauthorized users see no story content. Keep failed live checks separate from fixture results.

## December 28 · Record with consent and run the family test

- [ ] Request microphone access only on **Record**. Show a timer and **Stop**. Let the person listen locally, re-record or discard. Stop all tracks on cancel, close and unmount. Release temporary object URLs. Offer a written story when recording is unavailable.
- [ ] Ask separately before uploading audio. If consent is declined, allow text only. Use `uploadRecording` and the returned private reference, then request short-lived playback access. Confirm deletion with the contributor and let Nandi handle removal. Disable recording persistence if the private path is not ready.
- [ ] Observe a consenting participant create, correct, attach, ask and leave. Record anonymous task completion, hesitation, unexpected behavior and a retest in `tests/usability/`. Never publish family content. Prepare feedback from observed Sarvam issues and a draft for the day’s post. Freeze features at 20:00.

## December 29 · Return visit and demonstration

- [ ] 08:00 have a relative reopen the room and answer yesterday’s question. Confirm correct object, language and access. At 10:00 retest critical fixes. By noon collect safe screenshots and verified product evidence.
- [ ] At 13:00 record a two-minute fictional walkthrough. Use 0–15s for the photograph, 15–30s for the room and invite, 30–65s for the spoken build, 65–80s for a correction, 80–95s for a story and 95–120s for a question and return. Use only working features and hide links, codes, contact details and private messages.
- [ ] Send the video, setup steps, known limitations and draft post to Shivam before 16:00. Check project and social review separately by 20:00. Record confirmed results only. Do not resubmit the Day 1 link.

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
