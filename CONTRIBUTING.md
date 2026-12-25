# Working together on Kissa

Start with the [README](README.md) demo and [current handoff](HANDOFF.md). The [plan](PLAN.md) describes the target product. Use [TASKS.md](TASKS.md) for progress and [REVIEW.md](REVIEW.md) for unresolved design decisions.

## Pick one first task

These are suggested lanes. Claim a task in [GitHub Issues](https://github.com/Shivamsinghmer/kissa/issues) before editing. Include your branch and affected files, then self-assign if you have access. Check existing issues first. Leave TASKS.md as a sprint summary.

| Lane | First branch | Where to work | Done when |
|---|---|---|---|
| 3D and interaction | feat/wall-openings | app/world.tsx, new components in app/scene | A doorway and window fit a wall in a fixture scene at phone and laptop widths. Show before and after. |
| Backend and AI | feat/room-members | New migration under supabase/migrations, new tests under supabase/tests | Owner and active member can read their room. Unrelated, revoked and anonymous nonmembers cannot. Test against an isolated project. |
| Language and research | test/memory-phrases | New files under lib/fixtures and a matching Vitest test in lib | Document 20 fictional utterances with language, expected action and known gaps. Include Hindi, English and Hinglish corrections. |
| QA and submission | test/return-visit | New e2e/return-visit.spec.ts and TESTING.md | Verify that discarded input and captions stay out of storage at phone width. Prepare a fictional demo clip and record the outreach status. |

Coordinate changes to app/studio.tsx, lib/scene.ts, the memory route and package-lock.json in the issue before starting. Agree on new asset IDs and action types together. Use a new timestamped migration for schema changes. Never edit an applied migration.

## From branch to review

After accepting the GitHub invite, clone once using the README. Start each task from an updated main with a clean working tree.

```sh
git switch main
git pull --ff-only origin main
git switch -c feat/wall-openings
```

Use your own branch name and file paths in these examples. Stop the production preview before rebuilding. Run the checks and inspect exactly what will become public.

```sh
npm run verify
git add app/world.tsx
git diff --cached
git commit -m "Render doorway and window fixtures in courtyard walls"
git push -u origin HEAD
npm run outreach
```

Open a [pull request](https://github.com/Shivamsinghmer/kissa/compare) to main. Link the issue with “Closes #123”, describe the test evidence and request a teammate review. Aim for one approval and green checks before merging. This is a team convention. Branch protection is not configured by this change.

If main moves, commit your work first, run git fetch origin and git merge origin/main on your feature branch, resolve conflicts with the relevant owner, then retest and push. Avoid force pushes to shared branches.

## Access and safety

- The public repo includes the source and sample configuration. A new collaborator can use the fixture demo without any keys. GitHub access does not grant access to Sarvam or Supabase.
- Use private development credentials in .env.local only. Never paste keys, email codes, signed media links or private recordings into an issue, PR, log or chat. If a key is exposed, revoke and replace it immediately.
- Run migrations only against a development instance your team controls. Coordinate with the database owner before applying shared changes. Never use privileged keys in the browser.
- Keep deployment private until the API has membership checks and usage limits. Use fictional data in public screenshots and demos.

## End of session

Update the issue with what works, what remains, and any blocked dependency. Update HANDOFF.md for changes affecting the next person. Read [the campaign checklist](TASKS.md) after every commit or important change. The submission lead coordinates the X post and both Sarvam forms to avoid duplicates. No hook publishes anything.

Optional local reminder for a new clone with no existing hooks manager:

```sh
git config --local core.hooksPath hooks
```

For design decisions, comment on the relevant PR and record the reviewer, date and commit in REVIEW.md. Do not mark another participant's approval for them.
