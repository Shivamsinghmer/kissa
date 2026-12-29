# Kissa · BRX Devs · Tuesday, 29 December 2026

**Submit by 16:00 IST if the form is open. Verify the receipt by 20:00. Finish before midnight tonight.** [Sarvam’s FAQ](https://www.sarvam.ai/year-end-hackathon/faq) confirms the event ends at 00:00 IST on Dec 30. Dec 29 is the last full day. Check Discord for the final form and any earlier submission cutoff.

**First action for Shivam** — Find the official Discord announcement now. Check the track, format, video limit, link permissions and timezone. If the link is missing, ask an organizer early and have the package ready offline. The leaderboard update, social receipts, earlier checkpoints and [TTS survey](https://tally.so/r/jex4QY) are separate.

## Release candidate

[Runtime at d6c2e4b](https://github.com/Shivamsinghmer/kissa/commit/d6c2e4b) includes [#72](https://github.com/Shivamsinghmer/kissa/pull/72) and [#73](https://github.com/Shivamsinghmer/kissa/pull/73). [CI passed](https://github.com/Shivamsinghmer/kissa/actions/runs/52458917696). Vercel deployed both. [Production checks](TESTING.md#day-5-release-evidence) passed for the upload guard, language controls, empty Voices view and saved return. [Documentation PR #74](https://github.com/Shivamsinghmer/kissa/pull/74) deployed at `4a797aa`. The team still needs to agree on the release commit and record each review.

## Plan for today

| IST | Owner | Deliverable |
| --- | --- | --- |
| Morning | Shivam + Janvi | [Saved room passed](team/SHIVAM.md#dec-29--release-checks). Janvi’s participant visit and Nandi’s cross-client check are separate. |
| As soon as all four are available | All four | Run the fresh-room rehearsal. Report a failed step immediately with device, build and expected result. |
| 11:00–12:00 | All four | Fix release blockers only. Retest on the affected device. Send Shivam tested commit, result, limitations and [review decision](REVIEW.md). |
| 12:00 | Shivam + Nandi | Agree on a release commit, check CI and deployment, record exceptions and freeze features. Confirm the site runs the intended build. |
| 13:00–14:30 | Janvi + Anshika | Record and edit the walkthrough with Shivam. Nandi repeats login, permissions and reopen on the release. |
| 14:30–15:30 | Shivam + Janvi | Check the [repository](https://github.com/Shivamsinghmer/kissa), [live site](https://kissa-sage.vercel.app/), [public demo](https://kissa-sage.vercel.app/demo) and video in a signed-out browser. Check captions, sound, setup instructions, asset credits and privacy. |
| 16:00 | Shivam | Submit one authorized final entry for BRX Devs, track **Call Family More**, following the official form. Save the confirmation and timestamp privately. If the form is unavailable, escalate and keep checking for the official route. |
| By 20:00 | Shivam + Janvi | Verify entry receipt and public links again. Check leaderboard review independently. Reserve the evening for access issues, missing receipts and organizer follow-up. |

## Two distinct runs

1. **Saved home · passed.** Shivam answered once on Charpai 2. After #73 the saved home reopened from My places with both choices visible. One answered question survived reload on bed 2. Bed 1 stayed clear. Preserve the room unchanged. Janvi’s consenting participant needs a separate fictional question in another room.
2. **New fictional home.** Shivam and Anshika use the host laptop. Nandi and Janvi use a separate guest account on a phone. Check that the title stays hidden until joining via private invite. Discard a wall and confirm it stays gone. Preview two charpais and approve on the other device. Compare object IDs and revisions. Ask about bed 2, reload both devices, answer on the phone and check bed 1 is clear. Swap operators, interrupt a save, reconnect and compare revisions before retrying only if needed. Expect exactly one saved change and no lost edits. See the [rehearsal script](team/SHIVAM.md#four-person-rehearsal-still-required).

If someone cannot join, record who participated and which steps actually passed. Keep the full-team item open. Never include private room links, sign-in details or real family content in evidence.

## Individual handoffs

### [Shivam](team/SHIVAM.md)

- [x] Reopened the saved home, verified the live fixes and updated the README, judge instructions, limitations and licence credits. Local Motorola checks covered dragging, room swaps, persistence and roof access.
- [ ] Confirm the final form, track, teammate fields and video rules. Lead the rehearsal, retest blockers with Nandi and record the connected editor decision. Agree on the release commit by noon.
- [ ] Rehearse with Janvi at 13:00, check the public package signed out, submit once authorized and verify the receipt.
- [ ] **Today** — Resolve any blocked edits, wrong-object replies or lost saves with Nandi. Confirm room and furniture moves match 3D after approval and reload. Update the README, licence credits, judge instructions and limitations. Rehearse with Janvi, consolidate evidence and own the final submission.

### [Nandi](team/NANDI.md)

- [ ] **Earlier** — Complete the #26 permission review. Check who can approve, discard and undo, who can invite and who can delete a story. Race two approvals at the same revision and expect one commit. Close any missing evidence for simultaneous invite redemption, invalid or expired codes and reconnect after a revision gap or revocation.
- [ ] **Today** — Compare revisions across authorized clients. Resolve access, retry or persistence failures. Verify live versus practice indicators and sign-in through reopen. Audit environment names, migration order and rollback in [Supabase setup](supabase/README.md). Migrations through 13 are applied. Do not replay them. Stay available through submission.

### [Anshika](team/ANSHIKA.md)

- [ ] **Earlier** — Observe a consenting newcomer creating a place, choosing languages and inviting family without coaching. Give Janvi anonymous observations. Seek fluent feedback on Hindi, English, Hinglish and another language, including the open Manipuri doorway and window wording. Record transcript correction, original-text fallback and withdrawal wording decisions.
- [x] Published and merged #73 from Anshika’s account. Verified language controls, first-story prompts and the saved return on production. The expired invite check used local Motorola Chrome.
- [ ] Give Janvi the sanitized landing, dashboard and invite captures privately. Report any remaining navigation or language issues before recording.

### [Janvi](team/JANVI.md)

- [ ] **Earlier** — Share the [phone findings](https://github.com/Shivamsinghmer/kissa/pull/67) with Shivam and Nandi. Confirm original device, browser mode and selection retention. Repeat only missed steps. Record demo scope, privacy, evidence and timing in REVIEW.md.
- [ ] **Today** — Arrange a separate consenting relative’s return if available. Check object, language, access, phone scrolling and voice correction with captions. Log gaps separately from the [two-phone recording test](tests/usability/2026-12-28-family-session.md). Collect safe screenshots by noon.
- [ ] **Video** — Use fictional material. Aim for two minutes unless the official form says otherwise. Show a photo (0–15s), room and invite (15–30s), spoken build (30–65s), correction (65–80s), story (80–95s) and return with reply (95–120s). Send Shivam the playable link, setup steps, limitations and an unsent draft by 15:00.

## Follow-up from Nandi’s merged PRs

- [x] **Shivam** — #72 corrected the [#70](https://github.com/Shivamsinghmer/kissa/pull/70) counts. There are 23 interface choices, 11 configured Sarvam narrations and 12 device-dependent choices with text fallback.
- [x] **Shivam + Anshika** — #72 checks clip duration before forwarding. #73 links the localized picker to the [#69](https://github.com/Shivamsinghmer/kissa/pull/69) notice. Production rejected malformed and exactly 30-second clips. All 23 picker labels and disclosures were checked at desktop and narrow widths. Fluent feedback is still due.

## Release decision

Use this record when the team meets. Keep any private confirmation outside Git.

| Item | Current evidence | Needed to close |
| --- | --- | --- |
| Release | Candidate `4a797aa` deployed | Agreed commit, time, owners and exceptions |
| Rehearsal | Single-account return passed | Fresh-room host and guest results, including interrupted save and revision count |
| Review | Earlier practice approval only | Each person’s connected release decision in [REVIEW.md](REVIEW.md) |
| Recording | [Script](docs/demo-script.md) and entry captures prepared | Playable public URL checked signed out |
| Final entry | Social and project receipts logged separately | Official instructions, submission timestamp and private receipt check |

Prioritize private access, saving without duplicates, correct story ownership, reopening the home and links a judge can open. Withhold any unsafe path. If voice fails, show typed input and describe the limitation. If a volunteer is unavailable, leave the human check open. Defer new models, integrations and cosmetic changes. Use the [test evidence](TESTING.md) and [release notes](GUIDED-HOMES.md) before repeating historical tasks.

Record the commit, deployment, device, outcome, blocker owner and retest in the handoff. Each person records their own decision. The [five social receipts and project update](TASKS.md#dec-29--floor-plan-release-and-x-posts) are already logged. Avoid duplicate claims. Check Shipped status after the final entry.

## Message for the group

> BRX Devs, #72–74 are live. Please join the two-device rehearsal now using a fresh fictional room. I’ll host and confirm the submission form. Nandi, check access, concurrent approvals and reconnect. Anshika, check entry and languages and share safe captures privately. Janvi, verify the second-bed reply and prepare the 13:00 recording. Send your result for 4a797aa and any blockers by noon. We need a playable link by 15:00 for our 16:00 submission target.
