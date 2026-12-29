# Verification

## Judge entry and Mithu chat

1. In a clean signed-out browser choose the courtyard link on the homepage. Check the label in English, Hindi and a right-to-left language. The narrow screen test in `e2e/entry.spec.ts` checks all 23 choices. Open **Sample courtyard** and exit it. Confirm the text field returns and complete the [judge steps](README.md#sixty-seconds).
2. In a fictional two-storey home leave the upper floor blank. In **Ask Mithu**, type “In the upper floor, create a puja room and a store room.” Both rooms must appear in the same review. Approve once and reload. Check the ground floor is unchanged. Ask to remove the upstairs store room and cancel. Both rooms must remain.
3. `lib/placement/interview.test.ts` covers other phrasings, a simulated translated response, a new fifth floor with rooms, explicit removal, cancellation safeguards and attaching a story to a new kite followed by a second story on the same ID. No live Sarvam credits or family records are required.

## Saved floors and mobile walking

Local branch `fix/walk-saved-storeys` uses fictional places. The 361 unit tests and production build passed. The three additional regression tests sample the stair route in both directions, check the label for an empty upper landing and preserve an outdoor pump’s position in a three-storey description. The guided home, interview and storeys files passed 14 Chrome scenarios. No real account, microphone, provider credits or shared database changes were needed.

1. In `e2e/guided-home.spec.ts` create a five-storey home, save it and reload. Confirm five living levels plus a rooftop. Check that Study and Dining room have successful GLB responses on their named floors. Inspect the street, phone and roof captures. Switch between the map and walk, then use the stairs to reach the rooftop and return.
2. For a floor with six bedrooms, check that **Find a room** opens the later bedrooms by name. Reload, add a dining room, save and return to it. Extra rooms must not increase the building height.
3. In `e2e/interview.spec.ts`, send “Add a storeroom in behind the kitchen in the ground floor.” from upstairs. Confirm a single ground-floor back wing after approval and reload. Check the earlier upstairs edit is unchanged. Unit cases also cover a full view, an occupied back, a missing kitchen, ambiguous kitchens and Hindi wording.
4. On a physical phone, repeat tap, hold, release, cancel and automatic walk interruption. Confirm the arrows leave the nearby story controls reachable. Chrome touch emulation is the local evidence so far.

## Responsive room and landing checks

Local Dec 29 results on `feat/landing-family-story` include 299 passing unit tests, a production build and all 117 Chrome tests in the full run. After reserving the third line for the mobile player, the production build and eight focused tests passed. Those eight include a new check for steady playback controls, the radio shortcut and both closing scenes. See the [landing rehearsal](components/ui/REHEARSAL.md). No new live site or device pass is claimed.

Use a fixture build with fictional details. The browser checks use Chrome, simulated viewport sizes and local storage. No private recordings belong in the repository.

- From a new home, skip the interview, describe a kitchen on the left and keep it. Choose **Hear or share a memory**. Open the pressure cooker, then the spice cupboard. Check the full heading, close button, both tabs and **Add a story**. At 1280 × 580 and 1600 × 724 this is a side panel. At 320 × 568 it is a bottom sheet. There should be no horizontal scrolling. See `e2e/guided-home.spec.ts`.
- Tell Mithu “Every evening we played cricket in the courtyard.” Approve once. During a delayed write, the same suggestion stays visible with editing disabled. Success returns to the home. No memories dialog should open until **Open memories** is pressed. Check one story after a retry and reload. See `e2e/interview.spec.ts`.
- In the empty demo at 320 × 568 and 844 × 390, check the location selector, prompt, sample button and composer for overlap. On very short screens scroll vertically to reach captions. See `e2e/studio.spec.ts`.
- The responsive sweep covered 25 states at 320 × 568, 390 × 844, 768 × 1024, 844 × 390, 1024 × 768, 1280 × 580 and 1600 × 724. These included the landing and demo, sign-in and code, onboarding, dashboard, settings, creation, interview, description and preview, guided and manual editing, invitations, joining, floor plan, walk, visits, memories, story entry, Mithu and the saved state. This is viewport coverage, separate from a physical phone or a family rehearsal.

## Day 5 release evidence

### First story on a slow connection

**Separate return-visit race** · In [the return check](e2e/return-visit.spec.ts), adding one second of latency to the browser storage lock showed that the previous assertion matched the draft textarea. Reload then interrupted the pending save. The test now waits for the saved question article and reply paragraph, verifies the first dialog closes, then checks a single visible reply on the second bed after reload. The same delayed-write experiment passed. This finding concerns the automated check. Avoid refreshing while a save is in progress.

On the [post-merge run for #74](https://github.com/Shivamsinghmer/kissa/actions/runs/52464171885), the canvas check timed out after saving a first story. Eight normal local repeats passed. Holding back the Voices JavaScript chunk reproduced a blank courtyard on `4a797aa`. This establishes a rendering gap without establishing why that particular runner timed out.

The [studio](app/studio.tsx) now keeps the regular courtyard mounted until the new renderer is available. The [browser case](e2e/scene.spec.ts) holds chunk requests while saving, checks for a visible canvas, releases the requests, waits for the Voices renderer and checks the second bed. Three local repeats passed, as did the separate delayed-chunk probe, 260 unit tests and a production build. No shared room or family recording was used.

**29 Dec 2026 · [d6c2e4b](https://github.com/Shivamsinghmer/kissa/commit/d6c2e4b)** · [#72 CI](https://github.com/Shivamsinghmer/kissa/actions/runs/52456303833) and [#73 CI](https://github.com/Shivamsinghmer/kissa/actions/runs/52457891196) passed. The earlier main run was cancelled when #73 landed. The [combined main workflow](https://github.com/Shivamsinghmer/kissa/actions/runs/52458917696) passed all three shards. Vercel reported success.

| Scope | Observed result |
| --- | --- |
| Final source tree | 260 unit tests across 46 files, production build, 108 Chrome tests and [synthetic scene voice](e2e/scene-voice.mjs) passed. Covered correction, retry, denial, cancellation and localized controls. The documentation refresh repeated the unit suite and build in fixture mode. |
| [Audio boundary](lib/api.test.ts) | A short WebM and a 29.999 s WAV passed with a mocked provider. Empty, malformed, 30 s and 45 s cases were rejected before forwarding. Production returned HTTP 400 for malformed input and a synthetic 30 s WAV. No new paid success check. |
| Signed out on [production](https://kissa-sage.vercel.app/) | Chrome at 360×800, 390×844 and 1440×930 opened home, login, protected dashboard, demo and practice. Kept a furnished courtyard, switched Floor plan → 3D and reloaded. No uncaught page errors. Voices kept the scene visible before the first story. A browser-local story stayed on the second bed. |
| Language and layout | All 23 picker names matched their tooltips and linked disclosures at 360 px and desktop. Checked English, Hindi, Tamil and Urdu at 390 px. No horizontal page overflow. At 360 px the header shortened and the placeholder clipped. Actions remained reachable. Translation and pronunciation still need fluent review. |
| Signed in on production | The original account answered one fictional question on Charpai 2 under #71. After #73, My places reopened the guided choices without manual editing. Reload preserved one answer on that bed and none on Charpai 1. No second write. See [the regression test](e2e/return-visit.spec.ts). |
| Physical Motorola | [Local practice checks](team/SHIVAM.md#dec-29--release-checks) covered touch edits, room swap, persistence, roof walk and expired invite. The production viewport checks above used desktop Chrome. [Janvi’s earlier physical retest](https://github.com/Shivamsinghmer/kissa/pull/67) covered three successful 3D returns. |

Use a different fictional home for the [four-person rehearsal](DAY-5.md#two-distinct-runs). Record the tested commit, devices, revisions, duplicate count, failures and retests. The rehearsal, newcomer observations and relative’s return remain open.

## Floor plan checks

Run `npm run verify` for the full local suite. GitHub runs unit tests and a production build on each of three machines. Each runs one Playwright shard with one browser worker. All shards must pass. The [drag test](e2e/arrange.spec.ts) checks a blocked move, a bed, a whole-room swap, a touch drag at 390 px, both floors, saving, reloading and undo. Touch emulation is separate from hardware testing. [Database evidence](supabase/README.md#floor-arrangement) covers shared approval. After deployment, verify the same bed on reload in a fictional home and remove the test records.

## Guided family homes

PR [#68](https://github.com/Shivamsinghmer/kissa/pull/68) combines both UX branches. The local production build passed. The unit suite passed 250 tests including the last change to group identical labels without losing selection. Four guided Chrome journeys passed, including a saved rooftop clothesline, intact upstairs rooms after reload and the roof walk. The wider local pass exposed an old assumption that a new home opens in manual mode. The corrected two-tab test opens manual editing explicitly and checks guided approval after reload. It passed with the interrupted write, unchanged revision, retry and undo assertions. See the PR for the full CI result.

- Run `npm run verify` on a clean checkout with `KISSA_FIXTURE_MODE=1`. Entry, dictation and playback cases live in [entry](e2e/entry.spec.ts) and [place listening](e2e/place-listen.spec.ts). [Guided home cases](e2e/guided-home.spec.ts) cover revising a description, microphone consent, an editable transcript, reopening a memory and growing a house across three sections at 390 CSS pixels.
- [Placement tests](lib/placement/sections.test.ts) cover 210 markers, repeated outdoor models, stable IDs, independent footprints and rejection of invalid sections. [SQL trial](supabase/tests/home_sections.sql) checks authenticated approval and undo with a story on the final marker. [Rollout evidence](supabase/README.md#larger-homes) includes the existing-layout checks.
- For deployment verification use only a fictional account and the [example](README.md#build-your-family-home). Confirm each section, the outdoor GLBs and the saved result after reload. Add another room, reload and verify it remains. Check the dashboard and remove only the temporary records. Record results in the release PR. Browser fixtures alone do not verify production persistence or pronunciation.

## Day 4 release evidence

| Check | Result and limits |
| --- | --- |
| Merged build | [GitHub verification for `b386b19`](https://github.com/Shivamsinghmer/kissa/actions/runs/52288997221) passed 232 unit tests, a production build and 100 browser tests. This commit includes [#63](https://github.com/Shivamsinghmer/kissa/pull/63), [#65](https://github.com/Shivamsinghmer/kissa/pull/65) and [#64](https://github.com/Shivamsinghmer/kissa/pull/64). |
| Floor plan → 3D | After [deployment](https://vercel.com/shivamsinghmers-projects/kissa/8rsi75Cg15C6F8PZcqbRgdBZHhLH), three touch returns on Motorola Edge 70 Fusion Chrome at 452 × 854 took 22, 18 and 17 ms from click to the frame after the canvas became visible. This measures browser visibility. Screenshots showed intact walls and neem foliage on return and ten seconds later. Selection and the WebGL context survived. Discarding a kitchen entrance kept revision 1. |
| Scope of the 3D retest | The [live practice editor](https://kissa-sage.vercel.app/room/demo-home) also passed at 980 × 1690 in desktop Chrome. The previous build replaced the canvas on all three desktop returns. Janvi’s original shared room and device still need confirmation. The [two-account check](#day-4-public-device-check) was a separate run. |
| Physical voice notes | [Janvi’s Samsung and Motorola session](tests/usability/2026-12-28-family-session.md) used separate accounts. After withdrawal and reload, the player disappeared and the text remained on the neem. See [separate storage tests](#production-verification) for expiry and cleanup. |
| Entry and consent | [#66](https://github.com/Shivamsinghmer/kissa/pull/66) initially [failed on keyboard entry](https://github.com/Shivamsinghmer/kissa/actions/runs/52291452183). The test now targets Invite in the named dashboard card, avoiding the outgoing room button. The voice test varies the text with consent held constant. Both cases passed three consecutive local runs each. |

The revised branch passed `npm run verify -- -- --workers=3` locally with 232 unit tests, a production build and 100 Chrome cases. Repeat the focused checks with a production build and port 3189 free.

```sh
npm run test:e2e -- e2e/entry.spec.ts e2e/private-audio.spec.ts -g "keyboard entry reaches|a private take needs" --repeat-each=3 --workers=2
```

## Family home verification

On `feat/connected-family`, use fictional examples only. Keep the standard browser run in fixture mode and use three or fewer workers for the 3D scenes. The live suite consumes provider credits. Never include session values, private URLs, or a family’s original clips in reports.

- `npm test` passed 229 checks across 41 files. The new tests cover all 42 household prompts, room and floor identity, schema validation, and the membership and data limits of the recent-stories API. TypeScript, the production build and `node e2e/scene-voice.mjs` passed.
- `npm run test:live` exercises the provider paths. All 27 passed with synthetic input, including the new 105B Hindi house and Bulbul audio checks. The live Supabase checks cover Auth configuration and rejection of an unauthenticated room request.
- `node scripts/family-test.mjs --self-check` passed all 11 simulated steps. The self-check uses a stand-in server.
- All five SQL test files passed on a disposable PGlite database with stub Auth and Storage schemas after applying the ordered migrations. The new test uses two identities, checks malformed plans, preview isolation, acceptance, a story upstairs, a second member’s access to a radio recording, a bilingual question and answer, withdrawal with text retained, and undo. This tests database authorization. Browser playback uses a synthetic clip. The SQL transactions roll back. A separate local comparison of the renderer against the SQL index matched all 84 furniture keys and asset types over three room types, three wings and two floors.
- All 97 browser tests passed together against the final build with `npm run test:e2e -- --workers=3`. The family tests cover the studio handoff, Hindi layout, wardrobe question and answer, radio separation, walking, reload and home search. The private audio suite uses synthetic microphone input and a controlled transcript response to verify that speech processing and dubbing cannot grant recording consent.

**Dec 28 release verification** — Applied `202612280100_family_homes.sql` after checking the prior function, backing it up and rehearsing the transaction with rollback. The deployed source matched the migration. Both integrity triggers remained enabled and the audio bucket stayed private.

A host and guest signed in separately against live Supabase with the PR build. The guest approved a two-storey home, answered the host’s question in Hindi, recorded synthetic microphone audio at phone width and reviewed consent. The host reloaded at desktop width and played the original. The test also checked a cached Hindi caption, member-only search, non-member denial, replay rejection, withdrawal blocking new playback while retaining text, and undo. All temporary users, recordings and the test room were removed. The mobile and desktop checks used isolated Chrome contexts on one computer.

### Day 4 public device check

On Dec 28, GitHub reported a [successful deployment](https://vercel.com/shivamsinghmers-projects/kissa/6FX4mTCq85gLwLgub7Mizk2amsxK) for main at `d3703eb`. The [public demo](https://kissa-sage.vercel.app/demo) served #57’s source note and stylesheet. The public room served #58’s family controls and recent-stories API. The Vercel account available for this check could not confirm the alias SHA directly.

Read-only checks matched the deployed editor body to migration 11. Anonymous execution was denied, authenticated execution was granted, all three layout and story triggers were enabled and the audio bucket was private. No migration was reapplied. All 11 migrations and five SQL suites passed in disposable PGlite.

Two fictional accounts used the public HTTPS site in laptop Chrome and Motorola Chrome. USB carried the test controls. The phone used tab-scoped storage to isolate the guest from an existing session. The run used browser automation, including keyboard and programmatic button activation. It did not measure network type or speed.

| Revision | Observed result |
| --- | --- |
| 0 | The invite withheld the title until explicit join. Replay returned 409. Discarding the wall left the room blank. |
| 1 | The guest approved two beds. A phone story, laptop question and Marathi reply belonged to the second bed after reload. |
| 2–3 | Both clients reopened the moved bed with the same ID. The guest undid the move while the laptop was offline. Reconnect and reload restored the position and thread. |
| 4 | The phone approved a two-storey Hindi layout. An upstairs wardrobe reply in Hindi stayed separate from the downstairs wardrobe. The phone streamed a synthetic radio note saved by the laptop. |
| 4–5 | The harness dropped one approval request. Both screens stayed at 4. After reloading, approval succeeded once. Both reopened 5 with the same bed ID and the thread intact. |

The uploader removed the synthetic blob before withdrawing consent. Withdrawal marked the recording unavailable and a fresh playback request returned 404. The phone still showed the text. The earlier SQL and PR tests cover withdrawal independently. Search required separate consent, so the device run did not send the query to Sarvam. No uncaught page errors were observed. Both test accounts signed out. Cleanup verified removal of the scoped accounts, room and audio. Temporary USB forwarding was removed.

**Keyboard follow-up** — On the public room the Save button began around 656 CSS pixels down with only 500 visible above the keyboard. The room now requests `interactive-widget=resizes-content`. On the local fixture build the same Motorola scrolled Save into view with its bottom at 484 of 500 pixels and saved with the keyboard open. `npm run verify -- -- --workers=3` passed 229 unit tests, production build and 98 browser tests, including practice invitation expiry and the new reduced-height test. After [PR #59](https://github.com/Shivamsinghmer/kissa/pull/59) deployed, the public Motorola retest measured the Save button bottom at 436 of 500 visible pixels. One tap saved one story. Reloading showed it only on Charpai 2.

## Private voice notes

The [first review rerun](https://github.com/Shivamsinghmer/kissa/actions/runs/51943657142) timed out waiting for the second narration in the courtyard. The test now uses the same timing fix as `9d34b59` from #36. Chrome finishes the first clip naturally and holds the second on playback to check Escape. No product playback behavior changed. The [next run](https://github.com/Shivamsinghmer/kissa/actions/runs/51946977776) passed narration and hit the 30-second overall deadline at the last click of the two-bed draft test. The same CI-only allowance as `8debf01` gives that test 90 seconds on hosted Chrome and retains every assertion.

Local branch `feat/private-audio-ui` passed 181 unit tests, the production build, the scene microphone check and 63 Chrome tests including nine private audio cases.

- Run `npm test`, `npm run build`, `node e2e/scene-voice.mjs` and `npm run test:e2e -- --workers=3`. [Route tests](lib/server/audioRoutes.test.ts) cover disabled or unavailable audio, caller-specific consent and withheld references. [Chrome tests](e2e/private-audio.spec.ts) use synthetic MediaStreams and the real MediaRecorder. They cover delayed and denied permissions, closing, cancellation, the one-minute cutoff, per-take consent, preview, text fallback, retry identity, playback, withdrawal and deletion confirmation. The author can still delete the written story after withdrawal and when the consent API is unavailable.
- Local Next production build with live Supabase, temporary accounts and a synthetic Chrome mic. In a confirmed shared room the guest saved a voice story on the second charpai. The guest confirmed a second take separately and deleted that story. The host listened to the first. Withdrawal hid the recording, kept the text and blocked a new playback request from the host’s already open panel. Checked the sheet at 390 and 1300 CSS pixels. Removed temporary users, files and rooms. Physical devices remain untested.
- The live family journey and private storage checks passed, including outsider denial, matching bytes, revoked access, expiry at the storage origin, contributor-only deletion and abandoned upload cleanup. All 25 live integrations passed. Isolated PGlite ran all nine migrations and three SQL suites, plus the layout journey and preflight. No new migration is required.

## Production verification

Dec 26 · [Kissa](https://kissa-sage.vercel.app) · [814a9aa](https://github.com/Shivamsinghmer/kissa/commit/814a9aa) · [database record](supabase/README.md#december-26-production-rollout)

- All 25 live integration tests passed with fictional inputs. The live family script passed all 11 steps against the deployed version with separate test sessions. A third account could not read the room. Expired, repeated, concurrent and revoked invitations behaved as expected. One-time codes were generated for a temporary account without sending email. An incorrect code failed. The correct code restored the expected membership and local sign-out cleared the session.
- A Realtime listener received room events. After movement and undo, the question and both replies stayed on the second bed. A request retried with a differently capitalized question UUID produced one answer. Real-device reconnect and anonymous sign-in were outside this run. Supabase anonymous sign-in was off.
- The production room API refused anonymous requests, outsider playback, unconsented recording, a mismatched author or object, and deletion by another member. A signed link returned the exact synthetic audio. Withdrawing consent prevented new links even after re-consent. The previously issued link stopped working after its one-minute lifetime. Physical deletion is separate from withdrawal.
- Host cleanup left new uploads and attached recordings alone. It removed an aged, unattached guest recording from the private bucket and acknowledged one deletion. The age adjustment was restricted to newly generated test files.
- On the final production deployment, verified public transcription, translation, Hindi scene extraction and negation, narration, a private caption cache hit from a second account, and outsider denial. Authenticated search, archive, dictation, document reading, dubbing and interview session creation passed. Tool permissions remain in place. Public voice and memory routes spend production credits.
- Repeat these checks using temporary test accounts and synthetic files only. Never print a sign-in code, session token, invitation, audio URL or API key. Remove only the test fixtures created by the run. The private recording endpoints are active. The shared room panel at that deployment predates the controls.

Final checks on the hosted deployment confirmed that deleting one recording story preserved another story on that bed and that replay could not recreate the deleted story. The first assertion incorrectly expected an empty bed. The rerun compared the two story IDs. All test accounts and recordings were removed. The two original layouts, revisions, history and pending preview still matched the backup. The production build, separate simulated microphone check, 177 unit cases and 54 Chrome cases passed locally.

## Merged review regressions

Branch `fix/merged-review` is based on `0ababe9`. Run `npm run verify` with `KISSA_FIXTURE_MODE=1`. Run `node scripts/family-test.mjs --self-check` separately. It checks eleven steps against a stand-in HTTP server.

| Finding | Check and remaining verification |
|---|---|
| 1. Recording consent | [Route tests](lib/server/audioRoutes.test.ts) require explicit permission and count confirmed removals. [SQL cases](supabase/tests/family_integrity.sql) check withdrawal, re-consent and abandoned guest upload eligibility. Verify actual deletion and the 60-second link lifetime in development. |
| 2. Existing members | The same SQL script opens a link as the host, joins as a guest, opens a fresh link as the existing guest, joins a third user and refuses re-entry after revocation. Repeat with simultaneous real sessions. |
| 3–5. Drafts, new rooms and entry | [Chrome tests](e2e/family-integrity.spec.ts) cover independent drafts on two beds, an empty personal room, a lost save acknowledgement, reload, multilingual replies and recovery after a failed invitation. |
| 6. Preferences | The same file separates interface and speech. [Storeys](e2e/storeys.spec.ts) checks Tamil with Urdu captions after reload. |
| 7–8. Negative commands and narration | [Parser cases](lib/scene.test.ts) include Hindi negation. Chrome checks readable personal text, skipping, completion of a sample clip and Escape. |
| 9. Shared replies | [Fixture cases](lib/client/fixture.test.ts) and SQL check language, retry identity and changed payloads. Confirm two accounts see both answers after a move. |
| 10. Automatic speech | The [walk](components/studio/walk/Conversation.tsx) keeps the detected source until an edit. Repeat with a microphone, auto detection, a different prompt language and a manually corrected transcript. Check the caption source on each turn. |
| 11. Placement | Apply [all migrations](supabase/README.md) to an isolated database. Run all three [rollback scripts](supabase/tests) and [the journey](docs/review/shivam/room-journey.sql). Check edge bounds, rotated collisions, door clearance and undo. |
| 12. Collaboration | The [family script](scripts/family-test.mjs) compares pending and confirmed objects, IDs, positions and rotations before and after undo. For a live development trial use two test sessions via local environment variables and the development base URL. It creates a room and consumes an invitation. |

Local results on December 26 were 176 passing unit tests, a successful production build and 52 passing Chrome tests. A hover color assertion timed out once at default concurrency. The full browser rerun with `npm run test:e2e -- --workers=3` passed without changing that assertion. All eleven family self-check steps passed. The twelve capture scripts passed syntax checks only. They now open the sample courtyard on `/demo` and write under ignored `private/captures/`.

The SQL scripts passed in PGlite with simulated Supabase roles, authentication and storage schema. On [PR #33](https://github.com/Shivamsinghmer/kissa/pull/33), all 25 live integration tests passed using fictional inputs. The separate `node e2e/scene-voice.mjs` test caught the microphone unmounting when narration paused. It passed after keeping the card mounted and restarting only playback. No shared migration, hosted Storage operation, physical microphone session or live two-account trial was performed for this branch. Use only fictional data. Keep tokens out of logs.

### PR #33 review follow-up

The focused rerun passed 177 unit tests, the build, the separate microphone test and nine Chrome cases. The new cases cover a visitor's speech preference, uncertain guest redemption, and another tab previewing removal of the bed while its story is being drafted. The isolated SQL suite passed again with cases for a legacy invalid room, uppercase answer IDs, cleanup reservations, rejection of someone else's attachment and refusal to mark attached audio deleted. Real Storage and two-account confirmation remain pending.

## Story tools · Dec 26

`npm run verify` passed 144 unit tests, the production build and 38 browser tests. Use `node e2e/scene-voice.mjs` after the build to check the microphone separately. Run `node scripts/family-test.mjs --self-check` to exercise the stand-in invitation and revision checks. The runner now lets Node close the HTTP handles before exiting on Windows.

The stand-in test does not exercise database policies. The two-account live test requires two independent user sessions. The separate SQL rollback test requires a development database. Neither was rerun in this worktree.

After the full run, the room shortcut was changed to respect handled Space events and the open memory dialog. The sample action also keeps its dark background on hover. Rebuilt, reran all 144 unit cases and passed all six focused editor cases. The separate microphone script timed out once during device startup, then passed in isolation including cancel, retry, track release, correction, translation and denial.

The [live service tests](integration/tools.test.ts) use fictional text, a generated recipe-style note and a synthetic Hindi recording. The [web interview test](integration/interview.test.ts) runs Chrome with a simulated caller, staged PCM input and a real Sarvam web session. It checks for an audio response and user transcript. The 25 live checks passed with all integrations configured. Cowork was checked separately in the browser with one fictional radio quote. The reply identified the selected story and asked about the evening the news was heard.

Use [the setup guide](docs/story-tools.md) before running `npm run test:live`. Install Chrome and generate `private/courtyard.wav` as below. This opt-in command creates real provider jobs, consumes credits and can leave synthetic sessions in the provider dashboard. Check the skip count if agent settings are missing. The browser tests in [memory-tools.spec.ts](e2e/memory-tools.spec.ts) use samples and require no keys. [Unit tests](lib/memoryTools.test.ts) cover input limits, consent, access checks, storage hosts, malformed vectors, degraded transcription and Cowork replies.

Run `npm run verify` for the complete suite. Browser tests set KISSA_FIXTURE_MODE=1 on the server, including when public Supabase configuration was present at build time. The CI workflow needs no repository secrets. For a live check, use the normal development server with the fixture override removed.

Run npm test, npm run build and npx playwright test (installed Chrome, port 3189, fixture mode). Confirm the canvas loads, proposals can be discarded or accepted and the language switch and undo work. Inspect the miniature at 390 and 1280 pixels. Verify reduced motion with OS settings.

## Room and microphone checks

The [room suite](e2e/room.spec.ts) tests a practice layout on one origin. A second tab verifies stale revisions. A simulated storage error on Keep must leave the revision unchanged and allow retry. Two tabs do not prove two-device collaboration.

After building, run `node e2e/scene-voice.mjs` separately. It starts an isolated loopback server, uses a fake Chrome microphone, intercepts the speech and caption requests and blocks other origins. It checks cancellation, audio track release, retry, transcript correction, translation and denied microphone access. The live callback and a real phone remain separate checks.

## Live checks still required

1. Configure .env.local and restart on loopback. Verify Sarvam status. Use a fictional short Hindi audio clip under 30 seconds. Check the editable Saaras transcript. Correct names and request an English caption. Compare meaning with a fluent speaker.
2. Preview “आँगन में नीम था” with 105B. Confirm both assets and discard. Repeat with an invalid key and verify failure leaves accepted state intact. Track model, latency, status and actual credit delta privately.
3. With a development Supabase project verify code issuance, bad OTP, valid OTP and logout. Create a room as host via the Supabase client. Verify another identity cannot select it or write a revision. Never test on real family data.
4. Before deployment test guest expiry, replay, revoked access, conflicting approvals, reconnect, deletion, microphone denial and missing models. Use PLAN §10 for thresholds. Track API compatibility separately from human language review.

## Family session log template

Date / anonymous session ID / language / device / task / outcome / time / observed confusion / fix owner / retest. Obtain consent before storing any media. Do not commit identifiable observations.

## Ten-language caption check

On 25 December, all 19 live checks passed with a synthetic recording and fictional text. Run `npm run test:live` using the setup below. The [integration suite](integration/live.test.ts) sends “Grandmother kept a radio beside the window.” through the studio’s memory route for each target. The route calls Sarvam Translate. Each assertion checks for the expected writing system in the returned caption.

| Language | App code | Expected script |
| --- | --- | --- |
| Hindi | hi | Devanagari |
| Bengali | bn | Bengali |
| Gujarati | gu | Gujarati |
| Kannada | kn | Kannada |
| Malayalam | ml | Malayalam |
| Odia | or | Odia |
| Punjabi | pa | Gurmukhi |
| Tamil | ta | Tamil |
| Telugu | te | Telugu |
| Urdu | ur | Arabic |

The suite also checks Tamil to Urdu directly. For scene descriptions, it checks Hindi and Hinglish extraction via Token Factory and confirms that “There was no radio in the room.” returns clarification without an addition via Prism. Script checks cannot establish translation quality, dialect coverage or speech availability. Ask fluent speakers to verify the meaning and kinship terms. The hosted sample flow uses bundled examples. Free-form captions require a configured server.

## Day 1 live checks · Dec 25

Use Node 24 and an ignored .env.local with the settings above. Disable fixture mode. In Windows PowerShell run ./scripts/synthetic-clip.ps1 once to generate private/courtyard.wav. On other systems supply a synthetic English WAV saying “There was a large courtyard with a tree and a radio.” Keep the clip under 30 seconds. The opt-in npm run test:live command uploads that clip and performs further live checks. Only use the synthetic clip. CI never runs this suite.

- Seven live checks passed. 105B interpreted Hindi and Hinglish. Translate produced both directions. Saaras recognized a synthetic English clip. Supabase Auth accepted the publishable key with email enabled. The anonymous REST role received 42501 on rooms.
- The public schema was initially missing. Applied 202612250001_rooms.sql in a transaction in the Kissa dashboard. Executed supabase/tests/rooms.sql with a rollback. A simulated authenticated owner inserted and read the test room. An unrelated user saw no rooms. No test room persisted.
- A test sign-in email arrived. Delivery is separate from completing sign-in. Do not record links, OTPs, addresses or session identifiers here.
- Live HTTP replay produced floor, three walls, neem with two beds, and radio in sequence. The phrase suite is synthetic and does not establish human-reviewed command accuracy.
- Development request tally through this replay, including retries and diagnostics, was 12 chat, 7 translation and 3 transcription attempts. This is a request count. Billed credit usage requires dashboard reconciliation.

### Feedback evidence for review

Translate rejected source_language_code auto with HTTP 400. Explicit hi-IN and en-IN succeeded. The initial plain array prompt sometimes yielded no objects for a valid Hindi sentence. JSON object output with examples passed repeated Hindi and Hinglish checks. Track regressions before drawing model-wide conclusions.

## Release verification

Dec 29, with fictional data. [Walkthrough and judge steps](docs/FINAL-SUBMISSION.md).

- PR review follow-up on isolated PostgreSQL 17 with ICU collation ran all 17 migrations and 11 SQL suites. Two connections exercised both commit orders. An upload holding the place lock made deletion wait and return the audio guard. A deletion holding the lock caused the waiting upload to fail with 42501. Two simultaneous redemptions of one invitation admitted exactly one guest. A duplicate kitchen can be removed while its original wing retains the kite. A simulated confirmation dialog in Chrome at 320–390 px in English, Hindi, Urdu and Bengali passed cancellation, checkbox reset, interrupted deletion and retry.
- Isolated Postgres checks passed for the layout change and then the full ten SQL suites with Storage policies. Verified encrypted pre-change copies, checked permissions and existing layouts, rehearsed both changes in rolled-back transactions and compared existing data after installation. Private audio remained private.
- Production on the merged #80 client with the new database capability passed bedroom preview, cancel, removal at revision 2, reload and undo at revision 3. Added a puja room upstairs, removed it at revision 5 and restored it at revision 6. The kitchen survived. Owner cancellation and permanent deletion of the temporary place passed.
- Motorola Chrome against the local practice build passed touch navigation, manual 3D and floor plan, removal, reload, undo, invitation dialog, Mithu cricket suggestion rejection and owner confirmation. USB forwarding removed. This run preceded the separate recording confirmation.
- The first production walkthrough exposed an early Questions tap being lost to a pending read. A regression in `e2e/memories-room.spec.ts` covers that race. A second run waited for loading and completed the host and guest journey. The second charpai retained the reply after reload and the first stayed clear. Two game objects, proposal discard, a simultaneous acceptance race with one winner, undo and guest restrictions passed.
- Through the live authenticated API, the owner could not download the guest’s unlinked fictional recording. The first deletion attempt stopped. The guest could not authorize cleanup. Owner confirmation allowed batch removal and the final place deletion succeeded. Verified the test accounts, place and file were gone. This is API coverage for the new confirmation, separate from clicking it in production.
- Narrated video decoded fully. The standalone player played and sought to 74 seconds in a clean Chrome session. File access uses the public media commit. Only the MP4 and VTT were published there.

## Dec 29 · Follow-up answers and real entry

A production build, 306 unit tests and 29 targeted Playwright cases passed locally (entry, home-call, interview). The synthetic call returns a stale plan after “open space” and verifies both kitchen and bathroom appear in the editable summary. Unit cases check the resulting floor board, mixed Hindi, failed requests, repeated kite requests, two bedrooms, a room swap and numbered floors. The browser suite checks approval and the kitchen, hall and bedroom flow. These use fixtures and a simulated voice transport. The new translations are drafts pending fluent review.

On the earlier #82 production build the Motorola confirmed both kitchen panels fit and the cricket story saved without reopening a dialog. Closing the soft keyboard changed the available height during approval. Retest with the new height lock, explicitly open the story and reload. Check the old sample links as signed out. Never put credentials or session details in test output.

The local walkthrough also exposed a direction moving to the next room after a comma. The additional regression checks both “on the left, a kitchen” and “kitchen on the left, bathroom at the back” through the summary and floor board. All 20 interview unit tests passed.

## Dec 29 · Household names and room context

On `feat/mithu-local-object-names`, npm test passed 346 cases and npm run build passed. Playwright passed all 21 cases in interview, home-call, guided-home and room. A 390 × 844 simulated voice test chose a destination, denied the first suggestion, inspected the bathroom, dictated a Hindi mugga request, approved once and checked the model and original Hindi story after reload. The microphone and transcript were simulated.

The parser tests cover all 49 English and Hindi catalogue pairs. A small draft vocabulary across 23 interface languages covers bathroom, here, bucket, bathing mug, lota and kite. The tests check mapping to IDs, not translation quality. Confirm remaining regional names and real transcription with fluent speakers. No live calls, new accounts, migrations or production deployment were used for this branch.

## Walk controls and room replacements

Local checks on `fix/walk-controls-room-replacement` cover 349 unit tests, the production build and six interview browser tests. The walk case uses an isolated site fixture, simulated speech playback and desktop and 390 × 844 viewports. Check keyboard help, Escape, L playback and stop, E interaction, then mobile touch instructions and story access. The replacement case uses two upstairs bedrooms, selects the left, cancels, then approves once and checks the bathroom and untouched right bedroom after reload. Unit checks cover Hindi, conflicting directions, the last room on a numbered floor and a late family question blocking approval. Physical touch and hosted private writes were not exercised.

The #85 review follow-up in #86 passed 353 unit tests, a production build and the three browser cases covering the bat, mugga and upstairs substitution. Tests include negated Hindi requests, Marathi मग, a negative sentence inside an explicit story, and both sides of a two-bathroom interview. The phone-size denial check reads the persisted practice layout before checking rendering. A newer manual selection supersedes the previously visited object.
