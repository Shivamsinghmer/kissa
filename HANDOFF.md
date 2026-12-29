# Kissa handoff · Dec 29 · Day 5

## Family tour

[A summer in Dadi’s courtyard](https://kissa-sage.vercel.app/walkthrough.html) uses the [2:10 media cut](https://github.com/Shivamsinghmer/kissa/commit/ffcfc89aa0da1c2c4b270ccf4645717426049240). The landing page links to the same address. Keep the separate 1:57 judging video intact. The tour uses fictional accounts and includes English captions.

The release build passed 370 unit tests and the production build. Chrome played all seven chapters and reached the end at 1440 and 390 pixels wide using the hosted MP4. Check the same chapter buttons after deployment. The [outreach queue](TASKS.md#family-tour) remains on hold.

## Dec 29 · Judge entry and courtyard languages

Branch `fix/judge-courtyard-entry` restores localized labels for the signed-out courtyard link. The [judge instructions](README.md#sixty-seconds) distinguish typing in the studio from playing the sample. Browser coverage in `e2e/entry.spec.ts` checks the language selector and returning to the prompt after exiting the sample. Mithu now proposes several rooms on one floor together, supports creating a new floor with rooms, resolves explicit removal requests by floor and side and handles an item and its story together. See [examples](GUIDED-HOMES.md#mithu-and-the-home-interview). Outreach remains on hold in TASKS.md.

## Dec 29 · Saved home walkthrough

Local branch `fix/walk-saved-storeys` reads the same saved levels in the editor and walkthrough. The room finder keeps older room and memory IDs accessible. No schema changes or removal of saved rooms. The exterior now uses a screened side staircase with balconies and shutters. [Local checks](TESTING.md#saved-floors-and-mobile-walking) cover the roof, room models, directional controls and Mithu's rear-wing suggestion. [PR #89](https://github.com/Shivamsinghmer/kissa/pull/89) deployed successfully. The live five-storey visit, roof, study, dining room, reviewed storeroom and emulated mobile controls passed. The temporary place was deleted and its absence confirmed after reload. A physical phone check remains open. Outreach is queued in TASKS.md.

## Dec 29 · Landing and room follow-up

On `feat/landing-family-story`, the hero stays as shipped. The [landing rehearsal](components/ui/REHEARSAL.md) covers the six sections below it. Mithu keeps one review open during a write. After success, the editor stays visible with **Change saved**. Choose **Open memories** to read the first saved story. Kitchen titles now wrap without shifting the sheet. See the [regression path](TESTING.md#responsive-room-and-landing-checks). The test results below predate this change. Check the pull request for production verification.

**Family editor and My places** · [First visit and place controls](GUIDED-HOMES.md#first-visit-and-place-controls) covers the open entrance hall, identical manual and guided models, one-tap dictation, invites, stable doorway art and permanent owner-only place deletion. The separate [database function](supabase/README.md#owner-only-place-deletion) is installed. [Room removal and recording cleanup](TESTING.md#release-verification) are installed on Supabase. The [final submission pack](docs/FINAL-SUBMISSION.md) includes the fictional walkthrough and the remaining human checks.

**Walking near a keepsake** · The right-hand prompt offers E or tap to interact and a separate memory player for saved objects. [Walkthrough and playback](GUIDED-HOMES.md#mithu-and-the-home-interview).

**Mithu prompt bar** · In editable saved homes, use the bottom bar for a typed or dictated request. The [review flow](GUIDED-HOMES.md#mithu-and-the-home-interview) includes corrections, approval and story retries for multiple courtyard objects. The [branch checks](team/SHIVAM.md#mithu-prompt-bar) use fictional rooms. The prompt bar itself does not require a schema change.

**Saved home edits** · [Ask Mithu](GUIDED-HOMES.md#mithu-and-the-home-interview) can prepare a simple room addition on the device. Confirm the requested floor before approving. [Live interview and local edit checks](team/SHIVAM.md#dec-29--voice-review-and-release).

**Voice recovery** · A production test caught an echoed conversation instead of a plan. See [test evidence](team/SHIVAM.md#dec-29--voice-review-and-release) and [the beginner flow](GUIDED-HOMES.md#mithu-and-the-home-interview). Review the named rooms before approval. Local recovery can miss unusual wording.

**Mithu v3** · The hosted home interviewer now follows the walk from the entrance. See [the summary flow](GUIDED-HOMES.md#mithu-and-the-home-interview) and [PR #77 verification](team/SHIVAM.md#dec-29--voice-review-and-release). Keep the object interview separate. The app saves the approved layout. The call summary is temporary.

**Room deletion** · [Review, cancel or undo](GUIDED-HOMES.md#removing-a-room-in-local-practice). [Migration 14](supabase/README.md#room-removal-review) passed a live save, reload and undo. [Final submission](https://tally.so/r/GeLR4p?utm_source=luma) closes at 00:00 IST on Dec 30. Finish on Dec 29. No final submission made here.

**Mithu voice v2** · The hosted Kissa Home Interviewer now has faster speech and earlier turn detection. Kissa adds a parrot voice effect to playback and a shorter English and Hindi introduction. See [voice checks](team/SHIVAM.md#dec-29--mithu-voice-v2). The object interviewer keeps its own agent.

**Puja room** · The interview branch upgrades the existing [mandir asset](components/scene/models/README.md#puja-room) in place. A family can say “Mandir on the right” or select **Puja room**. The layout and room memory IDs require no migration.

**Home interview** · `feat/shivam-home-interviewer` adds [Mithu](GUIDED-HOMES.md#mithu-and-the-home-interview), conversational voice, live sketching and approval of a family member’s object and story. [Verification and remaining checks](team/SHIVAM.md#dec-29--home-interviewer-branch). The home voice agent is committed in Sarvam and configured separately for production. The final form remains unsubmitted.

Start with the [submission plan and individual handoffs](DAY-5.md). The morning return visit passed. The full-team rehearsal, connected-home decisions, agreed release commit, final recording and entry receipt are still open. Track [today’s X and project receipts](TASKS.md) separately. Aim for 16:00 IST submission and 20:00 verification before tonight’s 23:59 team cutoff.

**Dec 29 · 11:57 IST** · [#74](https://github.com/Shivamsinghmer/kissa/pull/74) merged with six green checks at `4a797aa`. Vercel and the [signed-out release checks](team/SHIVAM.md#dec-29--release-checks) passed. This changes the documentation only. Keep the production candidate separate from ongoing phone layout work. The [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) confirms the event ends at 00:00 IST on Dec 30. Await the final Discord route.

**Dec 29 · 11:25 IST** · [#71](https://github.com/Shivamsinghmer/kissa/pull/71) consolidated the schedule. [#72](https://github.com/Shivamsinghmer/kissa/pull/72) added server-side scene clip validation and corrected the judge notes. [#73](https://github.com/Shivamsinghmer/kissa/pull/73) localized the picker and improved first-story and return navigation. Both feature branches are merged. [Main at d6c2e4b](https://github.com/Shivamsinghmer/kissa/commit/d6c2e4b) passed [all three CI shards](https://github.com/Shivamsinghmer/kissa/actions/runs/52458917696) and deployed to [production](https://kissa-sage.vercel.app/). No PRs were open at this check.

**Pick up here** · Read [the release evidence](TESTING.md#day-5-release-evidence). Preserve the answered room. Use a new fictional home for the [four-person rehearsal](DAY-5.md#two-distinct-runs). Record each [decision](REVIEW.md) with its commit. No schema or configuration changes were required for #72–73. Do not replay migrations. Treat dated logs below as history.

**Earlier baseline** · [Main at 16f10c9](https://github.com/Shivamsinghmer/kissa/commit/16f10c9) includes the language notes in #70. [GitHub checks](https://github.com/Shivamsinghmer/kissa/actions/runs/52446638565) and Vercel reported success. The [#68 live check](https://github.com/Shivamsinghmer/kissa/pull/68) covered room and furniture changes, approval, reload, dashboard return and cleanup in a fictional account. The household used for that check is separate from the saved return visit.

**Dec 28 freeze history** · At 20:09 IST, [d7879cb](https://github.com/Shivamsinghmer/kissa/commit/d7879cb76e39ae12e8e9e8192c94d664d9f975f7) had [passing checks](https://github.com/Shivamsinghmer/kissa/actions/runs/52313237997) and a successful deployment status. Home, login and demo returned HTTP 200. The production alias and team agreement on that commit were unconfirmed. Subsequent merges supersede that candidate. Record the actual agreed release commit and any exceptions today.

## Dec 28 and earlier records

## Floor plan update · PR #68

[Controls and boundaries](GUIDED-HOMES.md#rearrange-a-floor) cover loose pieces, individual furniture and whole rooms. Both migrations 12 and 13 are on the shared database. Do not replay them. Check [PR #68](https://github.com/Shivamsinghmer/kissa/pull/68) for final checks, deployment and temporary-account cleanup. Existing volunteer and team checks remain separate.

## Guided homes release

[Release notes](GUIDED-HOMES.md) cover the combined family entry and guided home branches on top of #67. Migration 12 is already on the shared database. Do not replay it. Follow the [release checks](TESTING.md#guided-family-homes) and consult the release PR for CI and production verification. Earlier checkpoints below describe previous builds.

### Dec 28 · Connected family home

[Release evidence](TESTING.md#day-4-release-evidence) · [PR #67 checks](https://github.com/Shivamsinghmer/kissa/actions/runs/52305480217) passed 232 unit tests, the production build and 100 browser tests. [#64](https://github.com/Shivamsinghmer/kissa/pull/64) fixed canvas recreation. The deployed practice room kept its walls, neem and selection through three returns to 3D on Motorola and desktop.

[Janvi’s phone retest](https://github.com/Shivamsinghmer/kissa/pull/67) merged at `88ee617`. The practice courtyard rendered fully on all three returns from Floor plan to 3D. Janvi still needs to confirm whether she used the original device and browser mode and whether the same object stayed selected.

[Anshika’s checks](team/ANSHIKA.md#entry-retest-and-review-evidence) cover entry and login on mobile and desktop. [Janvi’s session](tests/usability/2026-12-28-family-session.md) covers a participant using private voice notes, consent withdrawal and text fallback. The separate first-time onboarding session, fluent-speaker feedback, review decisions and four-person rehearsal remain open.

[PR #58](https://github.com/Shivamsinghmer/kissa/pull/58) includes #56 and #57. Migration 11 matched the live database. Laptop Chrome and a physical Motorola completed the [public two-account check](TESTING.md#day-4-public-device-check) through revision 5.

[PR #59](https://github.com/Shivamsinghmer/kissa/pull/59) fixed the Android keyboard issue. After [#60](https://github.com/Shivamsinghmer/kissa/pull/60) merged, the [Vercel dashboard](https://vercel.com/shivamsinghmers-projects/kissa/AFMSGXF8LKeDr7pH7XtVsU5eBH4J) showed `77a1afc` as Ready and Current for [production](https://kissa-sage.vercel.app). Shivam confirmed Nandi checked deployment access and quotas. The local verification suite passed on that commit.

For the [four-person rehearsal](team/SHIVAM.md#four-person-rehearsal-still-required), create a fresh place on production. Leave the separate return-visit room intact. Its second charpai has one unanswered fictional question after reload. Check again on Dec 29 at 08:00 IST. Record the actual freeze commit at 20:00 IST on Dec 28 and list any critical exceptions.

The room, walk and studio handoff now use the saved plan. Search and the member story composer reuse the Sarvam tools. Practice keeps text in browser storage. The [family post](https://x.com/ShivamSinghMer/status/2137466672105852989) is live. Sarvam acknowledged [both submissions](TASKS.md#dec-28--connected-family-home). Keep the existing submission receipts.

[Day 4 standings](TASKS.md#day-4-x-posts) · At 17:08 IST BRX Devs ranked 69 of 6,427 with 301 points, a 46/50 project score and 20 approved posts worth 80 points. The five new approvals were visible in aggregate. Start a fresh tracker on Dec 29.

### Dec 28 · Memories follow-up to #55

On `fix/memories-refresh-and-captions`, every Memories read has a 12-second deadline. A failed background check leaves the current stories and draft visible. Polling resumes on the next five-second tick. Going offline cancels the pending check so reconnect can refresh immediately. Readers using Hindi controls can request English captions when English is their saved caption language. See [Janvi’s regression notes](team/JANVI.md#dec-28--memories-regression-checks).

### Household collection for review

Review `feat/indian-household-models` after [#53](https://github.com/Shivamsinghmer/kissa/pull/53). The [Blender catalogue and build instructions](components/scene/models/README.md#household-objects-and-childhood-games) cover 42 additions to the 24 original models. The demo and room editor use existing named markers, including the same shared limit of four. Try a kite in the courtyard, inspect it, reload and add a story. In a practice room discard gilli danda, keep kanche, reopen the room and check the memory target. Old clients can still show the name as a pin.

### Dashboard and languages

**Production retest, Dec 27** · [#52](https://github.com/Shivamsinghmer/kissa/pull/52) merged and deployed at `87f36e3`. Two isolated Chrome sessions (1366 × 900 and 390 × 844 touch) used new fictional email accounts. A non-member could not see the room. Explicit join replaced the invitation address and replay failed. Removing only that guest cleared the open dashboard in 8.54 seconds with no focus event. Reload stayed empty, the open room lost access, and the host retained revision zero. The same browser then verified the guest and host profiles in sequence, including their correct room visibility and caption preference. Both signed out. The fictional room and accounts remain. This timing is from a laptop. The earlier physical Motorola retest used simulated responses.

**Follow-up for Nandi** · The dashboard rejects late results after timeout. The shared `routeCall` helper now accepts an optional abort signal for Memories. The dashboard entry adapter still needs to pass a signal to cancel stalled reads. Server membership checks remain independent.

**Family-session preparation** · [Shivam’s device measurements and rehearsal](team/SHIVAM.md#december-28--prepare-for-a-family-session) cover local timings and the remaining human session. [#53](https://github.com/Shivamsinghmer/kissa/pull/53) is the review branch. A Vercel PR preview does not confirm access or service quotas for a four-person session.

[PR #52](https://github.com/Shivamsinghmer/kissa/pull/52) adds dashboard rechecks and the root studio catalogue. The studio and object picker now read the same namespace. Room edits use stable IDs across interface changes. [Room labels](messages/studio/room.json) are Sarvam translation candidates for static controls, with existing catalogue terms reused for objects. No room data was used for translation. English and Hindi remain authored separately. Some specialist controls and the memory panel still use fallback copy. See [the open decisions](REVIEW.md) and [the latest leaderboard check](TASKS.md#dec-27--1436-ist-leaderboard). No more Day 3 submissions are due.

### Shared markers

[PR #49](https://github.com/Shivamsinghmer/kissa/pull/49) deployed shared markers. Two fictional accounts confirmed the same Hindi label, object ID and story through approval, movement, undo and reload. See [rollout and test evidence](team/SHIVAM.md#shared-marker-rollout). Older servers hide the marker control.

### Named markers and physical phone test

[PR #48](https://github.com/Shivamsinghmer/kissa/pull/48) deployed courtyard markers and the inline scene mic. The public demo played a Hindi story with an English caption. [PR #50](https://github.com/Shivamsinghmer/kissa/pull/50) normalizes Chrome's audio type for Saaras. The local production build returned editable speech from a synthetic recording. Check the PR for hosted verification.

The [production test](team/SHIVAM.md#live-phone-check) used two fictional accounts on a laptop and a Motorola. Charpai 2 kept its thread after a move, offline undo, reconnect and reload. Revocation removed the guest’s room access. The dashboard title persisted for over 50 seconds before clearing. Anshika and Nandi should check refresh timing on Android. [The post and both Sarvam checks](TASKS.md#day-3-phone-and-marker-checks) remain queued.

### Dec 27 · Courtyard questions and story tools

Sarvam acknowledged the [five social claims and one project update](TASKS.md#dec-27--family-stories). Keep the receipts distinct from scoring decisions. The daily post allowance has been submitted. No further claims are due for these links.

See the [six-step walkthrough](docs/review/day3/README.md) and [Chrome coverage](e2e/room-answers.spec.ts). The studio clears old answers on edits and resets the room reader and questions on sample changes. Signed-in live checks returned the expected radio, recipe and speech drafts. No additional schema or secrets are needed. Check the [submission ledger](TASKS.md#dec-27--family-stories) before repeating any claim.

## Dec 26 · Day 2

### Shared-room voice notes · feat/private-audio-ui

Based on `b176c35`. The [panel](components/memories/MemoryPanel.tsx) and [recorder](components/memories/PrivateAudio.tsx) use the existing consent, upload, playback and contributor deletion endpoints. The memories read exposes the caller’s consent status when available and filters unavailable references. The audio flag stays server-side. No database changes. Preview uses browser memory. Saving requires a short written story and an explicit check for each take.

See [verification](TESTING.md#private-voice-notes) and [usage](README.md#private-voice-notes). Next, check microphone permissions and cross-device playback on physical Android and iOS before the family session. Publishing and both Sarvam forms remain queued.

### Merged PRs 1–32 · [review fixes #33](https://github.com/Shivamsinghmer/kissa/pull/33)

Based on `0ababe9`. [Verification](TESTING.md#merged-review-regressions) maps the twelve findings to checks. Studio drafts stay on the selected object. Confirmed practice objects support stories and multilingual questions and replies. The demo waits for playback, shows personal text and offers Next. Entry releases a new guest session after a failed join. The interface and spoken language are independent. The family script compares saved layouts and undo.

The separate simulated microphone test caught a narration pause unmounting the recording control. The fixed card now survives a pause. The check and all 25 live service tests passed.

Review follow-up covers uncertain joins, visitor preferences, drafts during previews, retry identity, cleanup reservations and recovery from older invalid layouts. Check [existing layouts](supabase/README.md#preflight-for-existing-layouts) on a development copy first.

**Dec 26 rollout complete.** Migrations 8 and 9 are applied. The production server now has private recording APIs and live Sarvam credentials. See [verification](TESTING.md#production-verification) and [the database record](supabase/README.md#december-26-production-rollout). [PR #34](https://github.com/Shivamsinghmer/kissa/pull/34) adds the UI and keeps contributor deletion available after withdrawal. Public transcription, translation and narration use production credits. Monitor usage. The [outreach queue](TASKS.md#every-commit-or-important-change) is unsent.

### Shivam’s Day 2 review follow-up

On `feat/room-persistence-integration`, [the editor](components/studio/room/useRoom.ts) skips scheduled polls while the current read or save is outstanding. Explicit reconnect still refreshes immediately. Older replies cannot replace the new state. [The focused tests](lib/placement/roomRefresh.test.ts) cover a four-second response on the 3.5-second interval, a stale response after reconnect and denial after access loss. Verification passed 156 unit tests, the production build and 39 Chrome cases.

The [two-device results](team/SHIVAM.md#two-device-check--dec-26) are from the earlier laptop and Android run. This follow-up used isolated PostgreSQL with Supabase-compatible fixtures. All seven migrations, the original SQL tests and the [additional room journey](docs/review/shivam/room-journey.sql) passed with the [proposed geometry guard](docs/review/shivam/layout-geometry.sql). A story stayed with bed two through movement. An unrelated account could not see the room, events or story. After revocation, the guest could no longer read, propose, approve, discard or undo.

**Nandi** — Review the active-member decision policy and placement validation in [REVIEW](REVIEW.md#decision-for-nandi--pending). Deployment and test results are recorded above. **Janvi** — The [receipt ledger](TASKS.md#dec-26-receipt-check) confirms aggregate leaderboard credit. Sarvam acknowledged the four evening social claims separately. All five Dec 26 links have been submitted. Check for approval before recording new points.

### Resend sign-in setup

`feat/resend-auth-smtp` adds [SMTP setup](docs/resend.md), local environment placeholders, a [link and code template](supabase/templates/sign-in.html) and [offline tests](lib/resendSetup.test.mjs). On Dec 26, the shared Supabase project switched to Resend. The sender domain was verified, sending enabled and both tracking options disabled. The Auth settings readback confirmed the sender, signup and magic link templates, production login redirect and a limit of 30 emails per hour. Resend reported delivery of the phone account’s sign-in message at 15:13 IST. Delivery to a mail server alone does not prove a successful sign-in. [Social receipt recorded](TASKS.md#resend-sign-in-delivery). The project update is pending.

The local dry run with fictional values, 180 unit tests and production build passed. One mobile Story tools check timed out in the first browser run. It passed twice in isolation and all 47 cases passed together with three workers. The automated SMTP tests use a fake provider.

### Production check · Dec 26

[Main at 0ababe9](https://github.com/Shivamsinghmer/kissa/commit/0ababe9dc79770fb74a05900fb01e3ff8d8e6c40) was verified on [Kissa](https://kissa-sage.vercel.app). PRs #23, #26, #28, #29, #30, #31 and #32 merged. Production uses the team's existing Supabase database for signed-in rooms. Previews still use fixtures. The [public demo](https://kissa-sage.vercel.app/demo) works without signing in. `/studio` redirects there. An unauthenticated layout read returned JSON with HTTP 401.

The production build, 169 unit tests and 47 browser tests passed locally. In two Chrome tabs on one signed-in laptop account, an unshared wall stayed local. Sharing exposed it to the other tab. Comparing and discarding left revision 0 unchanged. Approving the furnished courtyard saved revision 1. After reload, the second charpai had zero stories. Undo restored an empty room at revision 2, including after reload.

[Two-account production check](docs/day-2-live-check.md) · Both accounts passed sign-in, invite handling, shared editing, story and reply persistence, reconnect, undo and sign-out in isolated Chrome sessions. The mobile viewport ran on the laptop. A physical production test and Nandi’s review remain open. The branch passed 188 unit tests, the production build and 54 browser checks locally. After a hosted narration timing failure, the browser test now waits for the first recording to end naturally. Four focused local repeats passed.

### Courtyard sample isolation · merged in #27

On `fix/demo-sample-isolation`, [the studio](app/studio.tsx) opens blank or restores an accepted local layout. Open **Sample courtyard** for fictional speakers or **Examples** for command prompts. Copying a layout leaves sample stories behind. Personal notes still last only until reload. Private room storage is unchanged.

The build, 146 unit tests, 39 browser tests and simulated microphone checks passed. After the final styling and draft check, the build and ten focused browser tests passed again. Production passed fresh, reload, exit and layout-copy checks at phone and desktop widths. [Social receipt recorded](TASKS.md#courtyard-sample-review). The project update is pending.

### Local Sarvam work on `feat/sarvam-memory-tools`

Verification passed for 144 unit tests, production build, 38 browser tests, 25 live checks and a separate fictional Cowork exchange. The final keyboard and contrast fixes passed the six focused editor tests and the isolated simulated microphone check. [Verification notes](TESTING.md) distinguish the stand-in family run from the untested two-account flow.

Based on `c5276ef` in a separate worktree to preserve shared-room edits. See [Story tools](docs/story-tools.md), [architecture](ARCHITECTURE.md#story-tools-in-the-courtyard) and [the review queue](TASKS.md#story-tools-review-queue). Try **Add a memory → Story tools** in `/demo`. This is a courtyard prototype. No changes to room permissions, shared history or database schemas.

Run `npm ci` after switching branches. Use the existing Kissa interview and archivist configurations privately. Do not create duplicates. The website, forms and socials have not been updated for this branch. Before a public rollout, confirm usage budgets, retention rules, a real sign-in and physical microphone behavior. Cowork requires a manual exchange. It is separate from the managed archivist.

**BRX Devs** builds **Kissa** for Call Family More. [#1](https://github.com/Shivamsinghmer/kissa/pull/1), [#2](https://github.com/Shivamsinghmer/kissa/pull/2), [#11](https://github.com/Shivamsinghmer/kissa/pull/11), [#20](https://github.com/Shivamsinghmer/kissa/pull/20) and [#21](https://github.com/Shivamsinghmer/kissa/pull/21) are merged. [Main verification passed](https://github.com/Shivamsinghmer/kissa/actions/runs/51830858706) at `68978dc`. Start fresh branches from main. See [the sprint board](TASKS.md#day-2--dec-26) for individual assignments.

The public tour begins at `/`. Choose **Try a courtyard** for `/demo` or **Start a place** for the practice sign-in flow. The editor at `/room/demo-home` stores layouts locally. [Private shared editing passed on a laptop and physical phone](team/SHIVAM.md#two-device-check--dec-26) using the integration branch and development Supabase. The hosted build still needs review before rollout.

## Shared database · Dec 26

[PR #26](https://github.com/Shivamsinghmer/kissa/pull/26) adds an opt-in editor endpoint on top of #23 and main through #25. Nandi’s review was requested. The seventh migration, `202612261300_editor_layouts.sql`, was applied separately after the five listed below. The [editor rollback suite](supabase/tests/editor_layouts.sql) passed in isolated PostgreSQL and on shared Supabase. Anonymous execution was denied, row level security was enabled and the temporary identities rolled back. The integration build passed 153 unit tests and 39 browser cases. See [Shivam’s guide](team/SHIVAM.md) for device testing.

The owner confirmed Kissa main is the shared development database. Before applying SQL, only the initial rooms table and its two policies were present. There was no Supabase migration ledger. **Do not replay these files.** Compare the live schema before any future CLI migration.

Shivam applied the five pending files from [PR #24 at 5b635f5](https://github.com/Shivamsinghmer/kissa/tree/5b635f5f027930df377b8573d980c6fc12f955e4/supabase/migrations) in one SQL Editor transaction, in timestamp order. Membership, scene objects and Realtime, memories, private audio and story languages are now installed. The original rooms table was preserved. Use the corrected SQL from that commit for fresh environments until the changes merge.

- [rooms.sql](supabase/tests/rooms.sql) passed on the shared project. The owner could read the fictional room, an unrelated account could not and the test user was gone after rollback.
- Verified the layout revision index, the three-argument decision function and removal of the two-argument version. All 13 public tables had row level security enabled. Realtime included room events. No room was missing an active host matching its owner.
- The kissa-audio bucket was private and all three storage policies were present. Upload, consent and playback still need end-to-end testing. No feature flags changed.
- Two guests joined at revision zero and replay was rejected in isolated PostgreSQL with simulated Auth and Storage. Repeat on two devices with real sessions. Check discard, accept, reload, interrupted saves and undo before enabling private editing.

## Public review

The [2:16 illustrated film](https://x.com/ShivamSinghMer/status/2136528289061847432) was published with the AI voice disclosure. Sarvam acknowledged its social submission on Dec 25. Check the wall and leaderboard after review. Do not resubmit the URL. The daily cap is five approved posts.

[Try Kissa](https://kissa-sage.vercel.app) runs with sample stories and browser-local edits. Production follows the GitHub main branch. The combined tree with #20 and the language checks passed 132 unit tests, the production build, all 36 browser checks and the simulated microphone suite. [The demo announcement](https://x.com/ShivamSinghMer/status/2136518931741552923) and the earlier language post both have social receipts. The feedback form was submitted. Check approvals before counting points.

## Caption and correction evidence

See [TESTING.md](TESTING.md#ten-language-caption-check) for the ten-script caption matrix. All 19 live tests passed with fictional input. The memory API uses Prism to check for an absent object and Token Factory for extraction. The hosted demo runs key-free and cannot call those APIs. The next review should cover mixed positive and negative descriptions with native speakers. The [language update](https://x.com/ShivamSinghMer/status/2136515525794800029) has a social receipt. Sarvam confirmed receipt of the project update after the merged build went live. Approval remains unverified.

## Integration checks for #11 and #20

The edit renderer stays in `app/world.tsx`. Review the narrated scene in `components/scene/VoiceWorld.tsx`, including radio placement after moving a bed, camera travel on narrow screens and the compact speaker card. The local room requires Web Locks for approval and undo. Discard still works without a lock. New furniture tries its usual position before searching the current floor grid.

For walk follow-ups, signed-out visitors get local questions. The server checks a Supabase identity before asking Sarvam. Each worker allows eight calls per user and 80 total per minute. This is an instance-local budget. Use a shared quota before scaling across workers. No migration is required. Have native speakers review the revised Assamese, Bodo, Kashmiri and Tamil text.

The integration draft for Janvi is “Move the charpai and listen as the camera follows the story. We paired Kissa’s courtyard lighting with a smaller speaker card so you can see the room while you listen. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”. This draft remains unused. The merged build has a project receipt.

Public main branch at https://github.com/Shivamsinghmer/kissa. Start with README.md. The original PLAN.md describes the proposed sprint. Review ARCHITECTURE.md, FLOW.md, DESIGN.md and [REVIEW.md](REVIEW.md). Shivam approved the practice editor architecture. Nandi’s review of [PR #23](https://github.com/Shivamsinghmer/kissa/pull/23) was requested.

## Two storeys and story languages

On `main`, the opening voice scene uses `components/scene/VoiceWorld.tsx`. Person highlights follow actual bed positions. The model and room editors use `app/world.tsx`. Keep both browser suites, `e2e/studio.spec.ts` for the narrated room and `e2e/courtyard.spec.ts` for the original editor. The welcome scene becomes a personal layout only through **Use this courtyard → Keep changes**. A new memory stays in this tab until reload. The merge and language milestone share the outreach draft below. See PR #11 for integrated checks. See the [demo steps](README.md#build-a-two-storey-house) and [browser scenarios](e2e/storeys.spec.ts). In the village or city, open **Build house → Storeys → Two storeys**. Choose wings independently, keep the draft and walk upstairs to the rear bedroom. Climb down before undoing. Earlier single-level saves still work. House plans stay in this browser. Shared rooms do not sync the house layout.

- Shivam updated `lib/placement/{home,walk}.ts`, `components/scene/{District,WalkCamera}.tsx` and `components/studio/walk`. Stair endpoints, gallery bounds and gallery geometry need to stay aligned.
- The [language registry](lib/languages.ts) covers the 22 scheduled Indian languages and English. In the studio, choose Tamil and Urdu captions. Try a sample, translate it and check that the Tamil text remains editable. Other paths include recorded speech, scene descriptions and walk prompts. See `app/studio.tsx`, `components/studio/StoryLanguage.tsx`, `messages/studio`, `app/api/memory` and `lib/server/captions.ts`. Review the machine translations with fluent speakers. Secondary controls can still appear in English. Device voices vary.
- The earlier 121-unit-test run preceded the final checks above. The [language migration](supabase/migrations/202612260100_story_languages.sql) passed an isolated PostgreSQL check for 23 codes. Shared deployment remains unverified.
- Janvi can gather the exterior, upper room and caption screenshots. The language post has a receipt. The separate house draft below is unused.
- X draft — “Was Dadi’s room upstairs? In Kissa you can now build a two-storey home, climb the stairs and open the family wardrobe. Try a Tamil memory with Urdu captions. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”

## Team onboarding

[Shivam](team/SHIVAM.md) · [Nandi](team/NANDI.md) · [Anshika](team/ANSHIKA.md) · [Janvi](team/JANVI.md)

Each guide includes a copyable agent prompt, file list, five daily checklists and a handoff block. Use [CONTRIBUTING.md](CONTRIBUTING.md) for proposed interfaces and integration order. Keep the original studio tests passing when moving it to /demo. Use npm run verify for offline checks.

## Working baseline

app/studio.tsx orchestrates EN/HI prompts, samples and local history. app/world.tsx draws the miniature. lib/scene.ts owns allowed IDs and fixture parsing. app/api/memory/route.ts handles conditional provider requests. The account screens use `components/ui/Entry.tsx` and `lib/i18n/entryClient.ts`. Stageshow supplies the badge and framing guidance. Transitions.dev informs the reduced-motion-aware review panel.

The walk includes 24 original GLBs, three furnished rooms and bilingual memory prompts. Start with [the model guide](components/scene/models/README.md), [the room layouts](lib/placement/home.ts) and [the interior catalogue](lib/placement/interiors.ts). Room changes can be previewed and undone. Walk replies are temporary.

Node 24 on Windows. The baseline includes mocked provider checks, mobile and desktop Chrome flows, and reload and undo coverage. Tests do not certify visual quality, real devices, live credits or language accuracy.

## Resume here

1. Review [open decisions](REVIEW.md) together. Check individual registration and team instructions. Anshika collects volunteer phrases and Janvi schedules a family session.
2. Nandi and Anshika verify email sign-in, reload and logout. See [database status](supabase/README.md#migration-order). Verify the migration history before making changes. Resolve the create/join revision collision documented in [Nandi’s guide](team/NANDI.md#december-26--rooms-invitations-and-shared-approval).
3. Try **Share preview across tabs** in `/room/demo-home`. Shivam’s [editor notes](team/SHIVAM.md#shared-room-editor--featshared-room-editor) cover the versioned layout, object selection and paired review test. The practice store uses a single browser profile. The base live client still returns an asset list and declines proposals, decisions and undo. Review the contract with Nandi before enabling private edits.
4. Anshika’s dashboard and host invite dialog are merged. Verify the explicit join on two devices and check guest access after reopening. Practice tabs share a browser profile.
5. Janvi builds the object-specific panel from [the fixture contract](lib/contracts/rooms.ts). Shivam supplies the selection callback. Test the two beds, stale loads and a failed save. The demo card and temporary walk replies do not provide saved room stories.
6. Test both charpais on a physical phone, then record the two-device acceptance result and review the already submitted claims. Use [the checklist](TASKS.md) before new outreach.

Share [KISSA-STORY.md](KISSA-STORY.md) for the spoken product vision. Use the README and model guide for what reviewers can try today.

## Dec 29 · Entry and Mithu follow-ups

PR #82 passed post-merge CI. The follow-up removes public sample routes and links. Use /login and the ordinary Supabase account flow. The shared fictional account is for judges only. Retire it after judging. Landing voice examples and the public walkthrough remain available. Direct /demo and /room/demo-home require explicit fixture mode for development.

HomeCall checks room facts against the latest answer before replacing the sketch. FamilyHelper reviews a bedroom kite and an additional storey without writing before approval. No schema change. Verify on production after deployment, including the mobile keyboard and a saved story. The final submission remains a private draft.

## Dec 29 · Regional object names

Work is on `feat/mithu-local-object-names` from merged PR #83. See GUIDED-HOMES.md for the bathroom example. The matcher translates input to catalogue labels only. Keep saved names and story content stable. Local aliases work without text sharing. The guide prompts use the same list for consented Sarvam interpretation. Regional wording is a draft pending fluent review. No database changes or submission actions.

## Dec 29 · Walkthrough help and replacing rooms

The right-side Controls guide distinguishes touch and keyboard input. Mithu recognizes explicit room substitutions, asks which matching room, and uses the existing protected room-removal preview. See GUIDED-HOMES.md for phrasing and TESTING.md for coverage. No schema change. Verify on a physical phone when available.
