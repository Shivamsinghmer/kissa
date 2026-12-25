# Anshika · Kissa · December 25–29, 2026

**First outcome.** A visitor can try the current studio from the landing page without a key. Someone returning can sign in, choose an existing place or create one. Someone invited can join directly.

## Paste this into your coding agent

```text
I am Anshika. Read AGENTS.md, HANDOFF.md, CONTRIBUTING.md and team/ANSHIKA.md.
Check git status, current branch, recent commits and actual exports first.
Work on my next unfinished task for the requested day. Respect the paths in my guide.
Build the entry pages and navigation. Preserve the existing studio at /demo in the same PR as the root change.
Use scoped CSS, accessible forms and the agreed client. Do not implement database logic or edit the canvas.
Use a small local fixture when a dependency is missing. Do not invent a live success.
Keep main buildable. No unmerged imports, unrelated formatting or edits in another person's files.
Run focused tests and npm run verify. Report exactly what ran and any blockers.
Return the files changed, how to exercise the feature, the next handoff and an outreach draft.
Never post, deploy, submit forms or change a shared database without explicit authorization.
```

## First session

Read the [story](../KISSA-STORY.md), [current status](../HANDOFF.md) and [page and interface agreements](../CONTRIBUTING.md#how-the-pages-connect). Use Node 24, npm and Chrome. In a fresh clone, run the following once. If resuming, switch to your existing branch and preserve local work.

```sh
git status -sb
git switch main
git pull --ff-only origin main
git switch -c feat/frontend-entry
npm ci
npm run dev
```

Work at [127.0.0.1:3000](http://127.0.0.1:3000). With no keys, use fixtures. If keys exist, set `KISSA_FIXTURE_MODE=1` locally for offline work. Keep `.env.local` private. Dates below use IST. Check the tree before creating proposed files. Do not repeat completed Day 1 work.

## Pages and files

You edit existing `app/page.tsx`, `app/layout.tsx`, `app/login.tsx`, `app/Badge.tsx`, `app/Badge.css` and `e2e/studio.spec.ts`. The following routes are new. Use the listed page files with sibling CSS modules, loading and error states.

| Page and file | What someone sees and what happens next |
|---|---|
| `/` · `app/page.tsx` | Explain the family use case in one sentence. **Try a courtyard** opens `/demo`. **Start a place** opens `/login` or an existing session’s dashboard. Use the poster only as concept artwork. |
| `/demo` · `app/demo/page.tsx` | Preserve the existing root’s studio import, dynamic server configuration and fixture behavior. Adjust relative paths. Label fixture and live modes accurately. Never require a login for the fixture flow. |
| `/login` · `app/login/page.tsx` | Reuse the existing form. Show email, pending, code or link instructions, change email, retry and error states. A verified first session goes to onboarding. Returning users go to the dashboard. |
| `/onboarding` · `app/onboarding/page.tsx` | Ask for display name and preferred languages. Explain that speech can differ from captions. Save, then open the dashboard. |
| `/dashboard` · `app/dashboard/page.tsx` | List permitted places with title, last activity if available, and a create button. Show an empty prompt for zero results. Open `/room/[roomId]` by ID, never by title. |
| `/create` · `app/create/page.tsx` | Request a trimmed title of 1–120 characters. Disable duplicate submit. Create one blank room. Navigate using the returned ID. Preserve the title on failure. |
| `/join/[token]` · `app/join/[token]/page.tsx` | Explain the invitation without exposing private room details. **Join** redeems once. Replace the URL with the room path. Show clear recovery for used, expired, invalid or revoked access. |
| `/settings` · `app/settings/page.tsx` | Edit the same preferences used during onboarding. Provide save, cancel, sign-out and a route back to the dashboard. |
| Invite overlay · `components/invites/InviteDialog.tsx` | Export a named `InviteDialog`. Accept `roomId, client, onClose`. Ask for a link only on explicit action. Show copy confirmation, expiry and single-use guidance. Shivam mounts this inside the room. |

Other paths you can create are `components/ui/`, `components/onboarding/`, `components/dashboard/`, `components/i18n/`, `lib/i18n/`, `messages/shell/` and `e2e/entry.spec.ts`. Shivam owns `app/style.css`, `app/studio.tsx` and `app/room/`. Nandi supplies auth and room methods. Janvi handles object details. Do not create alternate copies of those screens.

## December 25 · Preserve the current demo and build the front door

- [ ] Open the current `/` first. Read the original browser tests. Ask Shivam when the global CSS scoping change is merging. Build your landing component with its own CSS module so it can be reviewed independently.
- [ ] In one small PR, move today’s root rendering to `/demo`, make `/` the landing page and update every navigation in `e2e/studio.spec.ts` from `/` to `/demo`. Preserve all assertions. Do not duplicate the root with `app/(marketing)/page.tsx`. Keep the existing `Studio` props until a coordinated change lands.
- [ ] Build login and onboarding using a fixture adapter in your own folder while waiting for Nandi. Distinguish “email sent” from “session verified”. Support pasting a code, resend cooldown and expired-code recovery. Preserve the default export used by the current studio and keep imports that need keys out of the fixture render.
- [ ] Sketch dashboard states with fictional data. Use a loading state, no places, two places with similar names, and a retry state. Keep incomplete destinations disabled with a clear reason until their PR merges.

**Pass** when a visitor can reach a working blank studio in one click and all three existing browser tests still pass. Send Shivam the new demo URL and sign-in transitions.

## December 26 · Create, revisit and invite

- [ ] Wire `getProfile` and `updatePreferences` after sign-in. Use Nandi’s verified session and supported callback paths. Reject external return URLs. Clear private page state on logout and when membership is denied.
- [ ] Connect `getMyRooms`, `createRoom`, `createInvite` and `joinRoom` through [the shared client](../CONTRIBUTING.md#proposed-client-calls). Show live failures instead of seeded rooms. Keep fixture data clearly labelled. A guest should not have to sign up as a new host.
- [ ] Join must wait for a human click. Avoid automatic redemption during render, link previews, prefetch or refresh. On success use route replacement so the token leaves the visible address. Never put private links in analytics, screenshots or story content.
- [ ] Give Shivam the invite dialog import and props. Test keyboard focus, Escape, click outside, returning focus to the opener and a failed copy action. Do not regenerate links every time the overlay opens.

**Pass** when a person can create a room, reach its ID-based route and invite someone who sees the same place. Check the used-link and access-denied paths separately.

## December 27 · Make language choices independent

- [ ] Introduce `AppProviders` from `components/i18n/AppProviders.tsx` in the layout. Move your own visible copy to stable `shell` keys. Register `studio` and `memories` only after their files land. Keep English defaults. Coordinate removal of the nested studio provider with Shivam.
- [ ] Maintain a language registry for English and the 22 scheduled languages in [the plan](../PLAN.md). Track interface, speaking, caption and spoken prompt preferences separately. Include auto-detect for speech where supported. Show unavailable features honestly. Changing the interface must not change object IDs or overwrite original captions.
- [ ] Import candidate translations from Nandi. Validate placeholders and missing keys. Mark unreviewed translations, use script-appropriate fonts and RTL direction for relevant scripts. Test long names, Hindi, one other volunteer language and RTL navigation.
- [ ] Add browser cases for landing, authentication errors, dashboard creation and invalid join. Keep mock-only tests separate from any real account flow.

**Pass** when changing caption language leaves the interface intact and a missing translation falls back predictably.

## December 28 · Test the whole route

- [ ] Walk from landing to join at 390 and 1280 pixels. Check 200% zoom, large touch targets, form labels, keyboard navigation, contrast, reduced motion and the mobile keyboard. Confirm the dashboard still scrolls when content is long.
- [ ] Run the onboarding journey with someone unfamiliar with Kissa. Note where they hesitate without collecting private details. Give Janvi a short list of usability issues and retest the critical ones.
- [ ] Supply fictional screenshots for the demo. Check every visible link. Freeze new pages by 20:00.

## December 29 · Final pass

- [ ] 08:00 verify the return path on the same device and an expired invitation on another. 10:00 fix only blockers. Noon confirm navigation, language selection and empty states in the release.
- [ ] At 13:00 provide the landing, dashboard and invitation capture sequence. Avoid showing real emails, codes or tokens. Send remaining limitations to Shivam before the 16:00 target.

**If time runs short**, finish try-demo, sign-in, create, join and reopen first. Keep settings minimal and defer decorative work.

## Before sharing a change

Build first with `npm run build`. Run `npx playwright test e2e/entry.spec.ts e2e/studio.spec.ts` once the test exists, then `npm run verify` with port 3189 free. Record which checks used fake data. Follow [the branch steps](../CONTRIBUTING.md#from-branch-to-review) to stage only your paths, review the diff and open a small PR. Run `npm run outreach` after commits. Log notes in your PR or this file. Send shared tracker changes to Shivam.

At 13:00 IST tell Shivam, Nandi and Janvi which exports are ready and what is missing. At 20:00 IST demonstrate the joined path. If blocked, show the local fixture and the exact contract you still need.

```text
Anshika · date · branch / commit
Working user action and route:
Files and exports changed:
Checks passed / failed / skipped:
Fixture or live evidence:
Dependency needed from whom:
Next safe change:
X draft or existing post covering this work, project update needed:
```
