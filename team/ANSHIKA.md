# Anshika · Kissa · December 25–29, 2026

## Dec 29 · Landing and demo follow-up

Changes in `components/ui/Landing.tsx`, `landing.module.css` and `studioTheme.css` preserve the hero, add the six revised chapters and arrange the empty demo controls on short screens. Check the [rehearsal](../components/ui/REHEARSAL.md) and the entry and studio specs before release. The next check is a physical phone in landscape after deployment.

## Dec 29 · Returning visitors and speech

[PR #73](https://github.com/Shivamsinghmer/kissa/pull/73) was published from Anshika’s account and merged after #72. The [combined deployment](../TESTING.md#day-5-release-evidence) passed all 260 unit tests, a production build, 108 browser checks and the synthetic voice flow on the final tree.

- [x] On production, checked picker labels and disclosures in 23 languages on desktop and at 360 px. Voices kept the scene visible through the first story. In the private home the saved question opened from the guided list on Charpai 2 only, with one reply after reload. No extra writes were needed.

- [x] In `app/studio.tsx` and `app/style.css`, keep the regular scene visible through the first memory. Add a first-story prompt, a focus outline, a localized audio picker linked to its disclosure, and translated reset and caption labels. Check all 21 additional catalogues in `messages/studio/room.json` with `lib/voiceCopy.test.ts`.
- [x] In `Guide.tsx` and `RoomEditor.tsx`, show the memory choices on return for small homes with up to 12 targets. Larger homes keep a collapsible list. Collapsed choices are hidden from assistive technology. Test through `e2e/return-visit.spec.ts` at phone width. Ask and answer on Charpai 2 across visits, then verify no question on Charpai 1.
- [x] Checked an expired fixture invitation on the physical Motorola. Captured the landing page, dashboard and invitation dialog before generating a link using fictional data. Shared review images stay outside Git.
- [x] Review evidence for Anshika — `e2e/scene-voice.mjs` checks a corrected transcript and localized audio controls with synthetic input. `MemoryCaption.tsx` keeps the original visible on translation failure. The withdrawal message warns that existing playback links can last up to one minute while text remains. See [the two-phone record](../tests/usability/2026-12-28-family-session.md).
- [ ] Anshika must record her own [decision](../REVIEW.md). No newcomer or fluent volunteer evidence has been supplied. Run [the anonymous newcomer exercise](#janvis-usability-handoff), check the new strings and Manipuri doorway/window terms with fluent speakers, send observations to Janvi and retest blockers.

Held draft — “Two charpais in one courtyard. Return to the second one, answer yesterday’s question, and find the first bed just as you left it.” No post sent. [Today’s five claims and project update](../TASKS.md) already have receipts. Await approval and new release evidence before considering further submissions.

## Place name playback

`components/ui/Entry.tsx` and `Welcome.tsx` use the current place name for explicit Listen requests. Empty fields read the instruction. A change or recording stops playback. For names the device must offer a local voice for the detected or interface language. A missing voice shows a notice. Sign-in information stays out of playback.

The combined production build and 236 unit tests passed. `e2e/place-listen.spec.ts` passed with mocked speech, including changes, cancellation and missing voices. Real device pronunciation still needs review.

X draft — “In Kissa’s Create a place screen, Listen now reads back the name you entered. Edit the name and the next tap reads your correction.” Unsent. The Sarvam social claim awaits publication. The project update awaits release and approval. No points claimed.

## Language picker follow-up

The sign-in form and header share the 23-language picker. `components/ui/Welcome.tsx`, `Entry.tsx`, `FamilyHighlights.tsx` and `entryPhrase.ts` use the selected language for name dictation guidance, invitation instructions and recent family activity. `entry.module.css` and `languagePicker.module.css` leave space for vowel marks. The new copy in `messages/shell/family.json` is machine translated and awaits fluent review. Confirm speech on a real device with an installed voice.

A mobile screenshot caught the email address style darkening the selected language. The sign-in regression checks the foreground colour. The same unsent draft and both pending claim checks cover this fix.

The local production build, 233 unit tests and six selected `e2e/entry.spec.ts` cases passed, including Hindi and Tamil selection, Urdu layout, short viewports, keyboard operation and 2× zoom.

X draft — “Pick the language you’re comfortable with right from Kissa’s sign-in screen, and carry it into your first family home.” Unsent. The Sarvam social claim awaits a public post. The project update awaits deployment and approval. No points claimed.

The combined local build passed 236 unit tests and four sign-in, guided preview and recording cases. A 390 CSS pixel viewport check cycled through all 23 languages on both screens, including the colour of the field label. This covers rendering and selection only. The live-mode local sign-in form was checked without sending an email. The name recorder uses the selected interface for recording prompts.

## Guided family entry · feat/anshika-family-welcome

- `components/ui/Entry.tsx`, `Welcome.tsx` and the entry styles give first-time visitors a single language default, optional separate settings and instructions they can hear. The invitation stays on screen for email code entry. Joining still requires a deliberate tap. A sign-in link opened elsewhere does not carry the invitation. The share sheet is available to hosts on supported devices through `components/invites/InviteDialog.tsx`.
- `FamilyHighlights.tsx`, `places.module.css`, `app/api/family/overview` and `lib/i18n/homeOverview.ts` provide a miniature plan, active member count and shortcuts to recent stories, questions and replies. Only active objects qualify. The dashboard uses up to 24 memberships and 60 recent records per activity type. Highlights describe recent activity, not read status. No text, audio paths or user identifiers are sent in the projection.
- The first local pass completed 233 unit tests, a production build and 22 entry cases. The combined build at 822da84 with Shivam’s 84efc12 passed 233 unit tests. The rerun passed the language default, narrow sign-in and guided-home cases. The last one opened a saved story through a local shortcut. The new optional name inputs use consented Saaras transcription on live accounts. Transcripts stay editable until submission. Verify the real microphone, email sign-in from an invitation and the latest-activity links on a signed-in deployment. The private overview still needs a real member session. No database migration is required.
- Proposed X draft — “One language choice gets a family started in Kissa. Relatives can set different captions later. We’re also making it easier to open a question directly from home. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon”
- The draft covers both welcome changes. X is unsent. Both the Sarvam social claim and project update are held for approval. No points claimed.

**First outcome.** A visitor can try the current studio from the landing page without a key. Someone returning can sign in, choose an existing place or create one. Someone invited can join directly.

## Entry flow handoff · feat/anshika-studio-ui

[PR #20](https://github.com/Shivamsinghmer/kissa/pull/20) merged through #11 into main. The compact narration card keeps the microphone available. Caption selection follows the detected source, and read-aloud keeps the preferred prompt language. Saving and undo use a per-room Web Lock. Discard still works without one.

The [final main run](https://github.com/Shivamsinghmer/kissa/actions/runs/51830858706) passed 132 unit tests, the production build and 36 browser tests. The earlier numbers below describe individual development runs. Start with the December 26 live checks.

### How to review

1. In PowerShell run `$env:KISSA_FIXTURE_MODE="1"` and `npm run dev`. Go to [the landing page](http://127.0.0.1:3000/). Use **How it works** to switch between the house, floor plan and bedroom. Scroll to **Memories** and play the neem story. Pause, resume, then advance to another speaker. Check the image, speaker and voice change together. The four thumbnails play the corresponding story. The landing page contains no 3D canvas. In **Memories**, the four pictures, speakers and captions rotate every five seconds while the gallery is at least half visible. The upper-right control pauses or resumes the slideshow. Sound starts only on request. Playing audio or hiding the tab suspends the timer. Reduced motion starts with the slideshow paused. In **Languages**, change the captions and check that the interface stays the same. Open a question, try the village and city previews in the footer, return to the top, then open **Try a courtyard**. The narrated demo and the personal editor live at [the demo route](http://127.0.0.1:3000/demo). No account is needed. A first visit has an unsaved example. Type a description to start a personal layout.
2. From **Start a place**, use a fictional address ending in `@example.invalid` and the practice code on the page. The fixture simulates email in the current browser. Live email is separate. Try an incorrect code, change email, and verify the correct one. Only verification creates a session. Choose a display name, speaking, prompt, interface and caption languages.
3. Create two places with similar titles. Keep a wall in only one. Reload both rooms and confirm separate histories. **My places** returns to the dashboard. Use the gear to edit settings or sign out.
4. Use **Invite** in the dashboard or a room, close with Escape, and open it again. No link should exist until **Create invitation**. In practice mode use a new independent tab on the same browser profile and origin. Joining requires a click. Only the invited room should be visible to that guest. Try the same link twice. Test `/join/expired-token`, `/join/denied-token` and `/join/used-token` in fixture mode.
5. Capture only fictional content. See [full tour](../docs/review/entry/full.jpg), [phone landing](../docs/review/entry/landing.jpg), [desktop landing](../docs/review/entry/desktop.jpg), [dashboard](../docs/review/entry/dashboard.jpg) and [invitation](../docs/review/entry/invite.jpg). Stop before generating a link during capture.

### Courtyard studio and room editor

- The gallery test now waits for the entrance animation before measuring the four five-second slides and the pause during audio. The complete 36-test suite passed. Physical phones and live two-account checks remain open.

- Open [the demo](http://127.0.0.1:3225/demo). In the [desktop layout](../docs/review/entry/studio.jpg), choose someone in the speaker panel, play the room and open a memory. In the [phone layout](../docs/review/entry/studio-phone.jpg), the speakers scroll horizontally. Try the village and city, then add a fictional memory. The studio styles live in `components/ui/studioTheme.css`, scoped to the courtyard. `app/studio.tsx` renders the controls. The walk controls use `components/studio/walk/walk.module.css`.
- Open [the room editor](http://127.0.0.1:3225/room/demo-home). Start with [an empty place](../docs/review/entry/room-empty.jpg), try a furnished courtyard and review the [3D preview](../docs/review/entry/room-preview.jpg). Keep it, open [Floor plan](../docs/review/entry/room-plan.jpg), drag a bed, preview and discard. Check undo and the Hindi controls. Personal rooms use their own layouts. Room actions still depend on membership and live rooms remain read-only.
- The UI changes are in `components/studio/room/RoomEditor.tsx`, `room.module.css`, `components/invites/RoomNavigation.tsx` and the room loading and error pages. No scene coordinates or saved-layout formats changed in this design pass. Test denied access before sharing a link. The demo and screenshots use fictional data.

### Dashboard, Create a place and Settings

- `components/ui/Entry.tsx` and `places.module.css` style the [first visit](../docs/review/entry/empty.jpg), [saved places](../docs/review/entry/dashboard.jpg), [place naming](../docs/review/entry/create.jpg) and [settings](../docs/review/entry/settings.jpg). Check [the mobile dashboard](../docs/review/entry/places-phone.jpg) at a narrow width.
- The courtyard postcard links to the demo. The painted doors in `components/ui/Doorway.tsx` are decorations tied to room IDs. They stay the same when the order changes. Room summaries have no thumbnail. Matching titles have a short identifier next to the date. Open the full place by selecting its name. Only hosts see **Invite**.
- On `/create` the sign above the house previews the trimmed name. The preview can shorten long names. The input and save action retain up to 120 characters. Cancel returns to the dashboard without creating a room. In fixture mode check that an empty title stays disabled and a valid submission opens exactly one new place.
- In `/settings` edit the display name or language choices and toggle automatic speech detection with Space. Save and return to check persistence, then use Cancel on a different edit to confirm it is discarded. Fixture data and screenshots are fictional. Live accounts still need separate verification.

### Sign-in and onboarding

- `AccessFrame` in `components/ui/Entry.tsx` uses the landing page’s courtyard image and fonts. The family appears beside [sign-in](../docs/review/entry/login.jpg) and [code entry](../docs/review/entry/code.jpg). The house appears beside [onboarding](../docs/review/entry/onboarding.jpg). On a phone, the picture becomes a banner above [the form](../docs/review/entry/onboarding-phone.jpg).
- `components/ui/entry.module.css` scopes the new styles to these screens. Step changes reveal the form with a short upward movement. Reduced motion skips both the reveal and the image movement. Settings shares the illustrated layout and preferences form with onboarding.
- Review with a fictional email in fixture mode. Check that **Change email** restores focus and keeps the address. Test an incorrect code before using the practice code. Give the profile a name, use the four language controls, then continue and check Settings. Sign out from onboarding to return without saving.
- A Chrome layout check at 320 pixels covered all 23 interface languages on both pages. Long translations can scroll vertically. Native-speaker review and live email delivery are separate checks.

### Entry polish and regression checks

- The hero fills the viewport edge to edge. On narrow screens the sky continues behind the title so the family and house stay in frame.
- `components/ui/LanguagePicker.tsx` and `languagePicker.module.css` serve the header, [caption menu](../docs/review/entry/languages.jpg) and account preferences. Use the arrows or type a language name, press Enter to choose and Escape to cancel. Changing the example caption leaves the interface language alone.
- The landing links prefetch `/login` for signed-out visitors. Keep the existing loading screen scoped to `app/room/[roomId]`. A global fallback interrupts sign-in. In Chrome, holding login requests for one second at widths of 390 and 1903 pixels kept the hero visible until the form appeared.
- An earlier entry-only fixture run passed 125 unit tests, the production build and all twelve Chrome tests in `e2e/entry.spec.ts`. All seven sections matched viewport height at 15 phone, tablet and desktop sizes with the default English text and closed questions.

### Integration notes

- `components/ui/Landing.tsx` and `landing.module.css` own the illustrated tour. `components/ui/Wordmark.tsx` uses the doorway and waveform in `public/kissa.svg` across the landing, account screens, studio and room editor. The app serves Fraunces and DM Sans locally from `app/fonts`, with the licenses alongside them. The original `summer.webp` illustration remains in the hero. The other images in `public/story` are captures of Kissa. Use the fixture walkthrough in `/demo` and hide the controls just for the capture. For Memories, walk into the courtyard, look left for the neem, then visit the first charpai, radio and front gate. For the family photo use the centre of the courtyard. The two footer views are the starting village and city streets. The house views use the two-storey demo. To update them, repeat the storeys tests and check the exterior, gallery and room captures before copying them. Each of the seven landing sections fills the current viewport. Taller content can expand a section for accessibility, long translations and open questions. Use the layout test in `e2e/entry.spec.ts` after any typography or spacing changes. Only the separate studio at `/demo` loads the 3D scene. No clip starts until a visitor chooses it.
- Test results for the landing design include 23 interface options at 320, 390, 1024 and 1440 pixels with no horizontal overflow. This checks fit only. Verify the text and font coverage on target devices with speakers of each language. Hindi and English demo captions come from the voice samples. Other captions are translation candidates.
- `components/ui/Entry.tsx` and its CSS module own the account screens. `components/i18n/AppProviders.tsx` supplies the shared session, language and direction. The studio keeps its scoped messages and accepts saved speech, prompt and caption choices. The shell has English defaults and machine translation candidates for all 22 scheduled languages. Fluent review is pending. Local read-aloud depends on device voices.
- `components/invites/InviteDialog.tsx` exports `InviteDialog({roomId, client, onClose})`. `RoomNavigation` mounts it for hosts. Native dialog focus, Escape, outside click and a manual copy fallback are supported. `layoutKey` gives each practice room a separate browser key. UUID routes still require membership. Practice mode is one fictional household per browser and has no cross-device sync.
- `lib/i18n/entryClient.ts` extends the existing client for these screens. It uses the verified Supabase user’s metadata for display name and language preferences. The live adapter calls the existing membership, creation, invitation and redemption endpoints with the client’s access token. No service key or schema change was added. Supabase needs the deployment’s `/login` redirect allowed and anonymous sign-in enabled for guest access. The live room editor is read-only. Do not treat fixture success as confirmation of live delivery or membership.
- Local verification passed on the staged changes against `30bdf42` with fixture mode and one browser worker. `npm run verify` passed 125 unit tests, the production build and 28 Chrome tests. After replacing the landing canvas with product captures and redesigning the FAQ and footer, the 125 unit tests, production build and seven focused Chrome tests in `e2e/entry.spec.ts` passed again, including hero bounds, picture and voice selection, the street switcher, scroll-linked motion and reduced motion. See the [memory gallery](../docs/review/entry/memories.jpg) and [footer](../docs/review/entry/footer.jpg). `node e2e/scene-voice.mjs` passed the simulated microphone scenarios.
- Test evidence is in `e2e/entry.spec.ts`, `lib/i18n/*.test.ts` and the studio, walk and room suites. Additional local checks covered pause and resume without reloading, voice switching, reduced motion, expired practice code, resend, long dashboard scrolling, retry and settings. The 640 × 410 viewport approximates a zoomed desktop. Physical devices, real two-account acceptance, an independent usability session and the timed release checks remain open. No invitations or outreach were sent.
- The merged demo is covered by the [project update](../TASKS.md). The integration draft is still unused. Janvi can collect approval evidence without resubmitting the published links.

## Paste this into your coding agent

```text
I am Anshika. Read AGENTS.md, HANDOFF.md, CONTRIBUTING.md and team/ANSHIKA.md.
Check git status, current branch, recent commits and actual exports first.
Work on my next unfinished task for the requested day. Respect the paths in my guide.
Preserve the merged entry flow and /demo. Verify real sessions, invitations and room reopening with Nandi and Shivam.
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
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c feat/verify-live-entry
npm ci
npm run dev
```

Work at [127.0.0.1:3000](http://127.0.0.1:3000). With no keys, use fixtures. If keys exist, set `KISSA_FIXTURE_MODE=1` locally for offline work. Keep `.env.local` private. Dates below use IST. Check the tree before creating proposed files. Do not repeat completed Day 1 work.

## Pages and files

You edit existing `app/page.tsx`, `app/layout.tsx`, `app/login.tsx`, `app/Badge.tsx`, `app/Badge.css` and `e2e/studio.spec.ts`. The following routes are on main. Use the listed page files with sibling CSS modules, loading and error states.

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

- [x] Open the current `/` first. Read the original browser tests. Ask Shivam when the global CSS scoping change is merging. Build your landing component with its own CSS module so it can be reviewed independently.
- [x] Merge the redesigned entry flow and room editor. Automated checks cover desktop and mobile layouts in fresh browser contexts.
- [x] Repeat on a physical phone and a fresh desktop profile. See the [Dec 28 retest](#entry-retest-and-review-evidence) for language selection, login, overflow and focus.
- [ ] Collect consented volunteer descriptions alongside the synthetic cases. Include Hindi, English, Hinglish and another language with a fluent speaker. Keep private input out of Git. Record your [review](../REVIEW.md).
- [x] Move today’s root rendering to `/demo`, make `/` the landing page and update every navigation in `e2e/studio.spec.ts` from `/` to `/demo`. Preserve all assertions. Do not duplicate the root with `app/(marketing)/page.tsx`. Keep the existing `Studio` props until a coordinated change lands.
- [x] Build login and onboarding using a fixture adapter in your own folder while waiting for Nandi. Distinguish “email sent” from “session verified”. Support pasting a code, resend cooldown and expired-code recovery. Preserve the default export used by the current studio and keep imports that need keys out of the fixture render.
- [x] Sketch dashboard states with fictional data. Use a loading state, no places, two places with similar names, and a retry state. Keep incomplete destinations disabled with a clear reason until their PR merges.

**Pass** when a visitor can reach a working blank studio in one click and all three existing browser tests still pass. Send Shivam the new demo URL and sign-in transitions.

## December 26 · Create, revisit and invite

### Entry follow-up · `feat/verify-live-entry`

**Local verification, December 26** — 157 unit tests, the production build and 42 Chrome scenarios passed with Node 24. The first Playwright run waited for server shutdown on Windows. The expanded suite ran with the production server managed separately. Fresh browser contexts covered 390 px and 1280 px, guest logout, a revoked practice link and membership loss while an invitation was open.

An additional local check exercised the live UI against simulated Auth and room responses in isolated Chrome contexts. It covered the /login callback, new and returning users, saved settings, reload, logout, loss of membership, anonymous sign-in, expired invitations and direct /create navigation. A duplicate Supabase client warning appeared once. Login now waits for session restoration before sending a code. The simulated rerun passed without the warning. This run sent no email and used no shared database or physical phone.

The dashboard and /create use the email-host and anonymous-guest distinction exposed by the current session. Room invitations still depend on the role for each room. Changing accounts clears cached profile choices. A failed refresh hides the list until a successful retry. See the Day 2 dashboard follow-up below for the current refresh behavior.

In practice mode with Web Locks available, create an invitation and choose **Revoke link** before closing the dialog. The same browser profile should reject this link in another tab, including older tabs that only understand used links. Revoking an unused link does not remove an existing member. The new wording in the language catalogues needs fluent review.

**PR #30 follow-up** — A transient refresh failure keeps the generated invitation open. Denied access, sign-out and confirmed membership loss close it. Copy finishes before cancellation is available. Practice redemption consumes the link before granting guest access. Profile saves verify the form owner's session and use that exact bearer for the Auth user update. A newer language selection takes precedence during login. Verify real account switching in development. The existing entry draft covers this work and both Sarvam updates remain unsent.

### Day 2 dashboard follow-up · `feat/anshika-day2-dashboard-sync`

- [Production entry](../docs/day-2-live-check.md) covered email verification, onboarding, preferences, logout and Back. The [December 27 production phone run](SHIVAM.md#live-phone-check) then paired Android Chrome on a Motorola Edge 70 Fusion with laptop Chrome. Two fictional email accounts matched at revision 3 after reconnecting and reloading. Removing the guest cleared the open room, layout and story. The guest dashboard retained the title for over 50 seconds before clearing. Reload preserved the removal.
- [Entry](../components/ui/Entry.tsx) now uses [watchDashboard](../lib/i18n/dashboardRefresh.ts). A visible live dashboard checks membership ten seconds after each completed read. Returning to the tab, restoring a page, reconnecting or focusing triggers an immediate check. Hidden tabs pause polling. A stalled read times out after ten seconds. Old responses cannot restore a removed room or an earlier account's list. Losing host rights closes the invite even when the member can still visit. A temporary failure preserves the generated link for recovery.
- `npm run verify -- -- --workers=3` passed 218 unit tests, the production build and 80 Chrome tests. [Timer tests](../lib/i18n/dashboardRefresh.test.ts) cover visibility, disconnect, stale responses, timeout and cleanup. [Entry tests](../e2e/entry.spec.ts) cover host downgrade, reconnect, lost membership and invitation recovery. In local desktop Chrome with simulated Auth and room responses, removing membership cleared the open invitation and title in about nine seconds without focus events. This branch has not been deployed.
- **Physical Android retest · Dec 27 · `9268d69`** — Motorola Edge 70 Fusion, Chrome 159, local production build with simulated Auth, room and invitation responses. In three foreground runs with zero focus events, the title and open invitation disappeared 8.43–8.92 seconds after simulated membership removal. A simulated reconnect triggered a fresh read. With Chrome in the background, the host became a guest. Chrome reported hidden then visible, and about 0.3 seconds after returning, the invitation and Invite control were gone while the room remained accessible. The saved profile, caption preference and sign-out checks passed. No live accounts or memberships changed.
- To repeat locally, run the entry tests matching `dashboard` or open a fictional practice room on two tabs. Leave the dashboard open in one, create another place in the other, then return to the dashboard. The new place should appear without a reload.

**Remaining integration checks**

- Nandi owns the live revoke operation, invitation identifier and `invite_revoked` mapping in the shared client. Keep the live button hidden until available. Check existing hosts and inactive members before redeeming a link. A room guest signed in by email and an anonymous visitor are different cases.
- Anonymous sign-in is disabled on the shared project. Keep anonymous coverage in practice and simulated Auth until the team enables it. [Adapter tests](../lib/i18n/entryClient.test.ts) cover switching accounts and restoring preferences in a second client. Both email accounts also retained preferences in fresh Chrome profiles during the [production sign-out check](../docs/day-2-live-check.md). After deployment, repeat the production timing check with a fictional guest and an authorized membership change.

**Outreach for this branch** · Unsent X draft — “What happens when someone loses access while Kissa is still open? We tested it on an Android phone with a fictional room. The title and invite disappeared without a tap. Returning as a guest kept the room visible and removed the host controls.” Evidence is in the tests and device notes above. Sarvam social claim awaits an authorized public post. Project update held to avoid duplicating today’s receipt. No points claimed.

**Volunteer check**

Ask permission to keep an anonymous description for language testing. Use a fictional place, skip names and addresses, and accept a refusal without saving anything. Suggested prompts for Hindi, English, Hinglish and Marathi follow. Let each person speak naturally without showing sample answers.

| Language | Prompt |
| --- | --- |
| Hindi | एक काल्पनिक आँगन का वर्णन कीजिए। दरवाज़े से अंदर आते ही क्या दिखता है और दूसरी चारपाई कहाँ है? |
| English | Imagine walking into a courtyard. What do you see first, and where is the second charpai? |
| Hinglish | Ek imaginary aangan mein enter karte hi kya dikhta hai? Doosri charpai kahan hai? |
| Marathi | एखाद्या काल्पनिक अंगणात शिरल्यावर सर्वप्रथम काय दिसते? दुसरी खाट कुठे आहे? |

Keep responses outside Git. Record only the language, device type, whether the right object was selected and any correction needed in the test summary.

**Unsent draft** “We tested what happens when an invitation changes hands in Kissa’s practice courtyard. A host can cancel an unused link, and a guest who signs out can no longer reopen the room. Next up is the live two-device check.” Project update and social update both pending. No submission made.

### Checklist

- [x] Wire `getProfile` and `updatePreferences` after sign-in. Use Nandi’s verified session and supported callback paths. Reject external return URLs. Clear private page state on logout and when membership is denied.
- [x] Connect `getMyRooms`, `createRoom`, `createInvite` and `joinRoom` through [the shared client](../CONTRIBUTING.md#proposed-client-calls). Show live failures instead of seeded rooms. Keep fixture data clearly labelled. A guest should not have to sign up as a new host.
- [x] Join must wait for a human click. Avoid automatic redemption during render, link previews, prefetch or refresh. On success use route replacement so the token leaves the visible address. Never put private links in analytics, screenshots or story content.
- [x] Give Shivam the invite dialog import and props. Test keyboard focus, Escape, click outside, returning focus to the opener and a failed copy action. Do not regenerate links every time the overlay opens.

The four items above are implemented. Practice invitations work within the same browser profile. The [entry adapter](../lib/i18n/entryClient.ts) calls the live routes separately from the base client.

- [x] [Production entry checks](../docs/day-2-live-check.md) used real email codes, new host and guest onboarding, session restoration, returning dashboards, persisted preferences and sign-out.
- [x] Repeat on physical Android. The [Motorola and laptop run](SHIVAM.md#live-phone-check) covered explicit joining, replay refusal, matching revisions and membership withdrawal. Independent production sessions also checked token removal and denied access. Expiry and unused-link cancellation have separate service and practice coverage.
- [x] Test the mobile storyteller and desktop helper in isolated touch and desktop Chrome sessions. Both retained preferences. Signing out in a second tab hid the guest’s private room and memories. See the dashboard follow-up for the delay observed after live membership withdrawal.

**Pass** when the second device reopens only its authorized room and sees the same confirmed revision as the host.

## December 27 · Make language choices independent

**Root messages and entry verification** · The shared provider now exposes the `studio` namespace and updates the document language separately from speech, prompt and caption settings. [Catalogue tests](../lib/i18n/shell.test.ts) check all 23 options and English fallback. Shivam can switch both studio consumers to `useTranslations("studio")` and remove the local provider together. The separate memories catalogue is still unavailable.

A fresh 1280 px Chrome profile exercised all 23 menu choices, focus return, direction and page width. **Start a place** opened login, then focus moved from the email field to the practice code. Layout checks cannot confirm fluency. For each volunteer who consents, record only language, device class, whether the correct bed was selected, confusing labels and the retest result. Use the fictional prompts above. Review transcript correction, missing captions and withdrawal wording before recording a decision in [REVIEW.md](../REVIEW.md).

**Unsent X draft** · “Kissa’s interface can stay in one language while a family member speaks another. We checked all 23 interface options for keyboard focus and text direction.” The existing five social claims and project update have credit. Hold both Sarvam submissions.

- [x] Introduce `AppProviders` from `components/i18n/AppProviders.tsx` in the layout. Move your own visible copy to stable `shell` keys. Register `studio` and `memories` only after their files land. Keep English defaults. Coordinate removal of the nested studio provider with Shivam.
- [x] Maintain a language registry for English and the 22 scheduled languages in [the plan](../PLAN.md). Track interface, speaking, caption and spoken prompt preferences separately. Include auto-detect for speech where supported. Show unavailable features honestly. Changing the interface must not change object IDs or overwrite original captions.
- [x] Add English defaults and 22 candidate catalogues. [Shell tests](../lib/i18n/shell.test.ts) cover language keys and interpolation fields.
- [ ] Have fluent speakers check wording, fonts, long names and RTL navigation on real devices.
- [x] Add browser cases for landing, authentication errors, dashboard creation and invalid join. Keep mock-only tests separate from any real account flow.

**Pass** when changing caption language leaves the interface intact and a missing translation falls back predictably.

## December 28 · Test the whole route

[Day 4 checks](../TESTING.md#day-4-release-evidence) now target the dashboard card by title before pressing Invite. The outgoing room has its own Invite button during navigation. All three focused keyboard runs passed. Janvi’s [voice session](../tests/usability/2026-12-28-family-session.md) does not establish first-time onboarding. See the [current social credit total](../TASKS.md#day-4-x-posts) before using any draft.

- [x] Check landing through guest join at 390 and 1280 pixels, 200% reflow, touch targets, labels, keyboard navigation, contrast, reduced motion and long dashboard scrolling. See the device and fixture evidence below.
- [ ] Run the onboarding journey with someone unfamiliar with Kissa. Note where they hesitate without collecting private details. Give Janvi a short list of usability issues and retest the critical ones.
- [x] Supply fictional screenshots for the demo and check visible entry links. No new pages are planned on this branch.
- [ ] Confirm the team freeze with Shivam at 20:00 IST.

### Dec 28 verification · `feat/anshika-day4-entry-checks`

- **Regression results.** `npm run verify -- -- --workers=3` passed 229 unit tests, the production build and 99 Chrome tests. The first focused run caught a lost link on a temporary dashboard read failure. After the fix, the same link survived reconnect and the dialog closed on membership loss.
- **Browser walkthrough.** Chrome used the local production build with fixture data. At 390 × 820, 1280 × 820 and 640 × 410, the journey covered landing, sign-in, verification, onboarding, empty dashboard, settings, create, populated dashboard, invitation before and after generation, and guest join. The guest reached revision 0. Visible entry links resolved, including the seven local route destinations and in-page section anchors. No external mail or live invitation was sent.
- **Accessibility.** The 33 page states had no horizontal overflow or measured control targets below 44 × 44 CSS pixels, counting the clickable checkbox labels. The local axe-core 4.14.1 scan reported no violations in its selected WCAG A and AA rules. Automated coverage cannot establish full accessibility. The field edge now contrasts about 4:1 against the paper background. [Entry tests](../e2e/entry.spec.ts) also cover 640 × 360 reflow for 200% desktop zoom, 2× magnification on the picker, reduced motion, keyboard focus, RTL and duplicate names.
- **Physical phone.** Motorola Edge 70 Fusion, Chrome over temporary USB forwarding, local fixtures. At 452 CSS pixels wide, the visible height fell from 854 to 436 during email entry and 500 during name entry. The sign-in and onboarding actions worked with touch. The last of 60 same-name places opened the correct invitation dialog, with no horizontal overflow. Temporary practice storage and USB forwarding were cleared.
- **Files.** The dashboard in `components/ui/Entry.tsx` and `components/invites/InviteDialog.tsx` identify the host’s selected place, including the existing short suffix for duplicate names. Guest join still withholds the title. The entry and language picker CSS modules adjust field borders. No backend, schema, translation or canvas changes.

### Demo captures

Use these fictional screens in sequence. Stop before generating an invitation on camera.

1. [Landing on desktop](../docs/review/entry/day4/landing-1280.jpg) or [landing on mobile](../docs/review/entry/day4/landing-390.jpg)
2. [Choose languages](../docs/review/entry/day4/onboarding-390.jpg) and [name the courtyard](../docs/review/entry/day4/create-390.jpg)
3. [Find it on the dashboard](../docs/review/entry/day4/dashboard-1280.jpg)
4. [Confirm the host’s choice](../docs/review/entry/day4/invite-390.jpg) and [show the guest’s private join screen](../docs/review/entry/day4/join-390.jpg)

### Entry retest and review evidence

After [#62](https://github.com/Shivamsinghmer/kissa/pull/62), the [room fix branch](https://github.com/Shivamsinghmer/kissa/pull/64) left entry code unchanged. The local fixture build ran in fresh desktop Chrome at 980 × 1690 and in a temporary Motorola Chrome tab at 452 × 854. The caption picker set the current story to Hindi while the page stayed in English. **Start a place** opened login. The email field accepted focus and was in the viewport. Neither page had horizontal overflow. The first probe expected a particular story even though the gallery rotates. The repeat checked the selected caption language independently of the current slide.

The full run passed 229 unit tests, the production build and 100 Chrome tests. Use these cases for the [pending decision](../REVIEW.md#decision-for-anshika--pending) on the wording people see.

| Case | Evidence to inspect | Question for review |
| --- | --- | --- |
| Correct a transcript | [Edit a sample before saving](../e2e/memory-tools.spec.ts) | Can the speaker tell which words will be saved? |
| Caption unavailable | [Keep the original on failure](../e2e/memories-room.spec.ts) | Is it clear that this is the original text? |
| Voice sharing | [Separate transcription, upload consent and withdrawal](../e2e/private-audio.spec.ts) | Does the warning explain what happens to text and previously issued playback links? |

Record the reviewer’s own decision and tested commit in REVIEW.md once supplied. Keep the [existing draft](#janvis-usability-handoff) on hold. No new social claim or project submission for this retest.

### Janvi’s usability handoff

These are engineering observations. A first-time participant has not tested the flow yet.

For each observed obstacle, record the step, what the person tried, whether they asked for help, whether it blocked completion and the retest outcome. Use a fresh practice profile for the repeat. A teammate’s report of a partial 3D render is tracked in [#64](https://github.com/Shivamsinghmer/kissa/pull/64) separately.

| Risk | Retest |
| --- | --- |
| Two places with the same name made it hard to confirm which one would be shared. | Compare the short identifier beside the date with the one in the host dialog. Check the guest sees neither name nor identifier before joining. |
| Generating or revoking an invite replaced the focused button. | Use the keyboard. Focus should follow the generated link, return to Create invitation on revocation and return to Invite after Escape. |
| A temporary dashboard refresh failure could lose an open link during the first implementation. | Recover the same link after reconnecting. Losing host rights must still close the dialog. |

Ask a consenting newcomer to use a fresh practice profile. Give them a goal without coaching them through the controls — “Make a place for Dadi, choose different speaking and caption languages, then invite a cousin.” Use fictional details. Let them try guest entry in a second tab in that same profile. Note the screen, hesitation, whether help was needed and the outcome. Hand only anonymous observations to Janvi, then repeat any blocked steps after a fix. Keep names, emails, codes, URLs and recordings out of the notes.

**Outreach, held.** Dec 28 already has [five receipts](../TASKS.md#day-4-x-posts). After merge and live verification, consider this draft for Dec 29 — “Two places called Dadi’s courtyard? Kissa now shows which one you’re inviting family into. The guest sees the name only after joining. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon” No extra submission today. Verify new project evidence and claim any authorized new post URL once.

## December 29 · Final pass

- [x] Verified the saved return on production, expired invitation in local Motorola practice, and language selection and first-story states in the deployed browser checks.
- [ ] Join the rehearsal on the host laptop. Observe an uncoached newcomer, get fluent feedback where possible and record the remaining gaps. Review corrections, original-caption fallback and the one-minute playback warning.
- [ ] Share the prepared landing, dashboard and invitation captures privately with Janvi for 13:00. Exclude emails, codes and tokens. Report the narrow-screen truncation and remaining translation limitations to Shivam.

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

### Merged review follow-up · December 26

[Entry](../components/ui/Entry.tsx) releases only a new temporary guest session on failed redemption. The studio and editor now use the interface preference separately from the speaking language. [Browser checks](../e2e/family-integrity.spec.ts) cover returning to sign-in and mixed preferences. Repeat failed redemption and account switching with real test sessions after the database rollout. Check fallback text on a phone. Some room controls still use English outside Hindi.

## Dec 29 · Family controls

Entry, FamilyPath and invitation controls now expose the step guide and private sharing in more languages. Key controls have drafts across 21 additional locales. Broader generated batches repeated English or mixed languages and were excluded. Some instructions remain English. Check warnings, small screens, RTL and novice discovery with consenting readers. [Release evidence](../TESTING.md#release-verification).
