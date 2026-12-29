# End-to-end flow

## First story in the studio

In an edited courtyard, **Voices** keeps the 3D scene visible while there are no stories. Select an object and add the first memory. To describe a scene by audio, read the notice before picking a file. Selection starts upload immediately. Correct the transcript and explicitly request a preview. [Studio transcription](ARCHITECTURE.md#studio-audio) and private voice-note sharing have separate controls.

## Rearranging a saved home

Select a section and floor → **Floor plan** → drag a piece or room name, or choose it from the list and use the buttons → inspect in **3D** → discard or confirm the proposal. [Full instructions](GUIDED-HOMES.md#rearrange-a-floor) cover touch, zoom and undo.

## Guided private homes

1. Choose an interface language on entry. Confirm a name by typing or reviewing optional dictation. If joining by invitation, stay in the original tab for email code entry and explicitly join.
2. Open an existing home, follow an activity shortcut or create a place. **Listen** reads a typed place name when the matching local voice is available. Check the spelling before continuing.
3. Choose the setting. [Mithu](GUIDED-HOMES.md#mithu-and-the-home-interview) asks about the household, the floors, each floor's rooms and the outside. Use **Skip question**, **Preview now** or **Skip interview** for a single description. Type for local matching or consent to processing, record and review the transcript. Correct unsupported details or open the manual editor.
   With voice configured, choose **Talk to Mithu** at the start to speak continuously after consent. Watch the sketch change after each answer. **Stop and review** → **Edit summary** → **Update preview** corrects a floor or outdoor detail. Choose **Review this home** to proceed.
4. Choose a floor and inspect the preview. Use **Find a room** for additional rooms on that floor. Switch between plan and 3D or walk through a room. Discard a draft to correct the text. A shared proposal must be decided before the next edit.
5. After approval use **Ask Mithu** to suggest a room or an object and a related story in one request. Check the location, edit the story if needed and approve or deny. The manual path remains available through **Add a room** and **Hear or share a memory**. Undo affects the saved layout.
   - On return through **My places**, the list opens automatically for 1–12 memory targets. Expand it manually for a larger home. Choose Charpai 2, answer and reload. Check Charpai 1 remains clear.
6. The dashboard shows recent activity on active targets. An expired membership or a missing target cannot be used to bypass the room checks. Read-only views offer a reload instead of editing controls.

## Connected family home

1. In the studio, explore the village or city and keep a house plan. Continue with family, sign in and open or create a place. In the room, preview the studio plan or start with a description. Studio transfer is optional and limited to the current tab.
2. Try “गाँव में बाईं ओर रसोई, दाईं ओर शयनकक्ष, आँगन में नीम और रेडियो था।” Basic Hindi and English descriptions work locally. With permission in a live room, speak a command, correct its transcript, then preview. If Kissa asks for clarification, name what to add.
3. Walk the preview. Use **Build house** to change a wing, palette, setting or upstairs plan. Return to the editor. In a shared place, the host can create an invitation and share it privately. Choose **Share preview**. Family members can compare against the saved room, discard or approve. Practice offers **Keep changes** or cross-tab review.
4. Walk to the wardrobe. Open Memories or answer the prompt and review the reply as a story. A walk reply disappears when leaving unless explicitly saved. Try **Ask the family**, edit the question and save. Another member can answer it. A separate picker reaches upper rooms, windows and doors without walking.
5. Select the courtyard radio. In a live room with private audio enabled, record a short take. Review the original on the device. Optionally send the clip for a Saaras transcript or prepare a Dictate draft. Enter a nonblank story and check the language. Give separate consent to enable **Save with voice**, or remove the take to keep only text. [Withdrawal](tests/usability/2026-12-28-family-session.md) blocks new links and keeps the written story. Existing links can work for up to 60 seconds. The original recording stays separate from translated captions and generated audio.
6. Reopen the place and use **Search this home**. Review excerpts before semantic search. Open the match, listen or request a caption. Use **Story tools → Follow up** to review an editable question. An Indus Cowork brief is a manual export and import. The user decides what to share.
7. The album and TV offer on-device photo and video references while writing. Files are not uploaded or saved. A calendar marker or mantel clock orders stories by memory date, falling back to creation date. Diary and letter markers lead to note transcription, telephone markers to interviews and cookware to recipes.

## From a remembered object to a family conversation

1. Enter the courtyard at `/demo`, choose an object and open **Add a memory → Story tools**. In an edited scene, turn on **Voices** first.
2. Choose **Dictate**, **Read a note** or **Interview**. Review the words and correct details before using them as a draft. Close without saving to leave the scene unchanged. Save adds a memory to this tab.
3. Choose **Find a story** to visit an object by meaning. Check which stories are selected before sending excerpts. **Follow up** suggests a question or accepts a structured reply from a manual Cowork session.
4. **Dub a clip** creates a translated audio download with a preset voice. The original stays on the storyteller’s device and a copy goes to Sarvam for processing.

Sample mode uses local examples. Connected actions require permission and sign-in. See the [setup and privacy guide](docs/story-tools.md).

## Available now on the room branch

```mermaid
flowchart TD
 Studio[Studio] -->|Room plan| Local[Local courtyard]
 Local --> View[3D or floor plan]
 View --> Edit[Add, resize, open a wall or move furniture]
 Edit --> Fit{Fits the room?}
 Fit -->|No| View
 Fit -->|Yes| Review[Review temporary layout]
 Review -->|Discard| View
 Review -->|Keep| Check{Revision current?}
 Check -->|No| Again[Read latest and preview again]
 Again --> Fit
 Check -->|Yes| Save[Write local snapshot]
 Save -->|Success, reload or undo| View
 Save -->|Storage failure| Review
 Link[Private room link] --> Access{Signed in and room visible?}
 Access -->|Yes| Read[Read-only 3D scene]
 Access -->|No| Deny[No scene data]
```

The studio composer has a separate flow. Record or type a description, correct it, then preview. If two beds match a move, choose one by ID. Without a direction, the arrows let you choose the first step. Nothing moves permanently until you keep the change.

## Proposed pilot

Solid flow below is the intended product. See [current boundaries](ARCHITECTURE.md) before promising features.

```mermaid
flowchart TD
 Start[Open Kissa] --> Who{Joining how?}
 Who -->|Host| OTP[Verify email code]
 OTP --> Place[Create blank room or reopen]
 Place --> Invite[Issue private 24h invite]
 Invite --> Redeem
 Who -->|Guest| Redeem{Valid unused invite?}
 Redeem -->|Yes| Guest[Remember anonymous member]
 Redeem -->|No| Again[Request fresh invitation]
 Who -->|Returning| Check{Still a member?}
 Check -->|No| Again
 Check -->|Yes| Load
 Guest --> Load
 Place --> Load[Load snapshot and open questions]
 Load --> Lang[Choose language preferences]
 Lang --> Input{What do you remember?}
 Input -->|Speak| Consent[Enable microphone explicitly]
 Consent -->|Unavailable| Type[Type instead]
 Consent -->|Allowed| STT[Saaras]
 STT --> Transcript[Correct transcript]
 Type --> Interpret
 Transcript --> Interpret[105B suggests operations]
 Interpret --> Valid{Clear and valid?}
 Valid -->|No| Clarify[Highlight choices or ask again]
 Clarify --> Input
 Valid -->|Yes| Preview[Shared preview]
 Preview -->|Discard or revise| Input
 Preview -->|Confirm| Save{Revision matches?}
 Save -->|No| Load
 Save -->|Yes| Sync[Persist and sync]
 Sync --> Input
 Sync --> Select[Choose object]
 Select --> Story[Write story]
 Select --> Record{Consent to store audio?}
 Record -->|No| Story
 Record -->|Yes| Audio[Private upload and transcript]
 Audio --> Story
 Story --> Captions[Translate captions on demand]
 Select --> Question[Leave question]
 Question --> Return[Next family visit]
 Return --> Load
 Load --> Answer[Answer open question]
 Answer --> Story
```

## Two relatives editing the same room

```mermaid
sequenceDiagram
 participant A as Storyteller
 participant S as Server
 participant DB as Supabase
 participant B as Helper
 A->>S: Description and base revision 7
 S->>DB: Check membership and save validated proposal
 DB-->>B: Show preview
 B->>S: Confirm proposal ID
 S->>DB: Check role, lock room, compare revision
 alt current revision 7
 DB->>DB: Write event and snapshot 8 together
 DB-->>A: Revision 8
 DB-->>B: Revision 8
 else concurrent edit
 DB-->>S: Conflict
 S-->>B: Reload and ask for fresh approval
 end
```

On reconnect refetch the latest permitted snapshot and ignore duplicate revisions. Never show a failed save as confirmed. Translation failure preserves original text. Failed transcription permits typing. Declining storage leaves the text path available.

## Review walkthrough

Run the local demo. Add a courtyard, then three walls, then a neem and two beds. Discard the first furniture preview and retry. Undo after accepting. The next design test starts here. Ask which bed was near the kitchen, highlight both, move only the chosen bed and leave “Who slept here?” for a returning relative. This last sequence requires Day 2–3 work.

## Entry and follow-up changes · Dec 29

Start a place leads to sign-in. Email codes remain the default. Existing password accounts can choose **Use a password**. Each method uses the same profile, membership and onboarding checks. The public landing page keeps the illustrated tour, audio examples and walkthrough. Practice routes are reserved for local fixtures.

Describe the open area, then the rooms around it. Review the updated floor before sharing. In a saved place try “Add a kite to the bedroom.” Name the floor or side if several bedrooms match. A repeated request can add a story to the existing kite. “Add one more floor” proposes a blank level. Review or discard it before anything is saved.
