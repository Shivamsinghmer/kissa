# Handoff · Dec 25 · Day 1

**BRX Devs** builds **Kissa** for Call Family More. See the [walkthrough](https://x.com/ShivamSinghMer/status/2136420282776871073) and [Day 1 scorecard](https://x.com/ShivamSinghMer/status/2136420524511363306). The interactive house is on [PR #11](https://github.com/Shivamsinghmer/kissa/pull/11), branch `feat/courtyard-models`. The branch integrates main through #19. Nandi’s materials, soft shadows, moving camera and compact speaker card live in the narrated courtyard. The editable scene keeps its own placement controls. The voice camera tracks the actual object position during playback. Holding the card microphone pauses narration. Review the transcript before keeping a story. The studio uses the new shared palette, type scale and spacing, scoped so other pages keep their layouts. Run `node e2e/scene-voice.mjs` after the build for the simulated microphone check. The existing Day 1 queue groups these integration changes with the language milestone.

## Public review

[Try Kissa](https://kissa-sage.vercel.app) runs with sample stories and browser-local edits. Production follows the GitHub main branch. The combined tree with #20 and the language checks passed 132 unit tests, the production build, all 36 browser checks and the simulated microphone suite. [The demo announcement](https://x.com/ShivamSinghMer/status/2136518931741552923) and the earlier language post both have social receipts. The feedback form was submitted. Check approvals before counting points.

## Caption and correction evidence

See [TESTING.md](TESTING.md#ten-language-caption-check) for the ten-script caption matrix. All 19 live tests passed with fictional input. The memory API uses Prism to check for an absent object and Token Factory for extraction. The hosted demo runs key-free and cannot call those APIs. The next review should cover mixed positive and negative descriptions with native speakers. The [language update](https://x.com/ShivamSinghMer/status/2136515525794800029) has a social receipt. The project claim and editorial review are pending.

## Integration checks for #11 and #20

The edit renderer stays in `app/world.tsx`. Review the narrated scene in `components/scene/VoiceWorld.tsx`, including radio placement after moving a bed, camera travel on narrow screens and the compact speaker card. The local room requires Web Locks for approval and undo. Discard still works without a lock. New furniture tries its usual position before searching the current floor grid.

For walk follow-ups, signed-out visitors get local questions. The server checks a Supabase identity before asking Sarvam. Each worker allows eight calls per user and 80 total per minute. This is an instance-local budget. Use a shared quota before scaling across workers. No migration is required. Have native speakers review the revised Assamese, Bodo, Kashmiri and Tamil text.

The integration draft for Janvi is “Move the charpai and listen as the camera follows the story. We paired Kissa’s courtyard lighting with a smaller speaker card so you can see the room while you listen. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”. The X post, social claim and project update are pending.

Public main branch at https://github.com/Shivamsinghmer/kissa. Start with README.md. The original PLAN.md is the proposed sprint, not a completion report. Review ARCHITECTURE.md, FLOW.md, DESIGN.md and REVIEW.md. Every signoff is pending.

## Two storeys and story languages

On `feat/courtyard-models`, the opening voice scene uses `components/scene/VoiceWorld.tsx`. Person highlights follow actual bed positions. The model and room editors use `app/world.tsx`. Keep both browser suites, `e2e/studio.spec.ts` for the narrated room and `e2e/courtyard.spec.ts` for the original editor. The welcome scene becomes a personal layout only through **Use this courtyard → Keep changes**. A new memory stays in this tab until reload. The merge and language milestone share the outreach draft below. See PR #11 for integrated checks. See the [demo steps](README.md#build-a-two-storey-house) and [browser scenarios](e2e/storeys.spec.ts). In the village or city, open **Build house → Storeys → Two storeys**. Choose wings independently, keep the draft and walk upstairs to the rear bedroom. Climb down before undoing. Earlier single-level saves still work. House plans stay in this browser. Shared rooms do not sync the house layout.

- Shivam updated `lib/placement/{home,walk}.ts`, `components/scene/{District,WalkCamera}.tsx` and `components/studio/walk`. Stair endpoints, gallery bounds and gallery geometry need to stay aligned.
- The [language registry](lib/languages.ts) covers the 22 scheduled Indian languages and English. In the studio, choose Tamil and Urdu captions. Try a sample, translate it and check that the Tamil text remains editable. Other paths include recorded speech, scene descriptions and walk prompts. See `app/studio.tsx`, `components/studio/StoryLanguage.tsx`, `messages/studio`, `app/api/memory` and `lib/server/captions.ts`. Review the machine translations with fluent speakers. Secondary controls can still appear in English. Device voices vary.
- Local checks passed with 121 unit tests, the production build, 19 browser tests and 8 live integration checks. English and Hindi speech and Tamil to Urdu translation were sampled live. Other language codes have automated contract coverage. The [migration](supabase/migrations/202612260100_story_languages.sql) passed an isolated PostgreSQL check with all 23 codes for stories, questions, replies and captions. It is pending on shared Supabase. Coordinate an approved migration and test private room writes with separate accounts before relying on remote storage.
- Shivam owns the next project update. Janvi can gather the exterior, upper room and caption screenshots from the browser tests. X, social claim and project update are unsent for this milestone. No points confirmed.
- X draft — “Was Dadi’s room upstairs? In Kissa you can now build a two-storey home, climb the stairs and open the family wardrobe. Try a Tamil memory with Urdu captions. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”

## Team onboarding

[Shivam](team/SHIVAM.md) · [Nandi](team/NANDI.md) · [Anshika](team/ANSHIKA.md) · [Janvi](team/JANVI.md)

Each guide includes a copyable agent prompt, file list, five daily checklists and a handoff block. Use [CONTRIBUTING.md](CONTRIBUTING.md) for proposed interfaces and integration order. Keep the original studio tests passing when moving it to /demo. Use npm run verify for offline checks.

## Working baseline

app/studio.tsx orchestrates EN/HI prompts, samples and local history. app/world.tsx draws the miniature. lib/scene.ts owns allowed IDs and fixture parsing. app/api/memory/route.ts handles conditional provider requests. app/login.tsx and supabase/migrations are optional development scaffolding. Stageshow supplies the badge and framing guidance. Transitions.dev informs the reduced-motion-aware review panel.

The walk includes 24 original GLBs, three furnished rooms and bilingual memory prompts. Start with [the model guide](components/scene/models/README.md), [the room layouts](lib/placement/home.ts) and [the interior catalogue](lib/placement/interiors.ts). Room changes can be previewed and undone. Walk replies are temporary.

Node 24 on Windows. The baseline includes mocked provider checks, mobile and desktop Chrome flows, and reload and undo coverage. Tests do not certify visual quality, real devices, live credits or language accuracy.

## Resume here

**Room editing checkpoint · Dec 25.** On `feat/courtyard-models`, open [Room plan](http://127.0.0.1:3000/room/demo-home) and try the [review flow](FLOW.md). Local approvals persist across reloads and update other tabs on this origin. This layout stays separate from the village walk. The studio at `/` now asks which bed to move and offers a scene microphone when Sarvam is enabled. See [Shivam’s notes](team/SHIVAM.md#room-plan-and-scene-commands) for dependencies.

The live room reader needs a Supabase session and room access. [The live client](lib/client/kissa.ts) still rejects proposal, review and undo requests. Keep shared editing disabled until accepted transforms can be read back and undone. Dashboard, InviteDialog and MemoryPanel exports are absent from this branch. Do not copy their unmerged implementations.

1. Check [TASKS.md](TASKS.md) and [HACKATHON.md](HACKATHON.md). The first announcement and all three products were credited. The Dec 25 baseline was 84 points. Sarvam confirmed receipt of the BRX Devs name, project demo and two new post links. Check the leaderboard and wall after review. Do not resubmit either post.
2. Seven live checks passed on Dec 25. The rooms migration was applied manually in the Kissa SQL editor. Do not rerun it there. The rollback test verified owner access and isolation. Email delivery verified, user callback pending. See TESTING.md for opt-in reproduction. No API quota or membership guard yet. Do not expose a credentialed server publicly.
3. Verify both charpais on a physical phone. Check the latest work on main and PR #10 before editing shared flows. The public walkthrough used local fixtures. It does not establish live voice quality or shared persistence.
4. Follow AGENTS.md after each change. Keep personal contacts and tokens outside Git.

At `d0eacc8`, 112 unit tests, 11 browser tests and the production build passed. The second-charpai mobile case failed on the first CI run and passed five local repetitions and the [unchanged CI rerun](https://github.com/Shivamsinghmer/kissa/actions/runs/51773215818/job/160057789003). All 24 models passed glTF validation.

Share [KISSA-STORY.md](KISSA-STORY.md) for the spoken product vision. Use the README and model guide for what reviewers can try today.
