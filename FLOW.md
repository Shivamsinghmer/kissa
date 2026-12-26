# End-to-end flow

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
