# BRX Devs leaderboard runbook

## Dec 29 · Final entry still open

[Five social claims and one project update](TASKS.md#dec-29--floor-plan-release-and-x-posts) have receipts. Before these submissions the board showed rank 126, 301 points and 20 approved posts. No subsequent award is recorded. Hold the [release draft](TASKS.md#day-5--dec-29) and both update checks. Do not repeat today’s submissions.

[Sarvam’s FAQ](https://www.sarvam.ai/year-end-hackathon/faq) confirms a midnight IST finish at the start of Dec 30. Have all four teammates’ details, problem statement and chosen track ready. Check Discord for the final form, video requirements and any earlier cutoff. Follow [the schedule](DAY-5.md) and keep the confirmation private. Check Shipped status and points separately.

## Earlier evidence and outreach history

### Connected family home evidence

The [Dec 28 X post](https://x.com/ShivamSinghMer/status/2137466672105852989) uses four screenshots from the [live practice room](https://kissa-sage.vercel.app/room/demo-home) and a fictional family exchange. Sarvam acknowledged the [social claim and project update](TASKS.md#dec-28--connected-family-home). The [Dec 28 score log](TASKS.md#day-4-x-posts) shows rank 69 with 301 points at 17:08 IST, including a 46/50 project score and 80 points for 20 approved posts. The five additional approvals reached today’s limit. No resubmission is needed. See [the family walkthrough](FLOW.md#connected-family-home) and [verification notes](TESTING.md#family-home-verification) for the separate two-account test. Indus Cowork is a manual exchange. The TV and album display files locally.

Use **BRX Devs** for the team, **Kissa** for the product and the same Luma account for every update.

### Product evidence for Shivam’s next update

**Dec 26, about 13:10 IST** · [Receipt check](TASKS.md#dec-26-receipt-check) verified 211 total points, including 24 for posts and 10 for feedback. The [room follow-up](TASKS.md#room-review-follow-up) is a draft. Social and project checks are queued and unsent. No new submission was made.

**Dec 26 · Local branch only · Unsent.** [Story tools](docs/story-tools.md) adds separate Token Factory embeddings, Dictate, Document AI, Voice Agents and Content Studio paths. See [live provider checks](integration/tools.test.ts) and [the browser interview](integration/interview.test.ts). The Cowork handoff was checked with a fictional quote in the Indus web app. Treat this as a manual exchange. The one-click archivist uses Managed Agents. Ask whether the handoff qualifies before claiming Cowork credit.

- [ ] X draft in [TASKS](TASKS.md#story-tools-review-queue). Confirm public availability and use a fictional example only.
- [ ] Social claim remains unsent. Submit an authorized public URL once after publication.
- [ ] Project update remains unsent. Verify merged public code and a working link, then select only evidenced products. No approval or points assumed.

Shivam will fill the form. Check [the memory route](app/api/memory/route.ts) before changing the product list. Saaras v4 transcribes speech, Sarvam 105B interprets scene descriptions and Mayura / Sarvam Translate generates captions. The scene extraction request now uses the V2 chat completions endpoint documented under [Token Factory](https://docs.sarvam.ai/api/token-factory/chat-completions). This is the platform serving the 105B request. Separate leaderboard credit for the platform is unconfirmed.

Bulbul v3 generated the launch film’s narration. The application now includes four [Sarvam demo clips](public/demo/README.md) and a [Bulbul v3 route](app/api/voice/route.ts) for added Hindi and English memories. The browser fallback is labelled separately. Possible negations now go through [Sarvam Prism](https://docs.sarvam.ai/api/token-factory/decisions-api) before a proposed addition. Dictate, Document AI, Voice Agents, Content Studio and Cowork are not claimed. Both new video files remain local. Do not submit local file paths or template dashboard numbers as evidence.

Checked the [official points page](https://www.sarvam.ai/year-end-hackathon#points), [update forms](https://www.sarvam.ai/year-end-hackathon#update) and [live leaderboard](https://www.sarvam.ai/year-end-hackathon#leaderboard) on Dec 25, 2026. The leaderboard contributes 10% and judging contributes 90%. Recheck the live rules before each milestone.

## Current scoring

| Category | Credit | Evidence |
| --- | --- | --- |
| Progress | 10 Started, 30 Building, 50 Shipped | Latest stage only. A working link or clip showing the core flow can support Building. Shipped requires the final submission. |
| Products | 10 each for the first three, 5 per additional product | Public code must actually use the product. |
| Build streak | 5 per day, plus 15 for all five days | Public commits on distinct days. |
| Project score | Up to 50 | Up to 10 each for functionality, Sarvam depth, usefulness, originality and polish. |
| Indian languages | 2 each for up to 10 | Count only working Indian languages. |
| Live link | 10 once | A usable public app. Localhost does not qualify. |
| Demo and README | 10 for a working demo video, 5 for setup instructions | Show the actual product flow and keep the setup steps reproducible. |
| Social | 4 per approved unique post, up to five per day | Submit each permalink once. The daily count resets at midnight IST. |
| Feedback | 10 once | [Detailed product feedback](https://tally.so/r/EqK2bo) based on an observed problem and a concrete suggestion. |

## Daily X checklist

BRX Devs aims for five distinct Kissa build posts per day on [Shivam’s X account](https://x.com/ShivamSinghMer) during the hackathon. Sarvam counts up to five approved social posts each IST day, worth four points each. Other eligible platforms share the same cap. Check the [official rules](https://www.sarvam.ai/year-end-hackathon#points) and count from midnight IST.

1. Start a fresh five-row tracker in [TASKS.md](TASKS.md#day-4-x-posts) each day. Janvi gathers safe examples and Shivam checks what was already published or submitted.
2. Prepare five different updates with evidence. Use fictional data and check screenshots for private details. Include @SarvamAI, @SarvamForDevs and #SarvamYearEndHackathon.
3. Publish only with authorization. Verify the public permalink and submit it once through the [social form](https://www.sarvam.ai/year-end-hackathon#update). Record the receipt and later approval separately.
4. Check whether the project has new evidence for a separate project update. Avoid repeating an unchanged submission for every post. Record points only when the leaderboard shows them.

## Day 1 baseline

Before the village update, the Kissa entry ranked 222 with **84 points**. This was a snapshot, and ranks can change. Started earned 10, Sarvam 105B, Saaras and Mayura earned 30, one commit day earned 5, Hindi and README earned 7, the project score was 28/50 and the approved announcement earned 4. Feedback was unclaimed. No demo or live link credit was visible.

Use the Luma registration email privately and keep the team name consistent. Tag @SarvamAI and @SarvamForDevs and include #SarvamYearEndHackathon. The [wall](https://www.sarvam.ai/year-end-hackathon/wall) and social form are alternative submission paths for the same post. The project form is separate. Reviews take about three hours and pause midnight–8 AM IST. Record receipts separately from verified points in [TASKS.md](TASKS.md). Follow Discord for final submission instructions.

## Published evidence

- [Announcement with poster](https://x.com/ShivamSinghMer/status/2136349460162871370) earned the first 4 social points.
- [Village and furnished-house video](https://x.com/ShivamSinghMer/status/2136420282776871073) shows an offline walk with a fictional reply and original Blender renders. This permalink was also supplied as project video evidence.
- [Day 1 rank card](https://x.com/ShivamSinghMer/status/2136420524511363306) shows the pre-update rank of 222 out of 6,427 builders. It is a historical snapshot.

Sarvam acknowledged the updated project and both new social claims on Dec 25. The team name change from Kissa to BRX Devs was submitted with the project. Wait for review before recording an increase. See [the submission log](TASKS.md#day-1--dec-25). These posts cover the furniture work and this documentation update.

## Earlier drafts

## Draft 1 · unpublished

What did your grandparents’ courtyard look like? We’re building Kissa so families can remember it together. Today our local prototype turns “Ek bada aangan tha” into a 3D courtyard you can preview, undo and reopen in the same browser. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon

Attach a short fictional courtyard capture after verifying the build. Next stories for X are two-device editing, multilingual voice, a story attached to a radio and a return visit. Publish only demonstrated results.


## Team update

Unused alternative from before the announcement. The published links above cover this work.

Kissa is public! Our 3D courtyard demo now remembers approved edits in the same browser. Teammates can build and test without API keys. https://github.com/Shivamsinghmer/kissa @SarvamAI @SarvamForDevs #SarvamYearEndHackathon

## Live integrations

Unpublished Day 1 alternative. Use fictional inputs and crop all account details.

Kissa now turns “Ek bada aangan tha” into a 3D courtyard. We tested Saaras speech recognition, Sarvam 105B scene previews and Hindi ↔ English captions with Sarvam Translate. https://github.com/Shivamsinghmer/kissa @SarvamAI @SarvamForDevs #SarvamYearEndHackathon

## Language and house demos

Day 1 snapshot supplied by Shivam showed 129 points, including four products, one language and three posts. [Ten live caption checks](TESTING.md#ten-language-caption-check) are now reproducible. No new points are confirmed. Check the project review separately.

[Language post](https://x.com/ShivamSinghMer/status/2136515525794800029) submitted once to Sarvam. Receipt confirmed, review pending. Can Dadi tell it in Tamil while you read it in Urdu? In Kissa, captions sit beside the original memory. We tested a family story in 10 Indian languages with Sarvam Translate. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon

[Public demo announcement](https://x.com/ShivamSinghMer/status/2136518931741552923) submitted once. Both post receipts and the feedback submission are confirmed. The leaderboard was still showing 129 points at the last check. Do not resubmit these links.

**Unused house draft** — Where did Dadi keep the quilts? Upstairs, in the room at the back. In Kissa you can describe that room, preview the layout, climb the stairs and tell the story at the bed. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon
