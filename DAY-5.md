# Kissa · BRX Devs · Tuesday, 29 December 2026

**Submit by 16:00 IST if the form is open. Verify the receipt by 20:00. The team cutoff is 23:59 IST tonight.** [Sarvam](https://www.sarvam.ai/year-end-hackathon#update) lists Dec 30 for closing and directs entrants to Discord for final instructions. The exact closing time and final link still need confirmation. Follow any earlier official deadline.

**First action for Shivam** — Find the official Discord announcement now. Check the track, format, video limit, link permissions and timezone. If the link is missing, ask an organizer early and have the package ready offline. The leaderboard update, social receipts, earlier checkpoints and [TTS survey](https://tally.so/r/jex4QY) are separate.

## Plan for today

| IST | Owner | Deliverable |
| --- | --- | --- |
| Now | Shivam + Janvi | Finish the outstanding morning return visit below. Anshika checks the return path and Nandi checks the saved state. |
| 10:30–11:00 | All four | Run the fresh-room rehearsal. Report a failed step immediately with device, build and expected result. |
| 11:00–12:00 | All four | Fix release blockers only. Retest on the affected device. Send Shivam tested commit, result, limitations and [review decision](REVIEW.md). |
| 12:00 | Shivam + Nandi | Agree on a release commit, check CI and deployment, record exceptions and freeze features. Confirm the site runs the intended build. |
| 13:00–14:30 | Janvi + Anshika | Record and edit the walkthrough with Shivam. Nandi repeats login, permissions and reopen on the release. |
| 14:30–15:30 | Shivam + Janvi | Check the [repository](https://github.com/Shivamsinghmer/kissa), [live site](https://kissa-sage.vercel.app/), [public demo](https://kissa-sage.vercel.app/demo) and video in a signed-out browser. Check captions, sound, setup instructions, asset credits and privacy. |
| 16:00 | Shivam | Submit one authorized final entry for BRX Devs, track **Call Family More**, following the official form. Save the confirmation and timestamp privately. If the form is unavailable, escalate and keep checking for the official route. |
| By 20:00 | Shivam + Janvi | Verify entry receipt and public links again. Check leaderboard review independently. Reserve the evening for access issues, missing receipts and organizer follow-up. |

## Two distinct runs

1. **Yesterday’s home.** Open the saved Dec 29 home from My places in the original account. At setup there was one open question on Charpai 2 and none on Charpai 1. Answer once, reload and verify the language and correct bed. Preserve the home. Record a consenting relative’s return separately if available. Never share account access.
2. **New fictional home.** Shivam and Anshika use the host laptop. Nandi and Janvi use a separate guest account on a phone. Check that the title stays hidden until joining via private invite. Discard a wall and confirm it stays gone. Preview two charpais and approve on the other device. Compare object IDs and revisions. Ask about bed 2, reload both devices, answer on the phone and check bed 1 is clear. Swap operators, interrupt a save, reconnect and compare revisions before retrying only if needed. Expect exactly one saved change and no lost edits. See the [rehearsal script](team/SHIVAM.md#four-person-rehearsal-still-required).

If someone cannot join, record who participated and which steps actually passed. Keep the full-team item open. Never include private room links, sign-in details or real family content in evidence.

## Individual handoffs

### [Shivam](team/SHIVAM.md)

- [ ] **Earlier** — Lead the full rehearsal, close the unconfirmed freeze and record the connected editor decision. The existing approval covers the practice editor. Check dragging on an actual phone if available. Earlier physical view-switch checks and touch emulation cover different actions.
- [ ] **Today** — Resolve any blocked edits, wrong-object replies or lost saves with Nandi. Confirm room and furniture moves match 3D after approval and reload. Update the README, licence credits, judge instructions and limitations. Rehearse with Janvi, consolidate evidence and own the final submission.

### [Nandi](team/NANDI.md)

- [ ] **Earlier** — Complete the #26 permission review. Check who can approve, discard and undo, who can invite and who can delete a story. Race two approvals at the same revision and expect one commit. Close any missing evidence for simultaneous invite redemption, invalid or expired codes and reconnect after a revision gap or revocation.
- [ ] **Today** — Compare revisions across authorized clients. Resolve access, retry or persistence failures. Verify live versus practice indicators and sign-in through reopen. Audit environment names, migration order and rollback in [Supabase setup](supabase/README.md). Migrations through 13 are applied. Do not replay them. Stay available through submission.

### [Anshika](team/ANSHIKA.md)

- [ ] **Earlier** — Observe a consenting newcomer creating a place, choosing languages and inviting family without coaching. Give Janvi anonymous observations. Seek fluent feedback on Hindi, English, Hinglish and another language, including the open Manipuri doorway and window wording. Record transcript correction, original-text fallback and withdrawal wording decisions.
- [ ] **Today** — Check same-device return, expired invitation on another device, mobile navigation, language selection and empty states. With Janvi, check whether Voices makes a home without memories look lost. Fix any blocked journey. Capture landing → dashboard → invite without exposing credentials. List unreviewed translations and speech limits.

### [Janvi](team/JANVI.md)

- [ ] **Earlier** — Share the [phone findings](https://github.com/Shivamsinghmer/kissa/pull/67) with Shivam and Nandi. Confirm original device, browser mode and selection retention. Repeat only missed steps. Record demo scope, privacy, evidence and timing in REVIEW.md.
- [ ] **Today** — Verify the return, story and answer on the correct object, phone scrolling without camera movement and fixes from Anshika. Check spoken input, correction and captions separately from the [voice-note test](tests/usability/2026-12-28-family-session.md). Collect safe screenshots by noon.
- [ ] **Video** — Use fictional material. Aim for two minutes unless the official form says otherwise. Show a photo (0–15s), room and invite (15–30s), spoken build (30–65s), correction (65–80s), story (80–95s) and return with reply (95–120s). Send Shivam the playable link, setup steps, limitations and an unsent draft by 15:00.

## Follow-up from Nandi’s merged PRs

- [ ] **Shivam + Nandi, before recording** — Correct the counts in [#70](https://github.com/Shivamsinghmer/kissa/pull/70). [The registry](lib/languages.ts) has 22 scheduled languages plus English. Eleven choices have a configured Sarvam speaker. The other twelve depend on a device voice, with text available if playback fails. Report tested examples separately. [The composer](components/studio/StoryLanguage.tsx) bypasses translation for built-in examples, Hindi, English and ASCII-only input. Confirm the list of live samples before claiming coverage.
- [ ] **Anshika + Nandi, before the audio capture** — [#69](https://github.com/Shivamsinghmer/kissa/pull/69) covers the notice across 23 choices. The [file picker](app/studio.tsx) still has an English tooltip and needs a localized accessible name. Check the translated provider name with fluent speakers. Selection immediately sends the file. The [upload route](app/api/memory/route.ts) checks type and size but does not enforce the advertised duration before forwarding. Keep the recording short and use a fictional example.

## Release decision

Prioritize private access, saving without duplicates, correct story ownership, reopening the home and links a judge can open. Withhold any unsafe path. If voice fails, show typed input and describe the limitation. If a volunteer is unavailable, leave the human check open. Defer new models, integrations and cosmetic changes. Use the [test evidence](TESTING.md) and [release notes](GUIDED-HOMES.md) before repeating historical tasks.

Record the commit, deployment, device, outcome, blocker owner and retest in the handoff. Each person records their own decision. The [five social receipts and project update](TASKS.md#dec-29--floor-plan-release-and-x-posts) are already logged. Avoid duplicate claims. Check Shipped status after the final entry.

## Message for the group

> BRX Devs, please join the two-device rehearsal at 10:30 IST. I’ll handle the return visit, release and submission. Nandi, check access, simultaneous approvals and recovery. Anshika, check onboarding and languages and capture the invite flow. Janvi, verify the reply and prepare the walkthrough. Send blockers immediately and your tested commit, result and limitations by noon. Recording at 1 PM, video by 3 PM, submission target 4 PM. Please share the official Discord submission announcement in the group as soon as you see it.
