# Handoff · Dec 25 · Day 1

**BRX Devs** builds **Kissa** for Call Family More. See the [walkthrough](https://x.com/ShivamSinghMer/status/2136420282776871073) and [Day 1 scorecard](https://x.com/ShivamSinghMer/status/2136420524511363306). The interactive house is on [PR #11](https://github.com/Shivamsinghmer/kissa/pull/11), branch `feat/courtyard-models`. Coordinate changes to the studio, world and styles with [PR #10](https://github.com/Shivamsinghmer/kissa/pull/10).

Public main branch at https://github.com/Shivamsinghmer/kissa. Start with README.md. The original PLAN.md is the proposed sprint, not a completion report. Review ARCHITECTURE.md, FLOW.md, DESIGN.md and REVIEW.md. Every signoff is pending.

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
