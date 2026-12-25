# Shivam · Kissa · December 25–29, 2026

**First outcome.** Tap either of two charpais and see which one is selected. Move one, cancel the preview and confirm that both beds stay in their original places.

## Paste this into your coding agent

```text
I am Shivam. Read AGENTS.md, HANDOFF.md, CONTRIBUTING.md and team/SHIVAM.md.
Check git status, current branch, recent commits and actual exports first.
Work on my next unfinished task for the requested day. Respect the paths in my guide.
Keep the key-free studio working. Work on selection, placement and room composition.
Only mount other components after their exports land. Never treat a preview as saved.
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
git switch -c feat/scene-selection
npm ci
npm run dev
```

Work at [127.0.0.1:3000](http://127.0.0.1:3000). With no keys, use fixtures. If keys exist, set `KISSA_FIXTURE_MODE=1` locally for offline work. Keep `.env.local` private. Dates below use IST. Check the tree before creating proposed files. Do not repeat completed Day 1 work.

## Files and page boundaries

| Your paths | What to do |
|---|---|
| Existing `app/studio.tsx`, `app/world.tsx`, `app/style.css` | Keep the canvas, composer, preview, camera, language switch and undo usable. Scope studio-only CSS before new pages mount. |
| Existing `lib/scene.ts`, `lib/catalogue.ts`, `lib/scene.test.ts`, `lib/catalogue.test.ts`, `lib/phrases.test.ts` | Preserve the simple demo parser. Test placement separately from rendering. |
| New `lib/contracts/scene.ts`, `lib/placement/`, `components/scene/`, `components/studio/` | Share pure schemas, placement math, controls and selection. Keep Three.js out of the server-side validator. |
| New `app/room/[roomId]/page.tsx` and sibling loading/error files | Read the room ID and mount the shared studio. Access must be checked before showing data. |
| New `messages/studio/`, `public/models/`, `e2e/scene.spec.ts` | Supply studio strings, licensed optimized models with attribution and your own browser tests. |

Anshika edits `app/page.tsx`, `app/demo/page.tsx`, layout, routing and the existing `e2e/studio.spec.ts`. Nandi edits `app/api/` and database files. Janvi edits the panel. Coordinate root configuration, dependency installs and shared trackers in separate commits. Avoid repository-wide format commands.

## December 25 · Make the existing canvas safe to extend

- [ ] Reproduce the existing flow. Enter “Ek bada aangan tha”, “तीन दीवारें”, “Neem + two charpais” and “Radio”. Inspect the accepted asset array and old `kissa:demo:v1` cache. Keep the old reader or provide a tested migration before changing it.
- [ ] Add a studio wrapper class. Scope global `main`, `section`, `aside`, `header`, `h1`, form and button rules to the studio’s own elements. Nested invite and memory panels must not inherit absolute positioning. Keep theme variables and Tailwind import available. Check the canvas at 390 and 1280 px.
- [ ] Publish a small types PR first. Define `SceneObject` with stable `id`, `asset`, metric coordinates and rotation. Define validated add, move, rotate, resize and attach-opening changes. Include an opening’s parent wall ID and offset. Preserve IDs during moves, reloads and undo. Nandi must be able to validate the same shapes without WebGL.
- [ ] Add `selectedObjectId` to studio state. Attach selection to a mesh group, stop event bubbling, ignore orbit drags, clear on empty-ground click and offer a keyboard-accessible object list. For the two beds use separate IDs. Show a temporary local label until Janvi’s export lands.

**Pass** when both beds have distinct identities, selection survives harmless rerenders and the original demo still passes. Send the scene example and selection callback to Nandi and Janvi.

## December 26 · Connect a real room

- [ ] Add `/room/[roomId]`. The demo keeps its separate state. In a real room, use Nandi’s `getScene` and `subscribeToRoom`. Show loading, denied, offline and retry states. Reset selection and unsubscribe on room change. Ignore late responses from the previous room.
- [ ] Use a 24 × 24 m working area with 0.25 m snapping. Clamp floor dimensions, anchor walls to the resized edges and reject intersecting furniture and unsupported openings. Add a doorway, window and labelled kitchen entrance. Keep the old seven assets working without GLB files.
- [ ] Use a temporary transform while dragging or rotating. Send `proposeScene` with the current revision. Draw pending objects in a visually distinct preview with an accessible text summary. On keep or discard send `reviewProposal`. Only replace the saved snapshot from the server result. For stale changes refetch and re-preview. Use `undoScene` for a shared undo.
- [ ] Mount Anshika’s `InviteDialog` from the toolbar and her navigation back to `/dashboard`. Test empty → create → join on a second device → accept → reload. If the client is absent, test the same transitions with fake revisions in your test file.

**Pass** when a discarded wall never becomes saved and refreshing after acceptance shows a single wall. Test a connection loss during approval.

## December 27 · Build from conversation

- [ ] Add an explicit microphone control for a scene command, distinct from Janvi’s stored story recorder. Show recording state, stop/cancel, handle denial or a busy phone mic, release tracks and keep typing available. Use short clips within the existing route limits.
- [ ] Submit the clip for transcription. Let the person fix names before interpretation. Preserve original text beside an optional translated caption. Disable duplicate sends and let the person retry failures.
- [ ] Resolve “move the charpai” against two beds by highlighting candidates and waiting for a choice. Use the selected ID for the proposal. Put unknown items into a named placeholder only after approval. Avoid treating empty model output as a request to erase anything.
- [ ] Mount Janvi’s `MemoryPanel` on a deliberate object action. Pass `roomId, objectId, objectLabel, client, onClose, onChanged`. Refresh that object’s marker on write. Return focus on close. Keep orbit gestures out of the panel. Hand `messages/studio/` to Anshika before removing the nested language provider.

**Pass** when a question attached to bed two stays on that bed after it moves. Document any unavailable live functionality.

## December 28 · Prepare for a family session

- [ ] Test touch selection, camera reset, long Hindi captions and keyboard focus on a real phone if available. Measure initial load and preview latency. Record device and network with results. Avoid claiming performance from a desktop resize alone.
- [ ] Check supplied asset licences, scale and bounds. Keep original procedural fallbacks and share geometry. Respect reduced motion. Verify object markers remain readable behind foliage.
- [ ] Run the [two-person journey](../CONTRIBUTING.md#merge-sequence-and-fallback) with all four participants. Fix blocked saves and lost edits before visual polish. Prepare a preview deployment only after Nandi confirms access and quotas. Freeze features at 20:00.

## December 29 · Ship the verified experience

- [ ] 08:00 reopen yesterday’s room and answer a question. 10:00 fix critical defects, test the production build and coordinate release with Nandi.
- [ ] Noon consolidate handoffs. Check the public README, demo URL, permissions and licence credits. At 13:00 rehearse the two-minute story with Janvi. Show verified features only.
- [ ] Target 16:00 for the authorized final submission. Treat the leaderboard form separately. Verify links from a clean browser and record evidence by 20:00.

**If time runs short**, preserve blank → preview → approve → select → reopen. Defer new models, effects and complex layouts.

## Before sharing a change

Run `npx vitest run lib/scene.test.ts lib/catalogue.test.ts` once the test exists, then `npm run verify` with port 3189 free. Record which checks used fake data. Follow [the branch steps](../CONTRIBUTING.md#from-branch-to-review) to stage only your paths, review the diff and open a small PR. Run `npm run outreach` after commits. Log notes in your PR or this file. Consolidate the four PR summaries into the shared tracker once per checkpoint.

At 13:00 IST tell Nandi, Anshika and Janvi which exports are ready and what is missing. At 20:00 IST demonstrate the joined path. If blocked, show the local fixture and the exact contract you still need.

```text
Shivam · date · branch / commit
Working user action and route:
Files and exports changed:
Checks passed / failed / skipped:
Fixture or live evidence:
Dependency needed from whom:
Next safe change:
X draft or existing post covering this work, project update needed:
```
