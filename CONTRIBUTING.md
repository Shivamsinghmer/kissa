# Working together on Kissa

Start with the [README](README.md) demo and [current handoff](HANDOFF.md). The [plan](PLAN.md) describes the target product. Use [TASKS.md](TASKS.md) for progress and [REVIEW.md](REVIEW.md) for unresolved design decisions.

## Start from the same main

Use [README](README.md) for Node 24, npm and the key-free demo. Read [Kissa’s story](KISSA-STORY.md) before building. Open your own guide and paste its first block into your coding agent.

| Name | Guide | First branch | First handoff |
|---|---|---|---|
| Shivam | [Daily tasks](team/SHIVAM.md) | `feat/scene-selection` | Stable object IDs, selection and scoped studio CSS |
| Nandi | [Daily tasks](team/NANDI.md) | `feat/backend-contracts` | Typed calls and a fake client with no network dependency |
| Anshika | [Daily tasks](team/ANSHIKA.md) | `feat/frontend-entry` | Preserve the demo, add the landing page and sign-in path |
| Janvi | [Daily tasks](team/JANVI.md) | `feat/memories-panel` | A panel that can switch between two objects using sample data |

## First day in parallel

| Start immediately | Review together before connecting |
|---|---|
| Shivam selects objects with local IDs. Janvi switches between two beds in a development-only harness. | Use the same ID after a move. Test a late story response from bed one after selecting bed two. |
| Nandi defines typed calls and offline samples. Anshika builds the room list and error screens with local data. | Match field names and errors. Remove temporary adapters once the shared client lands. |
| Anshika builds the landing component. Shivam scopes canvas styles. | Merge the scoped styles before exposing the landing route. Verify the demo URL and both screen sizes in the routing PR. |

A new page, export or test in a guide is a planned deliverable. Check current files first. On subsequent days use fresh short branches such as `feat/scene-openings`, `feat/backend-invites`, `feat/frontend-settings` or `feat/memories-answers` after the previous PR lands. Do not reuse an already merged branch.

## Working agreement

