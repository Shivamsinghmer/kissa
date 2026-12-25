# Handoff · Dec 25 · Day 1

Public main branch at https://github.com/Shivamsinghmer/kissa. Start with README.md. The original PLAN.md is the proposed sprint, not a completion report. Review ARCHITECTURE.md, FLOW.md, DESIGN.md and REVIEW.md. Every signoff is pending.

## Team onboarding

[Shivam](team/SHIVAM.md) · [Nandi](team/NANDI.md) · [Anshika](team/ANSHIKA.md) · [Janvi](team/JANVI.md)

Each guide includes a copyable agent prompt, file list, five daily checklists and a handoff block. Use [CONTRIBUTING.md](CONTRIBUTING.md) for proposed interfaces and integration order. Only the current demo exists at the time of this split. Keep the original studio tests passing when moving it to /demo. Use npm run verify for offline checks.

## Working baseline

app/studio.tsx orchestrates EN/HI prompts, samples and local history. app/world.tsx draws the miniature. lib/scene.ts owns allowed IDs and fixture parsing. app/api/memory/route.ts handles conditional provider requests. app/login.tsx and supabase/migrations are optional development scaffolding. Stageshow supplies the badge and framing guidance. Transitions.dev informs the reduced-motion-aware review panel.

Node 24 on Windows. The baseline includes mocked provider checks, mobile and desktop Chrome flows, and reload and undo coverage. Tests do not certify visual quality, real devices, live credits or language accuracy.

## Resume here

1. Run npm run outreach and open TASKS.md. Day 1 announcement published and submitted to the Sarvam wall. See TASKS.md for the permalink. Separate project form submitted with the public repo and all three tested products. Both receipts confirmed. Approval and points pending.
2. Seven live checks passed on Dec 25. The rooms migration was applied manually in the Kissa SQL editor. Do not rerun it there. The rollback test verified owner access and isolation. Email delivery verified, user callback pending. See TESTING.md for opt-in reproduction. No API quota or membership guard yet. Do not expose a credentialed server publicly.
3. Review the diagrams together. Build membership and transactional approvals next. Replace fixed placements and array snapshots with object IDs and events. Approved demo layouts and undo history now survive reload in this browser when Supabase auth is unconfigured. No shared rooms, stored stories, integrated microphone or 23-language catalogue yet.
4. Follow AGENTS.md after each change. Keep personal contacts and tokens outside Git.

Team checks passed on a fresh Windows clone and GitHub Linux runner (10 unit tests, 3 browser tests, production build). Pinned checkout and setup-node to v6 commits to address the initial runner warning.
The README links to Day 1 product evidence and the concept poster. Proposed extensions are recorded in ARCHITECTURE.md for review. The announcement already covers this documentation update.
Share KISSA-STORY.md with new teammates for a spoken product walkthrough and feature status. Project update refreshed with Discord handle, awaiting approval. The story is internal onboarding material covered by the existing announcement.
