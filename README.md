# Kissa

Kissa rebuilds a family's home out of the way people describe it. Speak or type a memory in an Indian language and it becomes a 3D room where each object carries the voice of the person who remembered it: Sarvam 105B turns a description into objects, Saaras transcribes what was said, Bulbul reads a memory aloud and Mayura carries the same memory between languages.

**For judges** · [Watch the two-minute demo](https://drive.google.com/file/d/1ycfToUbQblX77hYqQTMBEfIC4SkwxbJg/view) (1:57, a screen recording of the live app: describe a home in Hindi, preview it, keep it, walk the village, build the house) or [watch two family members rebuild a courtyard](https://kissa-sage.vercel.app/walkthrough.html) (2:10, seven chapters, fictional accounts and Bulbul narration).

**Explore without an account** · Choose **Try a courtyard** on the [homepage](https://kissa-sage.vercel.app/) or [open the studio directly](https://kissa-sage.vercel.app/demo). Type in the blank scene to build your own layout. For a guided example, choose **Sample courtyard → Play the room**. Choose **Exit sample** to return to the text box. You can also [open the practice courtyard](https://kissa-sage.vercel.app/room/demo-home).

**Shared homes** · [Sign in](https://kissa-sage.vercel.app/login) and choose **Use a password** for the shared account supplied privately to judges. Use fictional stories only. You can also use an email code with your own account. Keep invitation links and codes private.

**Try a return visit** · In a private place, describe a courtyard with a neem tree and two charpais. Keep the preview. Open **Hear or share a memory → Charpai 2 → Questions → Ask a question**. Save a fictional question. Reopen through **My places**. With up to 12 saved memory targets, the choices open automatically on return. In larger homes, expand **Hear or share a memory**. Answer on Charpai 2 and reload. Charpai 1 should still have no questions.

In a family home, open **Floor plan** to move individual pieces or drag a room name to swap rooms. Check the result in 3D before keeping it. [See the controls and limits](GUIDED-HOMES.md#rearrange-a-floor).

**Removing a room** keeps the rest of your home and can be undone. Stories and questions protect their room. **Deleting a place** is permanent for the whole family. Only the owner can do it and recordings require a separate confirmation. [Read the steps first](GUIDED-HOMES.md#first-visit-and-place-controls).

## Build your family home

[Sign in](https://kissa-sage.vercel.app/login), choose a language and create a place. Choose **Village** or **City** and answer Mithu one question at a time. Select **Preview now** after giving a room detail, or **Skip interview** for the single description below.

For a voice conversation, choose **Talk to Mithu** at the first question before choosing Village or City. The 3D draft changes as you answer follow-up questions. Select **Stop and review** and use **Edit summary** to correct a floor before sharing. See [voice setup and limits](GUIDED-HOMES.md#mithu-and-the-home-interview).

> Six bedrooms and a kitchen. Outside we had a mango tree, a well and a hand pump. Upstairs there were four bathrooms and a study.

Select **Show me a preview**. Check the floors of your home. When a floor has more rooms than fit in the view, use **Find a room** to reach them by name. Use **Keep it as before** to revise the description or **Keep changes** to save locally. In a shared room, show your family the proposal and approve it. Use **Add a room** to extend the saved home. The standalone practice demo has its own fixed sites.

In the saved editor, use **Ask Mithu** to describe a change in your own words. Try “Upstairs, could we have a puja room and a storeroom?” Both rooms should appear together for review. You can add a floor or ask to remove a room. Always check the floor and the room before confirming.

To add a keepsake with its story, try “Put a kite in the third floor storeroom because we flew it every afternoon.” Check the proposed room, object and story before approving. [How it works](GUIDED-HOMES.md#mithu-and-the-home-interview)

[All changes and remaining limits](GUIDED-HOMES.md) · [Walkthrough](FLOW.md#guided-private-homes) · [Blender catalogue](components/scene/models/README.md) · [Verification](TESTING.md#guided-family-homes)

[Open your places](https://kissa-sage.vercel.app/dashboard) · [Device tests and release evidence](TESTING.md#day-4-release-evidence) · [BRX Devs score history](TASKS.md#day-4-x-posts)

## Try the connected family home locally

The same practice courtyard is on the live link at [the practice room](https://kissa-sage.vercel.app/room/demo-home), with no account. For local testing, set `KISSA_FIXTURE_MODE=1` before starting the app and open [the practice room](http://127.0.0.1:3000/room/demo-home). Choose **Describe your home → Try a Hindi example → Preview description**. Use **Walk preview → Build house** to change a room or add a floor, then return and **Keep changes**. Select the radio, open Memories and save a story. Reload, choose **Search this home** and search for a word from the story.

To start with an existing studio plan, choose **Continue with family · layout only** in the studio, create or open a place and choose **Preview studio plan**. Only standard pieces and the room configuration transfer. Stories, speech, marker labels and exact courtyard positions stay behind. The practice flow uses the current browser.

Shared homes require the [family homes migration](supabase/migrations/202612280100_family_homes.sql). A host can invite family members, share a proposal and review it together. Use fictional data for testing. See [the full flow](FLOW.md#connected-family-home) and [verification and release checks](TESTING.md#family-home-verification).

[Sign in to Kissa](https://kissa-sage.vercel.app/login) · [Six walkthroughs with screenshots, live results and code](docs/review/day3/README.md)

**BRX Devs** is building Kissa for Sarvam’s Call Family More track. Walk through a village or city, enter a furnished home and start a family story in one of India’s 22 scheduled languages or English. Start a private place or join by invitation.

[Try Kissa](https://kissa-sage.vercel.app) · [Watch the Day 1 walkthrough](https://x.com/ShivamSinghMer/status/2136420282776871073) · [See the Blender models](components/scene/models/README.md) · [Merged studio](https://github.com/Shivamsinghmer/kissa/pull/11) · [Day 2 tasks](TASKS.md#day-2--dec-26)

Start with the [illustrated tour](docs/review/entry/full.jpg) at `/`. Switch between the house, floor plan and bedroom. Choose one of the four Kissa screenshots in **Memories** to hear its Hindi sample. Switch between the village and city at the bottom of the page. Your 3D scene opens in your place. **Languages** changes the captions independently. Choose **Start a place** to try sign-in and invitations.

On the live link, [open `/demo`](https://kissa-sage.vercel.app/demo) directly; it needs no account. In local fixture mode it runs the same way. Start with a blank scene or continue a layout saved in this browser. Describe the place, open **Examples** for prompts or choose **Add objects**. Only confirmed layouts enter the history. **Add a memory** saves text for this tab until reload. With objects in the scene, open **Voices** to add or read a memory.

From a blank scene, choose **Sample courtyard → Play the room** to hear four [generated family voices](public/demo/README.md). **Exit sample** returns to your own workspace. **Use this courtyard** previews the layout alone. The fictional stories and any edits inside the sample stay out of your workspace.

Choose **Explore village → Walk to → Kitchen (left) · Pressure cooker**. Start cooking, answer the memory prompt and visit the family album in the sitting room. Choose **Build house** to preview another layout. Replies last for the current walk.

## Start here

In fixture mode open [the studio](http://127.0.0.1:3000/demo). For the separate practice account flow, choose **Start a place**. Use fictional details only. Practice rooms and one-use practice invitations work within one browser profile. See [the entry handoff](team/ANSHIKA.md#entry-flow-handoff--featanshika-studio-ui) for sign-in, settings and invite checks.

## Sixty seconds

1. Open [the studio](https://kissa-sage.vercel.app/demo) in a new private window to start with a blank scene. If a sample is open, choose **Exit sample**.
2. In **Describe a place**, type `Neem ke ped ke neeche do charpai thi` and tap the **↑** button to preview it.
3. Check the proposed layout and the engine label. You may see **Sarvam 105B**, **Sarvam Prism** or **Local parser**.
4. Choose **Keep changes**, then **Undo** to return to the blank scene.
5. Choose **Sample courtyard → Play the room** to hear the fictional stories. Choose **Exit sample** before typing another description.

The full script for a recorded demo is in [docs/demo-script.md](docs/demo-script.md).

## What is real in this build

A judge should be able to tell the product from the stand-ins, so here is the line.

**Real, on the live link, with a Sarvam key.** Scene commands go to Sarvam 105B, a possible denial is checked by Sarvam Prism first, transcripts come from Saaras, spoken memories from Bulbul, and captions from Mayura / Sarvam Translate. Each of those is a live call to `api.sarvam.ai`, and the preview sheet names the engine that answered, read from the server rather than written into the page.

**Labelled stand-ins.** The four family voices in the sample courtyard are generated, not recordings of anyone's relatives, and the voice card says which engine spoke. Without `SARVAM_API_KEY` the studio falls back to a local parser and the browser voice, and both the sheet and the card say so instead of showing a Sarvam name.

**Device evidence.** The [two-phone voice-note session](tests/usability/2026-12-28-family-session.md) covered sharing and withdrawal. Scene transcription is a separate workflow. The automated checks use synthetic input. The [four-person rehearsal](DAY-5.md) remains open.

**Language coverage.** The [registry](lib/languages.ts) lists 22 scheduled Indian languages plus English. The [studio](components/studio/StoryLanguage.tsx) resolves built-in examples locally. Hindi, English and ASCII-only input skip translation. Other descriptions can use Sarvam Translate before scene interpretation. [Sample checks](lib/languages.test.ts) cover all 23 choices. Accuracy varies with the description. Review the proposed changes before saving.

**Audio.** Kissa configures Sarvam narration for 11 languages (Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu). The other 12 choices depend on device voices. Text remains available if playback fails. The speech input path maps all 23 language codes. Recorded examples cover Hindi and English. The remaining languages still need microphone checks with fluent speakers.

**Known limits.** Before the first story, **Voices** keeps the courtyard visible and prompts you to add a memory. The 21 additional room catalogues beyond English and Hindi include machine translations awaiting fluent review. Some secondary controls still use English.

**Credits.** The [Blender sources and model notes](components/scene/models/README.md) document the team's assets. [DM Sans](app/fonts/dm-sans-LICENSE.txt) and [Fraunces](app/fonts/fraunces-LICENSE.txt) use the SIL Open Font License. The server reads clip durations with [Mediabunny](https://github.com/Vanilagy/mediabunny) under MPL 2.0.

## Build a two-storey house

In the studio, type **Two-storey house, kitchen on the left, upstairs bedroom at the back**. Or open **Explore village** or **Explore city**, then **Build house → Storeys → Two storeys**. Switch between **Ground floor** and **Upstairs** to choose the three wings on each level. **Wall** closes a wing. Discard to leave the house alone, or keep the house to store a local revision. Earlier one-storey saves still open.

Use **Go upstairs** or tap the outside stairs. The camera walks to the steps and climbs to the gallery. **Walk to** and **Map** follow the current floor. Try the upstairs quilt, nightstand and wardrobe. **Go downstairs** returns to the lane. The house supports two levels. Its layout and undo history stay in this browser. Replies last for the current walk.

## When the speaker says something was missing

In the connected studio, try **There was no radio in the room.** When the description contains a possible negation, [Sarvam Prism](https://docs.sarvam.ai/api/token-factory/decisions-api) checks whether the speaker is denying an object was present. A likely denial leaves the scene untouched and asks the speaker to describe what was there. Otherwise, [Token Factory](https://docs.sarvam.ai/api/token-factory) runs Sarvam 105B to extract a proposed set of objects. You still decide whether to keep the preview. The key-free version uses the local parser. See [the route](app/api/memory/route.ts) and [live checks](integration/live.test.ts).

## Tell a story in your language

**Try a memory across languages.** Start in Tamil, choose Urdu for captions and tap the first sample about a courtyard. Translate it. The Tamil text stays in the editor while the caption appears in Urdu. Try the third sample to preview an upstairs bedroom. These examples work without an API key.

[Live caption checks](TESTING.md#ten-language-caption-check) cover Hindi, Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil, Telugu and Urdu. The [offline tests](lib/languages.test.ts) cover all 22 scheduled Indian languages and English for sample captions, radio placement and the upstairs bedroom.

The header selector sets the story and prompt language. Pick a separate captions language under the composer. Enter a sentence and press the translation icon to read a caption without changing the words. With a key you can also record or upload a short clip, correct the transcript and preview the description. For example, choose Tamil, select Urdu captions and try **எங்கள் வீட்டில் ஒரு முற்றம் இருந்தது.** Review the result before keeping it.

Speech and text use the 22 scheduled languages plus English listed in [the language registry](lib/languages.ts). Additional dialects are outside this set. The local demo has translated sample prompts for the additional languages, including an upstairs bedroom. Free-form translation and speech require Sarvam. Browser read-aloud depends on available device voices. New machine translations need fluent review and some secondary controls still use English.

For authenticated memory storage, the [language migration](supabase/migrations/202612260100_story_languages.sql) must follow the existing memories migration. The local walk and studio work without a database migration.

## Sarvam integrations

**Try Story tools on this branch** in `/demo` → **Add a memory** → **Story tools**. Choose an object in the courtyard first. Review the result before **Use as draft** and **Save memory**. The studio keeps additions in the current tab. Samples work offline. Connected tools require a signed-in session. See [setup and test evidence](docs/story-tools.md).

The [studio](app/studio.tsx) calls a [server route](app/api/memory/route.ts). See the [live integration tests](integration/live.test.ts) and [Day 1 results](TESTING.md#day-1-live-checks--dec-25).

| Product | What to try with a configured key | Where it lives |
|---|---|---|
| Bulbul v3 | Play the generated demo clips, or read an added memory aloud in any of the eleven languages the model speaks: Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu and English, with the [voice route](app/api/voice/route.ts). The other eleven languages the app captions fall back to the browser voice, and the card labels which one spoke. | [app/api/voice/route.ts](app/api/voice/route.ts) |
| Saaras v4 | Upload a short fictional speech clip and check the editable transcript. | [app/api/memory/route.ts](app/api/memory/route.ts) |
| Sarvam 105B | Preview “Neem ke ped ke neeche do charpai thi.” Check for a neem tree and two charpais before accepting. | [app/api/memory/route.ts](app/api/memory/route.ts) |
| Mayura / Sarvam Translate | Enter “आँगन में एक रेडियो था।” and use the translation button for the English caption. | [lib/server/captions.ts](lib/server/captions.ts) |
| Sarvam Prism | Describe a missing radio. Check that a denial prompts clarification. | [app/api/memory/route.ts](app/api/memory/route.ts) |
| Token Factory | **Find a story** ranks selected memories by meaning with EmbeddingGemma and opens the matching object. | [lib/sarvamTools.server.ts](lib/sarvamTools.server.ts) |
| Dictate | Upload a short voice note and compare the cleaned text with the original transcript. | [app/api/story-tools/route.ts](app/api/story-tools/route.ts) |
| Document AI | **Read a note** turns a photo of a letter or recipe into an editable draft. | [app/api/story-tools/route.ts](app/api/story-tools/route.ts) |
| Voice Agents | **Interview** asks about a remembered object and captures the storyteller’s answers. | [app/api/story-tools/route.ts](app/api/story-tools/route.ts) |
| Content Studio | **Dub a clip** plays and downloads translated audio using a preset voice. | [app/api/story-tools/route.ts](app/api/story-tools/route.ts) |
| Indus Cowork | **Follow up** lets you copy a brief into Cowork and import a question linked to the relevant object. The separate one-click suggestion uses Managed Agents. | [lib/memoryTools.ts](lib/memoryTools.ts) |

Each row above except the Cowork hand-off calls `https://api.sarvam.ai` with `SARVAM_API_KEY` from `.env.local`; that one only builds a brief for you to paste. Without a key the studio uses the local parser and the Story tools answer from samples, and a browser voice stands in for Bulbul with the card saying which one spoke. The key-free path is there so the demo runs anywhere; it is not Sarvam answering.

[Announcement on X](https://x.com/ShivamSinghMer/status/2136349460162871370) · [Concept poster](social/kissa-announcement.png) · [Proposed next integrations](ARCHITECTURE.md#proposed-sarvam-extensions)

**New to Kissa?** [Read the four-minute family story](KISSA-STORY.md) to see how the whole experience fits together.

## Join the build

**Open your five-day guide and copy its first block into your coding agent.**

[Shivam](team/SHIVAM.md) · [Nandi](team/NANDI.md) · [Anshika](team/ANSHIKA.md) · [Janvi](team/JANVI.md)

Read the [current handoff](HANDOFF.md), then [check the shared page map, file boundaries and merge order](CONTRIBUTING.md). Review the [architecture](ARCHITECTURE.md) and [full flow](FLOW.md) together. Record decisions in [REVIEW.md](REVIEW.md).

## Run the demo without keys

Install Node 24 with npm and Git. Use a WebGL-capable browser.

```sh
git clone https://github.com/Shivamsinghmer/kissa.git
cd kissa
git switch feat/courtyard-models
npm ci
npm run dev
```

Open [the local studio](http://127.0.0.1:3000/demo) with `KISSA_FIXTURE_MODE=1`. On Windows, use npm.cmd if PowerShell blocks npm.ps1. For a clean demo on a configured machine, add KISSA_FIXTURE_MODE=1 to .env.local and restart. Remove that setting to resume live development.

Choose “Ek bada aangan tha”, press the arrow and keep the preview. Add three walls and a neem with two charpais. Drag to orbit, scroll to zoom, undo to revert. The local parser recognizes selected English, Hindi and Hinglish keywords. Without Supabase auth configured, approved asset IDs and undo history persist in this browser. Other people using this browser profile can see the layout. Undo all changes to clear it. Pending previews, text and audio are never written to this cache.

## Plan a room

Open [Room plan](http://127.0.0.1:3000/room/demo-home) from the studio. Choose **Try a furnished courtyard → Keep changes**. Select **Back wall → Kitchen entrance** and review the opening in 3D. Choose **Floor plan** to drag a bed or use the arrows to move it by 25 cm. Select **Courtyard** to resize the floor. Each wall supports one centred opening. Select the active opening again to close it.

This practice layout is shared by tabs on the same browser profile and origin. It has its own undo history, separate from the studio and the village walk. Use fictional layouts. Private room links require a signed-in member. For a shared room, sign in, create a place and invite a second account. Share a preview and compare it on the second device. Members can discard, approve or undo. Older layouts without geometry remain read-only.

For a practice place, keep the courtyard, select **Charpai 2** and choose **Open memories**. Add a fictional story or ask a question. Each reply has its own language. Reopen the same bed after a reload. Practice stories stay in this browser and require Web Locks for editing. Only the sample room starts with example stories.

### Private voice notes

In a shared room, select a saved object such as a courtyard radio, neem tree or charpai, then **Open memories → Stories → Add a story**. Write a few words and choose the language. **Record a voice note** asks for microphone access. Stop within one minute, preview the take, then check consent and choose **Save with voice**. Remove the take to record again or save just the words. Recording requires HTTPS or localhost and a browser with MediaRecorder. Practice rooms keep the written flow.

Only room members can request playback. **Voice privacy → Withdraw my consent** blocks new links to all your existing recordings in that room, including after you grant consent again. The text stays. An already issued link can work for up to a minute. The author can also delete an individual story with its voice note. These controls prevent new playback through Kissa. Storage cleanup is separate.

The shared database has all 12 migrations as of Dec 28. Production supports consent, private uploads and signed playback. See the [two-phone session](tests/usability/2026-12-28-family-session.md), [deployment checks](TESTING.md#production-verification) and [database setup](supabase/README.md).

In the [main studio](http://127.0.0.1:3000), add **Neem + two charpais** and keep the preview. Type “Move the charpai right”, press Preview, and choose **Charpai 2**. With Sarvam enabled, **Record scene command** sends a short clip when you stop or after 24 seconds. Cancel before stopping to avoid sending. Correct the transcript before previewing. A failed clip can be retried without recording again.

## Verify your changes

Run `npm run verify` with Google Chrome installed and port 3189 free. It runs Vitest, builds the production app and starts a temporary local server for Playwright. Browser tests use fixtures even when .env.local exists. [GitHub Actions](https://github.com/Shivamsinghmer/kissa/actions) runs the same command on pull requests and pushes to main.

## Optional live development

Copy .env.example to .env.local. Restart after changes. Use fictional inputs.

- Set SARVAM_API_KEY server-side for [105B](https://docs.sarvam.ai/api/token-factory/chat-completions), [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras) and [Translate](https://docs.sarvam.ai/api/api-guides-tutorials/models/sarvam-translate). Read the localized notice before selecting a studio clip. Selection starts upload immediately. The server accepts one audio track up to 3,900,000 bytes and strictly under 30 seconds. [Studio transcription](ARCHITECTURE.md#studio-audio) is separate from consenting to save a family voice note. Live mode consumes credits. Keep it local until access and quota controls land.
- For host login set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from a development project. Enable email OTP and include {{ .Token }} in the signup and login email templates. For a new project apply the SQL files in `supabase/migrations` in order. The shared project has already been migrated. Allow the exact `/login` URL on your app origin for magic links. Keep service role keys out of the browser.
- For email delivery outside the project team, follow the [Resend SMTP setup](docs/resend.md). The local owner command configures Supabase Auth once. Fixture mode needs no mail credentials.
- Enable `NEXT_PUBLIC_KISSA_SHARED_LAYOUTS=1` and `NEXT_PUBLIC_KISSA_REALTIME=1` at build and runtime on a migrated project. Set `KISSA_FIXTURE_MODE=0` there. The public courtyard and room plan remain practice areas.

See [live testing](TESTING.md) for the opt-in provider checks. Use only synthetic inputs.

## Team index

[Handoff](HANDOFF.md) · [Tasks](TASKS.md) · [Scoring and X](HACKATHON.md) · [Original plan](PLAN.md) · [Architecture](ARCHITECTURE.md) · [Full flow](FLOW.md) · [Approvals](REVIEW.md) · [Testing](TESTING.md) · [Agent instructions](AGENTS.md)