- Use a separate clone or worktree for each simultaneous coding session. Start from a clean, current `main`. In [Issues](https://github.com/Shivamsinghmer/kissa/issues), check for overlapping work and list your branch, exact paths and acceptance test. A PR description also works when issues are unavailable.
- One person edits each path. A parent directory in a guide means only the files allocated there. A consumer can read the source or import a merged export. Ask the named person for changes to their files. If two tasks need one file, split the dependency into a small PR first. Never copy another branch’s work into yours.
- Shivam coordinates `package.json`, `package-lock.json`, root tool configuration, CI, `app/style.css`, `AGENTS.md` and shared Markdown. Send dependency requests with the package, reason and affected PR. Use CSS modules beside your components. Keep fixture data and tests in your own paths.
- Keep daily notes in your PR or your own guide. Send Shivam a short summary for `TASKS.md` and `HANDOFF.md`. After a commit or important change, run `npm run outreach`, queue an X draft or link the existing post covering it, and flag project and social update checks. Janvi consolidates evidence. Only publish or submit when specifically authorized. Never put personal contact data in the repo.
- At **13:00 IST** compare interfaces, missing exports and blockers. At **20:00 IST** run the joined flow on phone and laptop. Report commit, steps tested, failures and who needs to act next. Feature freeze is Dec 28 evening. The internal submission target is Dec 29 at 16:00 IST.

## How the pages connect

```mermaid
flowchart TD
  A["/"] -->|Try it| B["/demo"]
  A -->|Start| C["/login"]
  C -->|First visit| D["/onboarding"]
  D --> E["/dashboard"]
  C -->|Returning| E
  E --> F["/create"]
  E --> G["/room/[roomId]"]
  F --> G
  E --> H["/settings"]
  H --> E
  G --> I["Invite dialog"]
  I -->|Private link| J["/join/[token]"]
  J -->|Redeem once| G
  G --> K["Select object"]
  K --> L["Story or question panel"]
  L -->|Save or close| G
  G -->|Leave| E
```

Anshika switches `/` to the landing page only when the same PR also serves the current studio at `/demo` and moves the three original browser tests there. Until that merge, `/` is the working demo. Never create a second root via a route group. Shivam creates `/room/[roomId]` and imports Anshika’s invite dialog and Janvi’s panel. Nandi exposes data operations. No extra pages for overlays. Do not route a failed private join into a demo.

## Connections to agree before integration

Keep the following names consistent across branches. Propose changes in the PR before changing a signature. Example IDs are for fixtures. Persist real UUIDs for rooms and object instances. In particular, two charpais can share an asset name but must have different IDs.

| Export and path | Written by | Used by | Agreement |
|---|---|---|---|
| `SceneObject`, `SceneChange` in `lib/contracts/scene.ts` | Shivam | Nandi and Janvi | Object has `id, asset, x, z, rotation`. Metres on X/Z, radians around Y. Include dimensions and wall references when applicable. Validate changes server-side with the same pure schema. |
| `KissaClient` in `lib/contracts/rooms.ts`, implementations in `lib/client/kissa.ts` and `lib/client/fixture.ts` | Nandi | All | One typed interface for real and demo data. Export `getClient(mode)` with `mode` equal to `"fixture"` or `"live"`. Browser code gets no privileged key. |
| `InviteDialog` in `components/invites/InviteDialog.tsx` | Anshika | Shivam | Props `roomId, client, onClose`. Render only when invited by an explicit click and permitted by the server. |
| `MemoryPanel` in `components/memories/MemoryPanel.tsx` | Janvi | Shivam | Props `roomId, objectId, objectLabel, client, onClose, onChanged`. Call `onChanged(objectId)` after a successful write. |
| `AppProviders` in `components/i18n/AppProviders.tsx` | Anshika | All via layout | One locale source. Anshika registers `studio` and `memories` namespaces on merge. Shivam supplies `messages/studio/` and Janvi `messages/memories/`. Anshika writes `messages/shell/` and the loader. |

### Proposed client calls

All calls below return promises except subscriptions. An error has a stable code and a safe message. A failed live call must never look like a successful fixture save.

| Consumer | Calls | Expected result |
|---|---|---|
| Anshika | `getProfile()`, `updatePreferences(prefs)`, `getMyRooms()`, `createRoom(title)` | Profile or null, updated profile, visible room summaries, created room `{id,title,revision}`. Preferences include interface, speech, captions and prompt language. |
| Anshika | `createInvite(roomId)`, `joinRoom(token)` | Expiring private URL and expiry, then `{roomId}`. Guest redemption needs a remembered session. |
| Shivam | `getScene(roomId)`, `proposeScene(roomId,baseRevision,changes)`, `reviewProposal(roomId,proposalId,decision)`, `undoScene(roomId,baseRevision)` | Snapshot `{roomId,revision,objects}`, shared proposal, current snapshot after accept/discard, updated snapshot after undo. Decisions are `accept` or `discard`. |
| Shivam | `subscribeToRoom(roomId,onEvent)` | Returns an unsubscribe function. Invalidate proposals, scene or memories by event kind. Refetch on reconnect or a revision gap. |
| Janvi | `getMemories(roomId,objectId)`, `addStory(roomId,objectId,draft)`, `addQuestion(roomId,objectId,text)`, `answerQuestion(roomId,questionId,text)` | Read `{stories,questions}`. Writes return the saved record with ID. A draft holds original text, language and optional private audio reference. |
| Janvi | `uploadRecording(roomId,objectId,blob,consent)`, `getPlaybackUrl(roomId,storyId)`, `deleteStory(roomId,storyId)` | Private audio reference, temporary playback URL, deletion acknowledgement. Gate these controls until storage is ready. |

**Today’s live interface** is `POST /api/memory`. Keep multipart `text`, repeated `asset` fields, `file` for transcription or `translate=yes` and `target=en|hi` for captions. Responses contain `actions`, `text` or `caption`. Raw actions are asset names. They are never authoritative scene writes. Add versioned support for richer commands only after the original fixture tests still pass.

### Merge sequence and fallback

1. In parallel, Shivam scopes studio CSS and exports scene shapes, Nandi defines the client boundary, Anshika builds a landing component and Janvi builds a panel with fake data. Keep unmerged imports out of main. Nandi can start with independent auth and invite types, then import the merged scene type.
2. Merge the shared types and fixture client first. Replace temporary local adapters with imports, removing duplicates. Use fixture room `demo-home`, objects `neem-1`, `bed-1` and `bed-2`, and question “Who planted it?” as shared test vocabulary. Each participant may render these in tests. First visits still open an empty scene.
3. Merge the demo route move and the room page independently. Keep unready buttons disabled or show a clear unavailable state. Merge the panel and invite exports before Shivam mounts them. Bring in shared messages before removing the existing studio provider.
4. Connect live reads, then writes, then subscriptions. A denied request closes private views. A stale edit reloads the current revision and asks for a new preview. A network error keeps unsaved work clearly marked. Never persist raw voice, tokens or family records in fixture storage.
5. Test a full round trip. Create an empty room on A, join on B, discard one change, accept two beds, attach a question only to bed two, reload, answer on B, verify on A, then check an expired invite cannot enter. Record any missing link instead of claiming the flow works.

## From branch to review

After accepting the GitHub invite, clone once using the README. Start each task from an updated main with a clean working tree.

```sh
git switch main
git pull --ff-only origin main
git switch -c feat/scene-selection
```

The commands here show Shivam’s example. Substitute the branch and paths in your guide. Stop the production preview before rebuilding. Run the checks and inspect exactly what will become public.

```sh
npm run verify
git add app/world.tsx
git diff --cached
git commit -m "Select courtyard objects independently"
git push -u origin HEAD
npm run outreach
```

Open a [pull request](https://github.com/Shivamsinghmer/kissa/compare) to main. Link the issue with “Closes #123”, describe the test evidence and request a teammate review. Aim for one approval and green checks before merging. This is a team convention. Branch protection is not configured by this change.

If main moves, commit your work first, run git fetch origin and git merge origin/main on your feature branch, resolve conflicts with the relevant owner, then retest and push. Avoid force pushes to shared branches.

## Access and safety

- The public repo includes the source and sample configuration. A new collaborator can use the fixture demo without any keys. GitHub access does not grant access to Sarvam or Supabase.
- Use private development credentials in .env.local only. Never paste keys, email codes, signed media links or private recordings into an issue, PR, log or chat. If a key is exposed, revoke and replace it immediately.
- Run migrations only against a development instance your team controls. Coordinate with the database owner before applying shared changes. Never use privileged keys in the browser.
- Keep deployment private until the API has membership checks and usage limits. Use fictional data in public screenshots and demos.

## End of session

Update your PR or your own guide with what works, what remains and the next dependency. Give Shivam notes for the shared [handoff](HANDOFF.md). Follow [the campaign checklist](TASKS.md) after each commit. Janvi assembles drafts and evidence for review. No hook publishes anything.

Optional local reminder for a new clone with no existing hooks manager:

```sh
git config --local core.hooksPath hooks
```

For design decisions, comment on the relevant PR and send Shivam the reviewer, date and commit for REVIEW.md. Do not mark another participant's approval for them.
