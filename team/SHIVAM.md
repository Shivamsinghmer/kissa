# Shivam · Kissa · December 25–29, 2026

## Dec 29 · Judge entry and Mithu chat

`fix/judge-courtyard-entry` updates the landing link, shell dictionaries, README, guide prompt, placement parser and family chat. Unit cases cover alternative phrasing, Hindi, a translated room list, fifth-floor edits and stable story targets. Use the [Mithu examples](../GUIDED-HOMES.md#mithu-and-the-home-interview) and verify the production build after merge. No database migration is required.

## Dec 29 · Saved home walkthrough

`RoomEditor`, `Walk` and `lib/placement/walkLevels.ts` navigate named rooms and saved floors. `District`, `WalkCamera` and `lib/placement/walk.ts` handle the exterior, stair routes and mobile movement. `FamilyHelper`, `FamilyPlan` and `interview.ts` handle floor counts and reviewed rear-wing additions. The floor plan still uses left, back and right positions. Review the suggested position for “behind” before accepting it. [Local checks and the physical phone follow-up](../TESTING.md#saved-floors-and-mobile-walking).

## Family editor and owner controls

The owner test in `e2e/place-owner.spec.ts` now waits for the confirmation dialog to unmount and checks the dashboard link directly. Three consecutive Chrome repeats passed. An isolated Storage fixture also confirmed that a voice file prevents deletion and an anonymous session cannot delete a place.

PR #80 extends RoomEditor, FamilyHelper, the walkthrough, Entry, the entry client and the invite flow. See [the guide](../GUIDED-HOMES.md#first-visit-and-place-controls) and [database notes](../supabase/README.md#owner-only-place-deletion). A short draft is held in TASKS.md.

297 unit tests and production build passed. Six focused browser tests covered the entrance hall and manual plan, deletion and cancellation, duplicate names in RTL, one-tap speech, review corrections, room undo and bat interaction. The owner-only RPC passed the isolated SQL suites and a shared rollback trial before installation. Check the deployed client next. Keep the separate room-removal migration and test local.

## Mithu prompt bar

PR #80 review fixes in FamilyHelper, the room client, interview planner and walk audio prevent cross-account story writes, handle corrections and ambiguous floors, and stop overlapping playback. 296 unit tests, production build and five focused browser cases passed. Verify the deployment next.

PR #80 also updates `Walk.tsx`, `Conversation.tsx`, `ListenMemory.tsx`, `walk.module.css` and `RoomEditor.tsx`. The nearby prompt stays visible with Next room. E and tap open the encounter. Listen reads only the latest story matching the confirmed room and object. No preview reads. Checked the cricket bat at desktop and phone widths, playback cancellation on interaction and opening the same saved story in Chrome. The additional walk test in `e2e/interview.spec.ts`, 296 unit tests and production build passed locally.

Local branch `feat/mithu-prompt-bar`. Saved private and practice homes with edit access now have a bottom bar and a centered review. See the [walkthrough](../GUIDED-HOMES.md#mithu-and-the-home-interview). The public demo is unchanged.

- `components/studio/room/FamilyHelper.tsx`, `Mithu.tsx` and `mithu.module.css` handle text, consent, dictation, request edits, story corrections and approval. Each confirmed target gets a separate story and retry key. A partial write can be retried from the open dialog.
- `lib/placement/interview.ts` resolves courtyard games, existing objects and explicit notes. Ambiguous matches need clarification. Reposition objects in the floor plan.
- `lib/placement/interview.test.ts` and `e2e/interview.spec.ts` cover the courtyard request, named stories, Hindi, corrections, denial, reload and recovery from a lost acknowledgement on the second story. All 296 unit tests, the fixture production build and four Chrome tests across the interview and home-call specs passed. Checked desktop and 390 px screens. Audio and transcription were simulated.
- Next check a shared room with live dictation after release approval. No live account or provider check for this branch. Migration 14 stays local. [Outreach queue](../TASKS.md#dec-29--mithu-branch-outreach-queue) held.

## Dec 29 · Voice review and release

Release f3a9464. The second fictional live call returned a 200 summary with correct sides for kitchen and prayer room. Edited three floors, approved and reloaded the puja room and third-floor kite. Verified account and home cleanup. No physical speaker test.

Saved home follow-up. FamilyHelper and placement/interview resolve clear additions locally before calling the guide. The visible floor supplies context when no floor is named. A conflicting translation requires clarification. Home guide access denials stay explicit. 294 tests, a build and three browser cases passed. The fixture check reviews and denies an upper-floor puja addition. A unit test checks it beside the existing bathroom and store. Check the public deployment after merge.

Live release f33af07. One synthetic Mithu call connected. The plan endpoint returned 422 and the local sketch recovered. The edited three-storey plan, including a puja room and third-floor storeroom, survived shared approval and reload. Verified cleanup of the fictional account and home. A separate text-only check reproduced a transcript echo. Updated the guide prompt and recovery in HomeCall, guideTurn and interview. Synthetic text checks returned a correct two-sided layout and a mixed-language two-floor layout during tuning. 293 local unit tests, build and three focused browser tests passed. Verify deployment and keep real-speaker review open.

PR #77 review follow-up. The hosted v3 prompt asks for a walk through the home with up to six follow-ups. HomeCall keeps the starting language and guideTurn separates identical replies to different floor questions. The guide API bounds requests by size and per-worker usage. The placement and room store tests cover duplicate bedrooms, fifth-floor corrections, furnished radios and undo with memories. FamilyHelper keeps an unsent story available to copy in the same room while mounted after an interrupted layout approval. It never attaches to an unverified target. 291 tests and the production build passed locally. Check the deployed voice path after merge. Unspecified room sides remain suggestions.

HomeCall now merges partial answers, sends a compact previous plan and shows an editable floor summary. The guide route checks consent and membership and validates model output. The placement code reserves explicitly named wings, groups objects with their room and offers a first local sketch during service failure. See [the guide](../GUIDED-HOMES.md#mithu-and-the-home-interview). The allocation prompt belongs to Kissa’s 105B guide. Hosted voice delivery is separate.

284 unit tests and the production build passed. The simulated browser call covered a late result, provider failure, retaining the sketch and correcting a floor. Verify production after the merge. Keep the room removal SQL and regression local until review. A fluent speaker should still check natural pauses and mixed-language room descriptions.

## Dec 29 · Room removal

- Local branch `feat/shivam-home-interviewer`. [Guide](../GUIDED-HOMES.md#removing-a-room-in-local-practice). RoomEditor and FamilyHelper share a reviewed deletion path. The interview parser accepts direct, unique requests. `lib/placement/removeRoom.ts` preserves surviving room positions, furniture offsets and object IDs as sections close. The practice store checks protected memories on share and acceptance. SharedRoom reads the optional database capability.
- Migration 14 and its SQL regression are held locally for review, outside the GitHub release. In isolated PGlite with simulated auth and storage, checked transaction rollback against the old editor definition, then applied all 14 migrations and passed all eight SQL suites. No connection to the shared database for these tests.
- Production build and 281 unit tests passed. Nine focused browser cases passed across runs, including practice deletion, Mithu, undo, a saved third-floor kite story, dragging, home transfer and voice simulation. The larger-home case passed on rerun after distinguishing the room summary from the new option after reload.
- Next review database validation and check concurrent edits with two independent sessions before rollout. No physical phone or live test for deletion. No database deployment or form submission.

## Dec 29 · Mithu voice v2

- Committed home interviewer v2 in Sarvam with 1.15× speed, +0.14 pitch, Eager replies and a playful parrot prompt. The previous version remains available. The object voice agent is unchanged.
- One authorized synthetic call with the hosted agent returned audio, a user transcript and a Hindi follow-up. The runner suppressed the delay printout, so no latency number is reported. The test now checks reply audio as well as the follow-up transcript.
- `lib/mithuVoice.ts` processes only incoming 16 kHz home audio. Compared pitch settings offline on the same synthetic reply. The shorter greeting and final pitch effect were added after the live call. `Interview.tsx`, `HomeInterview.tsx` and `Guide.tsx` keep home and device playback separate. Unit tests cover pitch, chunk boundaries and unchanged input. The build and all 273 unit tests passed.
- Next check pauses with a consenting person, especially whether Eager interrupts a speaker who is thinking. A return to Balanced is possible without changing playback speed. No new deployment or outreach.

## Dec 29 · Puja room

The [Blender recipe](../components/scene/models/everyday.py) rebuilds only `public/models/rooms/puja.glb` with the `--puja` flag. [Render and instructions](../components/scene/models/README.md#puja-room). HomeFeature activates the diya glow on a visit. The placement parser separates a prayer plate from a dinner plate and recognizes additional names for the mandir. The room remains one movable memory target.

271 unit tests, the production build and eight focused browser checks passed locally. Chrome loaded the GLB, approved the practice plan and restored the correct wing after reload. Checked the Blender render and the editor alongside a kitchen. Next verify the light and flame effect during a physical phone walkthrough. No production change.

## Dec 29 · Home interviewer branch

- Local work on `feat/shivam-home-interviewer` from `78b88c1`. [Mithu flow and limits](../GUIDED-HOMES.md#mithu-and-the-home-interview). Production is unchanged.
- `components/studio/room` has the interview, animated ringneck, live sketch, change review, room navigation and saved-story handoff. `lib/placement` handles turns, higher-floor sections and target verification. The guide route checks membership for 105B. The interview proxy limits browser sessions to the configured agents.
- Committed Kissa Home Interviewer v1 in Sarvam. The original object interviewer is unchanged. Keep the new ID in local environment configuration. One authorized synthetic Chrome session received audio, a caller transcript and a following agent turn. It used a scripted clip and mocked sign-in.
- 270 unit tests and the production build passed. A full 109-case Chrome run passed before the last mascot and answer correction adjustments. Seven targeted browser checks passed afterwards, including the new simulated voice test for outgoing audio, corrections, delayed responses and stop. The editor test covers the third-floor kite, denial, approval, lost acknowledgement and reload.
- Next check a consenting speaker in a new shared room, recognition during a correction, positioning across devices and speech quality in each advertised language. The hosted voice test and simulated scene test are separate. No live end-to-end result or human feedback yet.

## Dec 29 · Release checks

**Pre-submission check** · [#74](https://github.com/Shivamsinghmer/kissa/pull/74) merged at [4a797aa](https://github.com/Shivamsinghmer/kissa/commit/4a797aa) with six passing checks. Only Markdown changed since #73. The return-visit assertion timed out on the first CI attempt. The exact case passed ten consecutive times locally, and [the failed shard passed on rerun](https://github.com/Shivamsinghmer/kissa/actions/runs/52462306296). The cause remains unconfirmed. Vercel reported success.

- [x] Signed-out checks reached the public repository and site. Chrome at 390 px and 1440 px opened home and login, enforced dashboard sign-in, kept a browser-only story on the second bed, and restored a furnished practice courtyard after Floor plan → 3D → reload. On desktop, the first demo navigation exceeded 16 seconds. A fresh browser with a 45-second allowance completed all steps. These checks did not write to a shared room.
- [x] Confirmed the midnight IST event cutoff. Prepared a private handoff for Janvi with three fictional entry screenshots, the timed script and rehearsal steps. No messages, social claims or final entries sent.
- [ ] Confirm the team’s freeze after the live rehearsal. Verify the final video link and capture the official receipt once the organizers publish the form.

**Production at #73** · [#72](https://github.com/Shivamsinghmer/kissa/pull/72) and [#73](https://github.com/Shivamsinghmer/kissa/pull/73) are deployed together at [d6c2e4b](../TESTING.md#day-5-release-evidence). The saved home reopened through My places with both bed choices visible. After reload Charpai 2 had one answered question with one reply and Charpai 1 had none. No repeat write. Production rejected malformed audio and an exactly 30-second WAV.

**Earlier visit at #71** · In the original account the manual selector opened Charpai 2. A single fictional English reply was saved and verified after reload. The guided list was collapsed. This motivated the change in #73. Preserve that home and use a separate one for rehearsal.

**Local phone** · On Motorola Chrome, the first fixture sign-in timed out while entering the code. A fresh practice run with the form ready passed. Automated touch input moved a quilted bed, swapped its room and moved a radio. After 3D → Keep changes → reload the bed was in the swapped room. The roof appeared in the walk. The expired invitation showed its rejection. The temporary tab, test storage and USB forwards were cleared. This is separate from a four-person rehearsal.

**Merged guard** · #72 checks packet timestamps before forwarding a studio file in `app/api/memory/route.ts` and `lib/server/sceneClip.ts`. Single-track WebM, WAV, MP4, Ogg, MP3, FLAC and ADTS are recognized. The 3.9 MB size cap still applies. Exactly 30 seconds, a longer clip, an unreadable file and an empty recording were rejected before any provider call. A short WebM and 29.999-second WAV passed with mocked responses. See `lib/api.test.ts`, `lib/languages.test.ts` and `lib/testSceneClip.ts`. The README and [rehearsal script](../docs/demo-script.md) describe the judge path, language limits and credits.

**Validation** · The final combined tree passed 260 unit tests, a production build, 108 Chrome tests and the synthetic scene voice check. Real voice quality and translation accuracy require separate human checks.

**Next** · Review the connected editor on the integrated commit, rehearse with all participants, record the actual freeze decision and verify the submission route. No approval is inferred. The five social claims and project update have receipts. Hold the [queued draft](../TASKS.md#day-5--dec-29) and do not repeat either submission.

## Dec 29 · Handoff

Use the [schedule](../DAY-5.md) and [shared checklist](../TASKS.md#day-5--dec-29). The event ends at midnight IST tonight. Confirm the final form, video limit and any earlier cutoff in Discord. Record the release decision, public links and receipt status. The older queue below is historical.

## Floor plan editing · Dec 28

[ArrangePlan](../components/studio/room/ArrangePlan.tsx), [floorBoard](../lib/placement/floorBoard.ts), the layout contract, RoomEditor, 3D walk, family targets and [migration 13](../supabase/README.md#floor-arrangement) now carry each move across views. Local evidence includes 254 unit tests, a production build, the drag and touch case, isolated SQL suites and the shared rollback trial. The original 106-case GitHub run timed out on the large home. Check the three replacement shards and the live save, reload and cleanup record on [PR #68](https://github.com/Shivamsinghmer/kissa/pull/68). The fixed sets and shape changes are documented in [the guide](../GUIDED-HOMES.md#rearrange-a-floor). Outreach remains queued in TASKS.md.

## Repeated labels in the guided home

The editor and walk now use `markerCaptions` to show one count on repeated pieces. Selecting a copy moves the label to that piece. The description and review summaries group identical text. The 250 unit tests include the count and selection case. Check the repeated bucket example on the deployed client. X draft — “Twelve buckets used to give us twelve overlapping labels. Now one count follows the bucket you pick.” Evidence is the fictional local preview and placement test. Unsent. Sarvam social and project forms await approval.

## Rooftop and combined release

See [the full change list](../GUIDED-HOMES.md). The guided editor, room projections, walk and camera support a roof above the living floors. The separate Blender generator exports a terrace and clothesline. See the placement, bounds and guided Chrome tests. The interrupted-save test in `e2e/scene.spec.ts` passed after exercising manual editing and guided retry together. Record final GitHub and live evidence in [PR #68](https://github.com/Shivamsinghmer/kissa/pull/68). Next collect real-device feedback on roof navigation.

X draft — “Where did your family hang the washing? Describe the chhat in Kissa and check the clothesline above the upstairs rooms.” Candidate evidence is a fictional terrace preview. Unsent. Sarvam social claim awaits publication and project update awaits approval. No points claimed.

## Larger homes and courtyard models · Dec 28

Saved homes can grow past four markers and 18 entries. `lib/placement/{room,markers,homeFeatures,guidedHome}.ts` allocates independent footprints while retaining IDs. Use **Add a room** on the desired floor or describe repeated objects. **Find a room** and **Visit a room** expose additional rooms by name on each floor. `RoomEditor`, `FamilyPlan`, `HomeFeature`, `MemoryMarker`, `HouseholdOptions`, `world` and `Walk` use the new paths. Each section retains up to three wings per floor and two floors. Repeated furniture uses named miniature models. The standalone demo is unchanged. Very large descriptions should be split into smaller batches. Supabase guards the whole proposed layout at 1 MiB.

[Migration 12](../supabase/README.md#larger-homes) applied after a verified encrypted backup. All isolated SQL suites passed. The authenticated rollback trial shared and approved 210 objects, attached a story to the last, edited and undid the change, and rejected malformed layouts and nonmember reads. After commit all eight existing layouts, histories, pending previews and function permissions matched. No test records retained.

247 unit tests passed on this branch. The combined family welcome build passed 248 tests, the production build and three [Chrome journeys](../e2e/guided-home.spec.ts), including a 390 px reload and adding another room in section three. Browser tests used fixtures. In Chrome, checked a six-bedroom home with a mango tree, well and hand pump. [Blender sources and previews](../components/scene/models/README.md) cover the revised mango, well, hand pump, bathroom and laundry models. Next deploy the compatible editor before sharing expanded homes with older clients and repeat on two signed-in devices.

X draft — “Six bedrooms, four bathrooms and a study. And outside, the mango tree we used to climb. Kissa’s local build now makes space for more rooms as you describe them.” Evidence available in the fictional Chrome run and Blender renders. Unsent. Sarvam social claim awaits an approved public post. Project update awaits deployment and approval. No points claimed.

## Everyday rooms and the village well · earlier build

The [Blender catalogue and rebuild instructions](../components/scene/models/README.md) cover 17 new GLBs. `everyday.py` exports seven furnished spaces, a mango tree, a water well, a hand pump and seven loose pieces. The guided editor recognises the new English and Hindi names, common variants of hand pump, “kuan” and bedroom typos. A large hall prefers the wider back wing unless a direction was given. Use the named spaces when a stated room count is inconsistent.

`guidedHome.ts`, `homeFeatures.ts`, `FamilyPlan.tsx`, the memory route, the private room editor and the walk share the new placement rules. `HomeFeature.tsx` lifts the pail when visiting the well. The saved layout keeps existing IDs and uses one named marker per extra room, tree, well or loose item. The three standard room types and the pump retain their original contracts. Manual floor editing uses the marker anchors. Each furnished set has one memory target. The earlier four-marker restriction was lifted in the rollout above. New set names use English or Hindi. The client has no unrestricted building generator. No schema or hosted data changes.

244 unit tests passed on this branch. With the family welcome branch included, 245 tests, the production build and both guided Chrome tests passed. A separate Chrome run loaded all 17 new models across fictional homes, reloaded a saved layout, visited the well and showed the raised bucket and its memory question. Provider replies were mocked in the consent test. The larger-home update above covers the subsequent approval and capacity checks.

X draft — “Who drew water from the well? In our Kissa development build, walk past the mango tree, visit the कुआँ and save the story there. We also modelled a hand pump and seven furnished spaces in Blender.” Candidate evidence includes the two Blender renders and the fictional local walk. Unsent. Sarvam social claim awaits a public post. Project update awaits deployment and approval. No points claimed.

## Long descriptions and distinct previews

`FamilyPlan.tsx`, `Voice.tsx`, `lib/placement/description.ts` and the memory route now support 8,000 characters for private home descriptions. The counter shows overflow without cutting pasted text. Device matching shows recognised details while typing. Giving permission sends the description to Sarvam for interpretation. Discarding a draft keeps the text and setting for corrections within the same room.

`guidedHome.ts` and `room.ts` interpret levels, repeated bedrooms, named household pieces and directions. A placement keeps other items and identities intact and must fit the layout. `RoomEditor.tsx` and `app/world.tsx` show the selected floor in 3D and overhead. The existing plan supports up to three wings per floor over two levels. Rooms use kitchen, sitting room and bedroom furnishings. Household models share the four marker slots. Complex or unrecognised requests can still map to the same plan.

239 unit tests passed on the branch. The combined production build and both guided browser cases passed. Checked two fictional descriptions with identical openings over 1,000 characters. The final sentence swapped the kitchen and neem tree and changed the upper rooms. Reviewed four rendered views. Provider schema and forwarding checks use simulated responses. Next check free-form multilingual examples with the live model and consent. No actual family descriptions used.

X draft — “Same opening, different ending. Our Kissa preview tests swapped the kitchen and neem tree and changed the upstairs rooms using only the end of a long description.” Unsent. Sarvam social claim awaits a public post. Project update awaits deployment and approval. No points claimed.

## Private editor access follow-up

The local preview previously had Supabase credentials with shared layouts disabled. Verified the family layout function and authenticated grant, then enabled `NEXT_PUBLIC_KISSA_SHARED_LAYOUTS=1` and `NEXT_PUBLIC_KISSA_REALTIME=1` in ignored local configuration and rebuilt. Both flags must be present at build and runtime for this configuration. No database changes. `components/studio/room/RoomEditor.tsx` now hides unavailable manual editing and offers reload for read-only views. Membership checks remain server-side.

The combined production build, 236 unit tests and both guided editor Playwright cases passed. In the signed-in local preview the room showed Shared room, the setting selector, microphone, description and manual editing. No edits were submitted to the user's room. Check legacy read-only rooms separately before release.

X draft — “Our latest Kissa preview lets family members start with a spoken detail or open the manual editor. We also fixed the misleading edit button on read-only rooms.” Unsent. Sarvam social claim pending a public post. Project update pending release and approval. No points claimed.

## Personalised home preview · feat/shivam-guided-home

In private rooms, `RoomEditor.tsx` and `FamilyPlan.tsx` begin with no assigned rooms. The city option shows the Kissa city render. The furnished example stays behind manual editing. `lib/placement/guidedHome.ts` matches supported objects and room labels locally. Optional Sarvam processing uses the existing memory endpoint for speech and free-form layout interpretation. Recording requires permission. Check the editable transcript before previewing. An unsupported or unchanged description gets a correction prompt.

`app/world.tsx` shows the selected ground-floor wings using the same furniture and object IDs as the walk. Upper rooms remain available in the walk. `Guide.tsx`, `FamilySearch.tsx`, `Voice.tsx`, `Walk.tsx`, `roomText.ts` and `messages/studio/guided.json` carry the interface language through this flow. Personal names and stories remain verbatim. New translations await fluent review.

Standalone checks passed with 235 unit tests, a production build, practice stories, transfer, guided navigation and simulated dictation. With Anshika’s entry changes, 236 unit tests, a production build and four targeted Chrome tests passed. The 390 px sign-in and guided-home sweep covered all 23 interface languages without horizontal overflow. See `lib/placement/guidedHome.test.ts` and `e2e/guided-home.spec.ts`. Repeat with a real microphone, live Sarvam interpretation and a consenting first-time user. No live family data was needed for the browser checks.

X draft — “Tell Kissa there was a kitchen on the left and a neem tree outside. You can check the words, look around the preview and change your mind before sharing it with family.” Unsent. The Sarvam social claim awaits a published link and the project update awaits deployment and approval. No points claimed.

## Guided private homes · feat/shivam-guided-home

`components/studio/room` gives a new family home a guided description, setting choice, preview, saved confirmation and an object list. The manual editor remains available. `components/studio/walk` offers a room directory and successive room visits. `MemoryPanel.tsx` can open the story or question identified by Anshika’s dashboard after matching the saved object. The public studio and demo room retain their controls.

The first local pass completed 232 unit tests, a production build and the guided-home and transfer cases. The combined local build (84efc12 and 822da84) passed 233 unit tests. Nine of ten selected browser cases passed on the first run. The last case exposed inconsistent discard wording. After the fix, all three rerun cases passed, including preserving the description and city choice on discard, reopening a story through its shortcut and opening the kitchen tour. Reviewed mobile images at 320 and 390 CSS pixels. See `e2e/guided-home.spec.ts`. Browser practice data cannot establish how a first-time elder will use a live invitation or a microphone. Original voice storage still requires text and consent.

Proposed X draft — “Dadi can choose a room by name or go straight to the neem tree’s stories. We’re making Kissa easier to use without learning camera controls. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”

The draft covers the two guided-home changes. X is unsent. The Sarvam social claim and project update are held for approval. No points claimed.

## Dec 28 · Connected family home

Work on `feat/connected-family` includes `app/studio.tsx`, the memory and recent-story routes, the room editor, walk and memory components, placement contracts and prompts. Review the new [migration](../supabase/migrations/202612280100_family_homes.sql) alongside [the matching fixture](../supabase/tests/family_homes.sql). The fixed village walk and measured courtyard use the same saved piece IDs. Selecting the same item upstairs or in another wing must open a different story.

[Verification](../TESTING.md#family-home-verification) covers the practice path, signed service calls and local SQL. The live migration and two-account check passed on Dec 28 with the PR build. Check [PR #58](https://github.com/Shivamsinghmer/kissa/pull/58) for production deployment evidence. The [17:08 IST leaderboard](../TASKS.md#day-4-x-posts) showed 301 points, rank 69 and 20 approved posts. Dec 28 outreach is complete.

## Household collection

The [42 Blender additions](../components/scene/models/README.md#household-objects-and-childhood-games) bring the library to 66 models. The [catalogue](../lib/placement/household.ts) maps saved labels to trusted file names. The studio, room editor and memory marker use the existing preview and persistence contract. The four slots include custom markers. The childhood objects are memory prompts, with no game simulation.

Review the model bounds test and the new demo and practice room cases in `e2e/scene.spec.ts` and `e2e/room.spec.ts`. Check a saved room with an older client before release. See [the draft and two held submission checks](../TASKS.md#household-models-and-childhood-games).

## Studio and room language handoff

The studio and object picker use the root `studio` messages supplied in [#52](https://github.com/Shivamsinghmer/kissa/pull/52). The room header now uses the shared language picker. The editor, plan and marker dialog keep object identity independent of localized names. The room test switches a pending edit into Urdu, saves it and checks the same Hindi name and object ID in Bengali and English. A 390 px scan exercised all 23 choices. Manipuri doorway and window candidates were identical, so the interface adds English hints until a fluent speaker reviews them. See [review questions](../REVIEW.md) and [outreach](../TASKS.md#dec-27--1436-ist-leaderboard).

## Shared marker rollout

After [#47](https://github.com/Shivamsinghmer/kissa/pull/47), [#48](https://github.com/Shivamsinghmer/kissa/pull/48) adds courtyard markers, mobile input and the review fixes for dragging and the single visible memory action. The follow-up branch `feat/shared-named-markers` adds markers to the shared layout, room editor, plan and memory selection.

- [Migration 10](../supabase/migrations/202612270100_named_markers.sql) preserves editor permissions and revision handling. It advertises `markerVersion: 1`, validates the name and footprint, and keeps markers out of legacy scene arrays. Existing layouts need no rewrite.
- Verified all ten migrations and four SQL suites in isolated PostgreSQL, including [guest approval and undo](../supabase/tests/named_markers.sql). Encrypted and read back the prior function and layout state before a transactional rehearsal, rollback and live change. The old function matched the repository version. All four saved rooms retained their revisions, layouts, pending changes and histories.
- 214 unit tests, the production build and 79 browser tests passed for the initial shared implementation. [Room tests](../e2e/room.spec.ts) cover preview, discard, reload, movement and undo.
- [PR #49](https://github.com/Shivamsinghmer/kissa/pull/49) deployed on Dec 27. Two isolated laptop Chrome sessions, one at phone width, approved a Hindi marker in a new fictional room. A connection interruption left its move pending. The same accounts rejoined, approved the move, read the story on both screens and undid the move. Both retained the same ID and story at revision 3 after reload and signed out. The earlier Motorola run covered two beds.
- [PR #50](https://github.com/Shivamsinghmer/kissa/pull/50) fixes Chrome's WebM content type in the [speech route](../app/api/memory/route.ts). The local production build passed a live Saaras synthetic microphone test, transcript editing, preview and discard. The combined build passed 215 unit and 79 browser tests. The first hosted run reported all cases passing before the job timed out on shutdown. No assertions were removed. Check the PR for the final run and [the ledger](../TASKS.md#start-here) before sending anything.

## December 27 · Courtyard questions and connected tools

Updated [the studio](../app/studio.tsx) to clear stale answers and reset the sample reader. [Browser coverage](../e2e/room-answers.spec.ts) checks Hindi and English queries, no match and sample re-entry. 210 unit tests, build and 12 focused Chrome tests passed. [Six walkthroughs](../docs/review/day3/README.md) include three successful authenticated tool calls. Verify approvals in the tracker before sending another update.

## Dec 26 · Sarvam editor work

Review `feat/sarvam-memory-tools` separately from shared-room work. [MemoryTools](../components/studio/MemoryTools.tsx) and [Interview](../components/studio/Interview.tsx) extend [the courtyard](../app/studio.tsx). The [story route](../app/api/story-tools/route.ts) uses [server adapters](../lib/sarvamTools.server.ts). The [interview proxy](../app/api/interview) requests signed web sessions. SDK bundling and optional archivist setup live under `scripts/`. No migration.

PR #25 passed 144 unit tests, the production build, 38 browser cases and 25 live checks. The nine-step family self-check uses a stand-in server. [Its runner](../scripts/family-test.mjs) now waits for HTTP shutdown on Windows. See [checks](../TESTING.md) and [the unsent outreach queue](../TASKS.md#story-tools-review-queue). The separate Android test covered local capture and cancellation. Review consent and selected stories before any connected interview.

**Day 1 implementation complete on [main](https://github.com/Shivamsinghmer/kissa/commit/68978dca24da7918249bd2f591f69aac5b887fbc).** The scene contracts, object selection, walkable homes and local editor merged through [#11](https://github.com/Shivamsinghmer/kissa/pull/11). Start Day 2 with the shared room contract below. Older branch notes are historical.

- [x] Recorded the practice architecture decision in [REVIEW.md](../REVIEW.md). Requested Nandi’s review of [PR #23](https://github.com/Shivamsinghmer/kissa/pull/23).
- [x] Verified selection, movement and discard on a physical Motorola Edge 70 Fusion in Chrome. See the [device check](#two-device-check--dec-26).
- [x] Checked the [receipt ledger](../TASKS.md#dec-26-receipt-check) against the public totals. Six posts and feedback are credited. Keep individual links unverified unless Janvi has a matching approval.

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
git switch -c feat/shared-room-editor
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

- [x] Reproduce the existing flow. Enter “Ek bada aangan tha”, “तीन दीवारें”, “Neem + two charpais” and “Radio”. Inspect the accepted asset array and old `kissa:demo:v1` cache. Keep the old reader or provide a tested migration before changing it.
- [x] Add a studio wrapper class. Scope global `main`, `section`, `aside`, `header`, `h1`, form and button rules to the studio’s own elements. Nested invite and memory panels must not inherit absolute positioning. Keep theme variables and Tailwind import available. Check the canvas at 390 and 1280 px.
- [x] Publish a small types PR first. Define `SceneObject` with stable `id`, `asset`, metric coordinates and rotation. Define validated add, move, rotate, resize and attach-opening changes. Include an opening’s parent wall ID and offset. Preserve IDs during moves, reloads and undo. Nandi must be able to validate the same shapes without WebGL.
- [x] Add `selectedObjectId` to studio state. Attach selection to a mesh group, stop event bubbling, ignore orbit drags, clear on empty-ground click and offer a keyboard-accessible object list. For the two beds use separate IDs. Show a temporary local label until Janvi’s export lands.

**Pass** when both beds have distinct identities, selection survives harmless rerenders and the original demo still passes. Send the scene example and selection callback to Nandi and Janvi.

### Day 1 handoff · `feat/scene-selection`

Test the local studio at `/demo` with `KISSA_FIXTURE_MODE=1`. Keep the four prompts above. Pick each bed with the keyboard and by tapping. Preview a 25 cm move. Discard, then keep another move, reload and undo. Verify that only the selected bed moved.

- **Nandi** can review [the shared types PR](https://github.com/Shivamsinghmer/kissa/pull/1). Import `sceneChangeSchema` and `sceneObjectsSchema` from [the merged contract](../lib/contracts/scene.ts). Example for the second bed in `demo-home`, with X/Y/Z dimensions in metres and rotation in radians around Y.

  `{"id":"bed-2","asset":"charpai","x":-1.5,"z":1.75,"rotation":0,"size":[2,0.56,0.94]}`

  A right step proposes `{"type":"MOVE_OBJECT","id":"bed-2","x":-1.25,"z":1.75}`. Real room writes still need UUIDs, authorization, revision and layout checks.
- **Janvi** can exercise `const onSelect: SelectionHandler = (id) => setSelectedObjectId(id)` with `onSelect("bed-1")`, `onSelect("bed-2")` and `onSelect(null)`. The [studio](../app/studio.tsx) supplies the ID. [ObjectPicker](../components/studio/ObjectPicker.tsx) supplies `objectLabel(item, locale)` pending `MemoryPanel`. Keep stories keyed by object ID across moves and language changes.
- **Anshika** can mount other panels alongside the scoped `.kissa-studio` controls. The [scene tests](../e2e/scene.spec.ts) already use `/demo`.
- **Evidence** — [placement](../lib/placement/demo.ts) migrates `kissa:demo:v1` to `kissa:demo:v2` and retains up to 32 confirmed snapshots. The API still receives repeated asset names. `npm run verify` passed with 100 unit tests, a production build and six Chrome tests, including touch emulation at 390 px and mouse input at 1280 px. These checks used fixtures. Physical devices and shared rooms remain unverified.
- **Current status** — The IDs agree across the local fixtures. Rotation, resizing and openings work in the practice editor. The private editor still needs confirmed object snapshots and a live write path.
- **Outreach queued** — The same draft covers the sync with main and the shared ID check. “Which charpai was Dadi’s? In Kissa you can now pick either bed, move it a little, then keep or discard the change. Even after a reload, the demo remembers which bed moved.” The merged project has a receipt. This earlier draft remains unused.

### Courtyard model pack · `feat/courtyard-models`

- This follow-up branch starts at `41babd1` on `feat/scene-selection`. It adds [nine self-contained models and their source recipes](../components/scene/models/README.md). In the demo, select **Add objects → Furnished courtyard → Keep changes**, then select a prop and press **View up close**. Press it again to zoom out.
- `app/world.tsx` and `components/scene/Artifact.tsx` share loaded assets. `app/studio.tsx`, `app/style.css` and `components/studio/ObjectPicker.tsx` provide preview and inspection. `lib/scene.ts`, `lib/catalogue.ts` and `lib/placement/demo.ts` recognise the new props and support 12 objects. No room schema changes. The local placement helper is for the fixed courtyard layout.
- Check `lib/placement/demo.test.ts` and `e2e/scene.spec.ts` for offline placement, full scene reload and camera tests. Re-run `npm run verify` before review. The Khronos validator reported zero errors and zero warnings on all nine files. Desktop Chrome and mobile emulation cover the fixture, not live room storage or physical phone performance.
- Next, agree with Nandi on the shared room representation of the new assets before sending them to live rooms. Use the merged catalogue for the shared room contract.
- X draft, unsent — “What made Dadi’s courtyard hers? The weave of the charpai, a little radio and the matka beside the hand pump. We’ve added nine original 3D models to Kissa’s courtyard demo. Now you can zoom in on the details.” The published walkthrough and project update cover this milestone. See the [submission record](../TASKS.md#day-1-record).

### Neighborhood walk · `feat/courtyard-models`

Start the demo and choose **Explore village** or **Explore city**. Each preset includes a market, street loop and a family plot. An empty studio gets a furnished example for the walk. A studio with accepted objects carries those objects into the courtyard. Leaving the walk restores the editor. The house is a separate local layout. Nearby buildings are scenery.

- Tap the road or walk with WASD. Drag or press arrow keys to look. Tap a marker, press E near a landmark or use **Walk to**. Try Meera at the flower stall and Ravi near the chai stall. **Go home** navigates through the gate. The pump, radio and trunk react to visits. The color of a visited marker changes.
- In **Build house** try “Blue city house, kitchen on the right, bedroom on the left” or “गाँव में नीला घर, दाईं ओर रसोई, बाईं ओर बैठक”. The parser recognises setting, colour and left, rear and right room assignments. A wall closes an unused wing. Review the cutaway, keep or discard. **Undo house** restores a previous plan. Up to twelve confirmed plans live under `kissa:house:v1`. No family text or voice enters that key.
- When Sarvam is enabled, the mic sends a short clip for transcription. Review the text before sending. The server action sends up to four exchanges about the selected object or fictional neighbor for a follow-up. Audio playback uses a local browser voice if available. The offline version uses written question sequences. Conversation history is held in memory until the visit ends. No shared room writes or voice storage.
- [House plan](../lib/placement/home.ts), [walking routes](../lib/placement/walk.ts), [scene](../components/scene/District.tsx), [camera](../components/scene/WalkCamera.tsx), [neighbors](../components/scene/Neighbor.tsx) and [walk controls](../components/studio/walk/Walk.tsx) are separate from Nandi’s API and Janvi’s memory panel. Before public hosting agree on authenticated access and provider usage limits, then integrate room permissions and the consent flow.
- The production build, 108 unit tests and nine Chrome checks passed locally. The guide was tested using mocked provider replies. Browser tests run in fixture mode. Live voice, physical phones and multiplayer remain unverified.
- X draft, unsent — “Start in a village lane or a city market. Walk home, choose which side the kitchen was on and stop by the hand pump. What’s the first detail you remember about your grandparents’ home?” Project and social updates await authorization and public evidence. No submission or points confirmed.

## December 26 · Connect a real room

- [x] Add `/room/[roomId]`. The demo keeps its separate state. In a real room, use Nandi’s `getScene` and `subscribeToRoom`. Show loading, denied, offline and retry states. Reset selection and unsubscribe on room change. Ignore late responses from the previous room. Verified separate host and guest sessions.
- [x] Use a 24 × 24 m working area with 0.25 m snapping. Clamp floor dimensions, anchor walls to the resized edges and reject intersecting furniture and unsupported openings. Add a doorway, window and labelled kitchen entrance. Keep the old seven assets working without GLB files.
- [x] Show a local preview and accessible summary. Practice approvals and undo use a per-room Web Lock. Tests cover interrupted writes and stale tabs.
- [x] Mount [RoomNavigation](../components/invites/RoomNavigation.tsx) and the host invite dialog in [RoomEditor](../components/studio/room/RoomEditor.tsx).
- [x] Read full layouts without re-placing objects. Preserve the server’s IDs, transforms, wall links, opening sizes and offsets. Keep legacy snapshots read-only.
- [x] Wire `proposeScene`, `reviewProposal` and `undoScene` to a versioned editor contract. Compare pending and confirmed layouts, verify decisions with a fresh read and reload after a conflict. Exercise this with practice clients.
- [x] Provide Janvi a confirmed selection in [RoomEditor](../components/studio/room/RoomEditor.tsx). `memoryTarget` contains `roomId`, `objectId` and localized `objectLabel`. It clears while previewing, saving or reviewing. Mount her React panel when its export lands.
- [x] Connected the [live client](../lib/client/kissa.ts) and [versioned route](../app/api/rooms/%5BroomId%5D/layout/route.ts) on a separate integration branch. The development project passed the [SQL rollback suite](../supabase/tests/editor_layouts.sql).
- [x] Verified current decision rights and reconnect behavior locally. [Refresh tests](../lib/placement/roomRefresh.test.ts) cover slow reads, reconnect with an outstanding request and membership loss. [Database checks](../docs/review/shivam/room-journey.sql) include guest approval and undo, guest invite refusal, revoked access, an unrelated account and a story following the second bed.
- [ ] Nandi’s review of [PR #26](https://github.com/Shivamsinghmer/kissa/pull/26) remains requested. Confirm active-member decision rights and the [geometry guard](../supabase/migrations/202612261510_layout_geometry.sql). The rollout is documented separately from review.
- [x] Tested the private room, invitation, discard, approval, reload, interrupted save, retry and undo on two devices using Anshika’s entry screens. Verified Janvi’s confirmed ID and label for both beds. Teammate review remains separate.

**Production follow-up** · [Day 2 results](../docs/day-2-live-check.md). The [physical Android repeat](#live-phone-check) reached revision 3 on Dec 27 and exposed a delay in clearing the dashboard. See [Resend setup](../docs/resend.md) and [queued outreach](../TASKS.md#resend-sign-in-delivery).

**Pass** when a discarded wall never becomes saved and refreshing after acceptance shows a single wall. Test a connection loss during approval.

**Review follow-up** · `feat/room-persistence-integration` after `6292969`. The production build, 156 unit cases and 39 Chrome cases passed. [useRoom.ts](../components/studio/room/useRoom.ts) no longer replaces a slow request on every polling interval. The two original SQL rollback tests and the proposed journey test passed in isolated PostgreSQL with simulated identities. The [review notes](../REVIEW.md#decision-for-nandi--pending) describe the tested policy and candidate SQL. [Outreach](../TASKS.md#room-review-follow-up) is queued. The shared database and hosted flags are unchanged.

### Shared room editor · `feat/shared-room-editor`

Open `/room/demo-home` twice in the same browser profile. Add a wall in the first tab and choose **Share preview across tabs**. In the other tab choose **Compare with saved room → View preview → Discard**. Both tabs should remain on revision 0. Share a different wall, approve it, reload both tabs and undo once. Expect one wall at revision 1 and an empty courtyard at revision 2. **Keep changes** still saves a local edit directly. A practice invitation is limited to one browser profile.

**Contract for Nandi’s review** — [sharedRoom.ts](../lib/placement/sharedRoom.ts) exports `ConfirmedLayout` and `RoomPort`. The integration branch uses a dedicated layout endpoint. The older transform endpoints remain separate.

- Return `layoutVersion: 1`, `roomId`, `revision`, ordered `objects`, `canEdit`, `canUndo` and an optional `pending` containing `id`, `baseRevision` and proposed `objects`. Only advertise editing after membership, persistence, review and undo work. Enforce authorization on the server. Approval policy is pending in [REVIEW.md](../REVIEW.md).
- Use [scene objects](../lib/contracts/scene.ts) in metres and radians. New private IDs are UUIDs. Openings reference a wall and offset. A kitchen door carries `kitchen: true`. Keep the two beds in stable order for numbering. Key memories by room and object ID.
- `proposeScene` sends the complete ordered candidate layout as the changes array. Only one pending proposal per base revision is supported. Approval atomically replaces the layout, including removal of closed openings. Discard removes only the proposal. Undo restores the previous layout. Approval and undo each advance one revision. Return a snapshot and make the same layout available immediately to `getScene`. Notify subscribers on proposals and decisions.
- Enable `NEXT_PUBLIC_KISSA_SHARED_LAYOUTS=1` and `NEXT_PUBLIC_KISSA_REALTIME=1` for both build and start on the migrated development project. Use two separate signed-in accounts. Existing asset-only scenes remain read-only. Never record tokens or invitation links in screenshots.

**Checkpoints** — [Placement and connection tests](../lib/placement/sharedRoom.test.ts) exercise stale approval, lost replies, legacy reads and interrupted writes. The practice branch passed 139 unit tests, the production build and 37 Chrome scenarios. The [practice host and guest](../e2e/scene.spec.ts) share a browser profile. See the separate device results below.

### Two-device check · Dec 26

Tested [377d577](https://github.com/Shivamsinghmer/kissa/commit/377d577) with Chrome on a Windows laptop and a Motorola Edge 70 Fusion running Android 17. The local production build ran over USB with the shared development Supabase project. Both devices signed in via separate email accounts. The suite passed 153 unit tests and 39 Chrome cases.

| Revision | Observed outcome |
|---|---|
| 0 | Laptop created a fictional private room. The phone joined with a one-use link and had no Invite control. Laptop compared the phone’s left wall with the saved empty room and discarded it. Both stayed empty. |
| 0 | Laptop shared a back wall. The phone test aborted just the approval request before delivery. The phone warned that it could not confirm. Reloading the laptop still showed a pending preview. |
| 1 | Phone retried. Both devices reloaded with one back wall, identical object ID and label, and no left wall. |
| 2 | Laptop undid the wall. Both reloaded empty. |
| 3–4 | Phone proposed a furnished courtyard and then moved only Charpai 2 right by 25 cm. Laptop approved both changes. After reload X changed from −1.50 to −1.25 m for bed two alone. Both IDs stayed stable. The memory target cleared during preview. |
| 5–6 | Phone undo restored the beds. Laptop undo restored the empty room. Both devices reloaded at revision 6. Reusing the consumed invite was refused. |

The phone also passed the local 25 cm preview and discard check. This run did not simulate a full network outage or attach a story. Janvi can use the confirmed selection when her panel lands. Keep the hosted feature off until review.

On the signed-in Motorola, the scene command opened a physical audio track. The first check expected English while the controls switched to Hindi. The bilingual rerun cancelled the recording and verified that the track ended and no POST was attempted. Uploads were blocked throughout. All temporary USB forwards were removed after testing.

**Published** — [Day 2 practice room preview](https://x.com/ShivamSinghMer/status/2136708148409090551) links to [PR #23](https://github.com/Shivamsinghmer/kissa/pull/23). Sarvam acknowledged both submissions on Dec 26. See [the tracker](../TASKS.md) before counting points or sending another update.

## December 27 · Build from conversation

- [x] Add an explicit microphone control for a scene command, distinct from Janvi’s stored story recorder. Show recording state, stop/cancel, handle denial or a busy phone mic, release tracks and keep typing available. Use short clips within the existing route limits.
- [x] Submit the clip for transcription. Let the person fix names before interpretation. Preserve original text beside an optional translated caption. Disable duplicate sends and let the person retry failures.
- [x] Ask which charpai to move and keep its ID through preview and acceptance.
- [x] Offer a named 3D marker in the demo for an unknown item. Require an explicit preview and confirmation. Empty or invalid output leaves the saved scene alone.
- [x] Mount the memory panel from a confirmed object, scope drafts by scene and object, and refresh stories and replies on save. See [browser coverage](../e2e/family-integrity.spec.ts).
- [x] Verified the new marker, touch rotation, focus and Hindi and English playback on the Motorola using the local build. Keep the nested language provider until Anshika supplies studio messages at the root.

**Pass** when a question attached to bed two stays on that bed after it moves. Document any unavailable live functionality.

### Live phone check

On Dec 27 a laptop running Chrome and a Motorola Edge 70 Fusion running Android Chrome used separate fictional accounts on [production](https://kissa-sage.vercel.app). The phone had a separate temporary browser context. Both test accounts were signed out. No personal sessions were signed out.

| Step | Result |
|---|---|
| Join | No room title or layout before joining. Reloading the invitation waited for consent. Replay failed. The guest had no Invite control. |
| Revisions 0 and 1 | The laptop discarded a wall proposed by the phone. The phone approved the furnished courtyard. Both reloaded with the same ID for Charpai 2. |
| Revision 2 | The phone added a fictional story, the laptop asked a question and the phone answered in Marathi. The phone approved moving Charpai 2 right by 25 cm. Only the second bed showed that thread on both devices after reload. |
| Revision 3 | The phone undid the move with the laptop offline. The laptop caught up on reconnect. Both reloaded at the original position with the same ID and thread. |
| Revocation | Disabled exactly one new fictional guest membership in this test room. The open phone lost its room title, layout, panel and story. The dashboard still showed the title after a 50-second wait and then cleared automatically. Both stayed clear on reload. The host retained revision 3. |

**Follow-up for Anshika and Nandi** · Check dashboard refresh on Android when a tab stays open without receiving a focus event. The delayed listing did not restore access. Review member permissions separately. The fictional room and accounts remain in the project.

### Local marker and voice checks

`feat/named-3d-placeholders` starts at `f41a5e4`. In `/demo`, try “Add a sewing machine” or choose a marker under **Add objects**. Edit the label, preview, discard or keep, then open **Voices** and add a memory. Use **Play voice** to hear the latest entry. The physical phone showed the label and kept selection through a touch drag and close-up. Sarvam audio playback started for synthetic Hindi and English text. The inline scene mic was visible. Capture, cancellation, retry, editing, consent and denial used automated test doubles in this run.

- [Studio](../app/studio.tsx), [marker dialog](../components/studio/MarkerDialog.tsx), [dictation](../components/studio/BrowserDictation.tsx) and [styles](../app/style.css) handle input and approval. Browser dictation needs consent when Saaras is unavailable. Typing remains available.
- [Marker placement](../lib/placement/markers.ts), [history](../lib/placement/demo.ts), moments and walk placement keep up to four separate labels and IDs. [3D markers](../components/scene/MemoryMarker.tsx) appear in the editor, Voices and walk views. Only catalogue assets go into scene requests.
- The key-free demo restores approved layouts locally. With authentication configured the demo layout is temporary. Demo stories last for the session. Private layouts now support confirmed markers via the [shared marker rollout](#shared-marker-rollout).
- Passed 213 unit tests, the production build, 77 Chrome scenarios with three workers and `node e2e/scene-voice.mjs`. See [placement tests](../lib/placement/markers.test.ts) and [mobile flows](../e2e/scene.spec.ts). [Outreach](../TASKS.md#day-3-phone-and-marker-checks) remains unsent.

## December 28 · Prepare for a family session

### Measured early on December 27

The local production build at `307f5e5` ran in fixture mode over USB port forwarding on a Motorola Edge 70 Fusion, Android Chrome 159, 452 × 854 CSS pixels. One run measured 238 ms to the load event and 574 ms until the demo canvas was present with the viewport reporting ready. Choosing a furnished courtyard took 6 ms from the selection event to insertion of the preview controls. These are local DOM timings. They do not measure final texture paint, network latency on a public connection or AI inference.

- Android Chrome received touch events at both bed positions. Resetting the camera after inspecting bed two kept it selected. Tapping the original position selected bed one again. The marker form received input focus and [the saved marker](../docs/review/shivam/day4-phone.png) retained its Hindi name. The [211-character Hindi passage](../docs/review/shivam/day4-caption-phone.png) fit in 387 × 120 CSS pixels with matching content dimensions. No real family data was used.
- The [canopy check](../docs/review/shivam/foliage.png) used desktop Chrome at 1100 × 760. The label remained visible over the neem leaves and its wrapper ignored pointer events. The [model test](../lib/placement/modelBounds.test.ts) checks all 24 GLBs against metre-based envelopes and ground pivots. See [source and bounds](../components/scene/models/README.md#source-and-use).
- Reduced motion now takes the same checked route without intermediate walking frames, removes camera bob and looping steam, and switches furniture directly to its usable end state. Normal motion still uses the shared geometry and the existing loading fallbacks.

### Floor plan return

Janvi saw incomplete walls and foliage for about ten seconds in a shared courtyard. In the local fixture on `86acc73`, every round trip replaced the canvas and the original WebGL context was lost. The ten-second duration did not reproduce here.

`components/studio/room/RoomEditor.tsx` keeps one world for the populated room. `app/world.tsx` hides it, disables input and pauses rendering while the SVG plan is active. `room.module.css` reserves the same minimum height in both modes on phones. [The regression](../e2e/room.spec.ts) checks canvas identity, WebGL availability, bed selection and revision at 390 and 980 CSS pixels.

On a Motorola Edge 70 Fusion at 452 × 854 over USB, the three local returns measured 332, 317 and 322 ms before the change and 22, 15 and 17 ms after. The probe measured from the 3D click to the animation frame following visibility of a sized canvas. It does not measure final GPU paint. The new touch run kept one canvas with no context loss. Desktop Chrome at 980 × 1690 also kept the canvas through three switches. Both showed the complete courtyard and a kitchen entrance preview. Discard left revision 1 unchanged. Temporary storage and USB forwarding were removed.

`npm run verify -- -- --workers=3` passed 229 unit tests, the production build and 100 browser tests. The [live retest](../TESTING.md#day-4-release-evidence) on `b386b19` kept the canvas on all three Motorola returns at 22, 18 and 17 ms. The separate ten-second observation passed. Repeat on Janvi’s device with the same browser mode. Select Neem tree, orbit, alternate Floor plan and 3D three times, then preview a kitchen entrance and discard. Record any missing surfaces, camera jump or lost selection. See the [held draft and submission checks](../TASKS.md#dec-28--connected-family-home).

### Four-person rehearsal still required

The [automated laptop and Motorola check](../TESTING.md#day-4-public-device-check) reached revision 5 on the public site. Both test accounts and the room were removed. Start the human rehearsal with a new room. The keyboard change in `app/room/[roomId]/page.tsx` and regression in `e2e/scene.spec.ts` shipped in [PR #59](https://github.com/Shivamsinghmer/kissa/pull/59). The public Motorola test saved one story with the keyboard open and found it only on Charpai 2 after reloading. Check the [post and both Sarvam receipts](../TASKS.md#dec-28--connected-family-home) before any follow-up.

Shivam confirmed Nandi checked access and quotas. [PR #60](https://github.com/Shivamsinghmer/kissa/pull/60) passed all four checks and merged as `77a1afc`. Vercel showed that commit on [production](https://kissa-sage.vercel.app). The local run of `npm run verify -- -- --workers=3` passed 229 unit tests, the production build and 98 fixture browser tests, including expired invitations and interrupted approval. The public landing page opened the demo and its room plan.

**Keep tomorrow’s room separate.** In the signed-in dashboard, Shivam has a fictional Dec 29 return room. The approved furnished courtyard reopened at revision 1. After a full reload, Charpai 1 had zero questions and Charpai 2 had one unanswered question. No invites were sent. At 08:00 IST tomorrow, reopen it from My places, answer on Charpai 2 and check both beds after reload.

Use a different blank room on the live site for this rehearsal. Use two signed-in accounts. A practice preview only shares data within one browser profile.

| Step | Action and expected result | Observed result |
| --- | --- | --- |
| Join | Shivam and Anshika host on the laptop. Nandi and Janvi check on the phone that the private invite hides the title until joining. Share the invite privately. | Pending |
| Edit | Discard the first wall and confirm an empty room. Preview two charpais on the laptop and approve on the phone. Compare revision and bed identities. | Pending |
| Reply | Ask a fictional question on Charpai 2, reload both devices, answer on the phone and check the reply is absent from Charpai 1. | Pending |
| Recover | Swap operators on both devices. Interrupt one save, reconnect, check the revision before retrying and verify a single change with the same bed and thread after reload. | Pending |

Record the time, devices, network, revision, object match and result without private links. Stop on lost edits or access leaks. At 20:00 IST record the actual main commit, deployment, blockers and any critical fixes permitted after the freeze.

- [x] Test touch selection, camera reset, long Hindi captions and keyboard focus on a real phone. Measure initial load and preview latency. Record device and network with results.
- [x] Check supplied asset licences, scale and bounds. Keep original procedural fallbacks and share geometry. Respect reduced motion. Verify object markers remain readable behind foliage.
- [x] Confirm access and quotas, verify deployment and prepare the next-day question.
- [ ] Run the [two-person journey](../CONTRIBUTING.md#merge-sequence-and-fallback) with all four participants. Fix blocked saves and lost edits before visual polish.
- [ ] Record freeze evidence at 20:00 IST. Keep the rehearsal result separate from automated checks.

## December 29 · Ship the verified experience

- [x] Reopen yesterday’s room and answer a question. Check both beds after reload.
- [ ] Resolve any critical rehearsal defects and confirm release with Nandi after integration.
- [x] Updated the public README, judge steps, licence credits and limitations. Checked the live site and demo signed out.
- [ ] Consolidate handoffs by noon and rehearse the two-minute story with Janvi at 13:00. Check video permissions and the complete package signed out before submission.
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

## Two storeys and story languages

The [shared handoff](../HANDOFF.md#two-storeys-and-story-languages) records the files, test evidence, draft and remaining checks for the two-storey walk and 23 story language options. Run [the house and captions scenarios](../e2e/storeys.spec.ts) after editing either flow. Check a phone with native fonts and a real microphone next. Coordinate the shared language migration before testing authenticated writes.

## House furniture handoff

On `main`, start at **Explore village → Walk to**. Try the cooker in the kitchen, the lamp in the bedroom and the family album in the sitting room. Change a wing in **Build house**, keep it and reopen the walk. See the [Blender guide and preview](../components/scene/models/README.md) for the 12 new models and their controls.

- `lib/placement/interiors.ts` holds sizes, questions and action labels. `home.ts` and `walk.ts` place the two room shapes and find clear approaches. Room furniture stays separate from the courtyard data sent to shared rooms.
- `components/scene/RoomAction.tsx` and `Artifact.tsx` animate named model parts. `components/studio/walk` handles action state, prompts and follow-ups. Preserve Blender pivot names when changing a mesh.
- Local verification passed 112 unit tests, the production build and 11 Chrome tests. All 24 GLBs passed the Khronos validator. English and Hindi controls were exercised in fixture mode. Try the controls on a physical phone next. Live voice and shared persistence still need separate verification.

BRX Devs published the [walkthrough](https://x.com/ShivamSinghMer/status/2136420282776871073) and [rank snapshot](https://x.com/ShivamSinghMer/status/2136420524511363306). Sarvam acknowledged both posts and the project update. See the [shared log](../TASKS.md) before taking any further action. The next check is public approval of the team name and points.

## Room plan and scene commands

On `main`, start with [the local room](http://127.0.0.1:3000/room/demo-home). Add a back wall, discard and reload. Repeat and keep it. Select the wall, add a kitchen entrance, select **Keep changes**, then undo. In a furnished layout use **Floor plan** to drag Charpai 2 and **3D** to inspect the change. The [geometry](../lib/placement/room.ts) and [history](../lib/placement/roomStore.ts) belong to this room only. [RoomEditor](../components/studio/room/RoomEditor.tsx) and [useRoom](../components/studio/room/useRoom.ts) keep local and private data separate.

At `/demo`, keep both beds, then preview “Move the charpai right”. Select bed two. With Sarvam enabled, record the command, stop, correct the transcript and preview. [Voice](../components/studio/walk/Voice.tsx) releases the mic and keeps a failed clip in memory for retry. [The command test](../e2e/scene-voice.mjs) exercises this using a synthetic device.

- The production build, 117 unit tests, 17 Chrome tests and separate simulated microphone check passed locally. The browser tests cover a denied private link, disrupted storage, two tabs, reload, opening undo, rotation and Hindi at 390 px. Physical devices and private room reads still need verification.
- Live proposal, review and undo remain open. The dashboard and invite dialog shipped in #20. Coordinate the object panel with Janvi. See the December 26 checklist above.
- X draft, unsent — “Was the charpai closer to the neem tree? Kissa now asks which bed you mean. Move it on the floor plan, check it in 3D and keep the change when it feels right. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”
- See [the tracker](../TASKS.md) for the project receipt and unused drafts. Check approvals before claiming points.

## Dec 29 · Connected room removal

[Live evidence](../TESTING.md#release-verification) supersedes earlier local-only notes. Migration 14 is installed. Both floor tests passed through undo. Check the production player after deployment. Keep [submission](../docs/FINAL-SUBMISSION.md) on hold.

## Dec 29 · Mithu review follow-up

The `FamilyHelper.tsx` change keeps pending writes separate from the visible review. The existing request IDs still protect retries. Success shows a dismissible message and a deliberate **Open memories** action for a story. The editor toolbar now styles only its own header. See [regression steps](../TESTING.md#responsive-room-and-landing-checks) and `e2e/interview.spec.ts`. Recheck a slow live save after deployment.

## Dec 29 · Household vocabulary

On `feat/mithu-local-object-names`, see lib/placement/objectWords.ts, placementTerms.ts, guidedHome.ts and interview.ts for catalogue aliases, floor context and placement. FamilyHelper and RoomEditor pass the last inspected room into a review. The room guide route includes object vocabulary in both Sarvam prompts. Coverage is in objectWords.test.ts and e2e/interview.spec.ts. Check TESTING.md before publishing. Remaining checks include fluent review of regional terms and real voice recognition.

## Walkthrough and replacement follow-up

Updated studio/walk, FamilyHelper, RoomEditor and placement preview logic. The controls guide and explicit bedroom-to-bathroom swap have fixture browser coverage in e2e/interview.spec.ts and protection checks in removeRoom.test.ts. Local tests and build passed. Physical phone and fluent review remain open.
