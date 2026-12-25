# Working on Kissa

Start with HANDOFF.md, TASKS.md and README.md. Check git status and recent commits. PLAN.md is the supplied vision, ARCHITECTURE.md distinguishes shipped code from proposals, FLOW.md describes interactions, REVIEW.md records decisions. Preserve teammate edits.

## Before editing

[Shivam](team/SHIVAM.md) · [Nandi](team/NANDI.md) · [Anshika](team/ANSHIKA.md) · [Janvi](team/JANVI.md)

When working for one person, read their guide and CONTRIBUTING.md. Use an explicitly chosen name or the assigned task and paths. If assignments overlap and the intended scope is unclear, resolve that before editing shared files. These guides supersede older task splits. Work on the next unfinished item for the requested day within that person's files. Check what has already merged before implementing proposed routes. Never overwrite another person's changes. Keep incomplete integrations behind fixtures. Report missing contracts in the PR. Use the shared merge sequence. Keep fixture mode usable without credentials. Never put API secrets, raw family data or private invitation links in logs, public code or posts. Keep scene edits previewable. Run npm test and npm run build before handing off.

After EVERY commit or significant change follow TASKS.md and HACKATHON.md. Queue an X draft and both Sarvam update checks, include evidence and record what remains unsent. Do not publish or submit without explicit authorization. Reconcile skipped hooks with npm run outreach. Record files, tests, next step and blockers in your PR or own guide. Shivam consolidates shared changes in HANDOFF.md and TASKS.md. Janvi gathers the drafts and approval evidence. Never mark a review approved or points awarded without evidence.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
