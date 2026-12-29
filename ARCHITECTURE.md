# Kissa architecture · review draft 1

## Studio audio

The [studio picker](app/studio.tsx) displays its accessible name and linked processing notice in the selected language. Choosing a file starts upload to [the scene endpoint](app/api/memory/route.ts). The [server check](lib/server/sceneClip.ts) reads the packet timestamps with Mediabunny, including WebM without duration metadata. It rejects unreadable files, empty files, sizes above 3,900,000 bytes, non-audio MIME types, multiple tracks and durations of zero or less or at least 30 seconds. Accepted containers are WAV, WebM, MP4, Ogg, MP3, FLAC and ADTS.

A valid clip goes to Saaras with the original bytes and MIME parameters removed. The user can correct the transcript before previewing a change. This path does not create a family recording. Private voice notes require their own consent and storage path. [Boundary checks](TESTING.md#day-5-release-evidence) cover both sides of 30 seconds.

## Floor arrangement contract

[Migration 13](supabase/README.md#floor-arrangement) accepts an optional `arrangement` on a floor with a home. Each section and storey has a permutation of original wings and offsets keyed by source wing, room, footprint and asset. The [board](lib/placement/floorBoard.ts) checks room bounds, doors and collisions. SQL validates the shape, key formats, coordinate bounds and grid. The original plan and object IDs remain the source of story identity. The editor, walk and memory targets derive the displayed positions from that plan. Missing arrangements retain the original positions.

A sequence of local moves replays on the original draft and is submitted as one layout through the existing membership, revision, approval and undo path. The public studio uses its existing scene contract.

## Family home revision contract

```mermaid
flowchart TD
    Studio[Studio layout only] --> Preview
    Description[Local description or consented Sarvam input] --> Preview[Editable house preview]
    Preview -->|Practice| Local[Browser history]
    Preview -->|Share| Review[Member comparison and approval]
    Review -->|Discard| Saved[Last confirmed home]
    Review -->|Approve| Transaction[Update history and active targets in one transaction]
    Transaction --> Saved
    Local --> Walk[Walk or choose an object]
    Saved --> Walk
    Walk --> Memories[Stories and family questions]
    Memories -->|Review then save| Text[Original text and language]
    Memories -->|Recording consent| Audio[Private voice note]
    Memories -->|Optional processing| Tools[Transcript, notes, interviews or dubbing]
    Tools --> Draft[Editable result]
    Draft --> Memories
    Text -->|Search and reopen| Walk
    Audio -->|Withdraw| Revoke[Block new playback and keep text]
```

The house lives on the floor as an optional, strictly validated `home`. That keeps the courtyard, furniture, ground floor, optional upper floor and setting in the same approval and undo history. [Migration 12](supabase/README.md#larger-homes) replaces the saved home's item counts with a 1 MiB proposal budget. A named marker can include a positive section number. An absent number means the original section. Layout validation groups collisions by section. The client projects named rooms onto empty wings and rooftop markers onto a separate terrace view. Labels resolve models while UUIDs anchor memories. Furnishings come from the house wings. The walk uses a fixed architectural footprint and the editor retains the measured floor and wall openings.

`FamilyPlan` parses basic local commands or sends a consented description and catalogue data to `/api/memory`. Saaras handles speech, Prism checks possible negation and 105B returns a validated plan and additions. A proposal stays editable until shared. The browser stores only enumerated layout choices in the optional studio handoff.

`kissa_editor` advertises `homeVersion: 1` after migration. Approval and undo rebuild the member-visible object index transactionally. The key for a furnished item is the floor ID without hyphens plus the walk ID, including storey and wing. A room change can hide a previous wing’s stories. Restoring that wing on the same floor restores its targets. A new shared floor gets a fresh UUID. Keep the SQL piece list aligned with `furnished`, `upperItems` and `familyTargets`.

The recent-stories route checks membership and restricts the result to active targets. Search considers up to 12 recent excerpts of at most 500 characters each. The browser sends numbered excerpts to Sarvam only after permission. Answers, recording paths, room IDs and object IDs are excluded. Private recordings use a private bucket. Withdrawal blocks new playback links while preserving text. An existing signed link can remain usable for up to 60 seconds. [Expiry and file deletion](TESTING.md#production-verification) are separate operations. Client-side WAV conversion for a dub leaves the original blob unchanged.

Deploy compatible readers before enabling house proposals. Earlier readers reject unknown layout fields. Older databases still allow existing editor actions and hide shared house creation. The production migration was verified on Dec 28. The [release test](TESTING.md#family-home-verification) exercised the new layout contract with live Supabase.

Decision requested from the four participants in [REVIEW.md](REVIEW.md). Read [FLOW.md](FLOW.md) for the user journeys. The original [brief](PLAN.md) describes the target pilot.

## What runs today

```mermaid
flowchart LR
 U[Browser] --> S[Next App Router studio]
 S --> I[next-intl EN and HI]
 S -->|POST form| R[Memory route]
 R -->|No key| F[Keyword fixtures]
 R -->|Key present| A[Saaras / Translate / 105B]
 A --> Z[Zod validation]
 F --> P[Placement rules]
 Z --> P
 P --> V[Preview in React Three Fiber]
 V -->|Keep| H[React snapshot history]
 H --> V
 S -. optional .-> O[Supabase email OTP]
```

The route passes typed descriptions and asset IDs to 105B, selected clips to Saaras and translation requests to Translate. Upload returns editable text. Preview requires another explicit action. No audio is written by Kissa. Configured sign-in is independent of local scene state. Without auth configuration, validated snapshots restore from browser storage. With auth configured the history remains in memory only to avoid sharing layouts between accounts. The owner-only rooms migration is applied to the development project. The SQL isolation test uses a transaction that rolls back. No server endpoint currently saves a scene.

### Room editor on the working branch

The [room page](app/room/%5BroomId%5D/page.tsx) reserves `demo-home` for a local layout. The [placement module](lib/placement/room.ts) validates geometry, snaps moves, anchors walls and recomputes opening positions. Both the SVG plan and WebGL renderer consume the same preview. The [store](lib/placement/roomStore.ts) checks the revision before updating `kissa:floor-plan:v1` and retains up to 32 snapshots. Browser storage events invalidate another tab’s preview. Web Locks serialize writes where supported.

For a UUID, [useRoom](components/studio/room/useRoom.ts) waits for a session and a successful room read under Supabase access policies. It subscribes after the read and invalidates stale responses on sign-out, offline, retry or unmount. Legacy snapshots only supply asset names and generated IDs. The client’s live proposal, review and undo methods still return unavailable. Do not enable writes until a reread returns the accepted transforms and undo restores them.

## Story tools in the courtyard

The [editor](components/studio/MemoryTools.tsx) reads capabilities from `GET /api/story-tools`. The server disables live tools when fixture mode is on or Supabase is missing. Live requests use the caller’s Supabase bearer token. [Access checks](lib/server/memoryAccess.ts) enforce a worker-local request budget. This is not a distributed spending limit.

```mermaid
flowchart TD
  A[Selected courtyard object] --> B[Add a memory]
  B --> C[Story tools]
  C --> D[Local samples]
  C --> E[Consent and authenticated POST]
  E --> F[Dictate or Document AI]
  E --> G[Token Factory embeddings]
  E --> H[Content Studio job]
  E --> I[Managed Agents session]
  C --> J[Interview consent and authenticated signing route]
  J --> K[Browser audio over signed WebSocket]
  C --> L[Copy selected stories into Cowork manually]
  L --> M[Validate imported question and story index]
  M --> N[Follow-up question]
  I --> N
  G --> O[Visit matching object]
  H --> P[Play or download preset dub]
  F --> Q[Review words]
  K --> Q
  Q --> R[Use as draft then save in current tab]
```

The [provider adapter](lib/sarvamTools.server.ts) sends credentials only to the matching service. Storage requests use signed URLs without API headers. The [interview route](app/api/interview) checks the configured app before requesting a session. The browser opens the socket. The SDK build removes console logging of signed URLs. No new database tables or shared-room writes. See [limits and verification](docs/story-tools.md).

## Proposed Sarvam extensions

The following ideas extend the [current integrations](README.md#sarvam-integrations).

| Priority | Capability | First acceptance check |
|---|---|---|
| Next | Bulbul spoken prompts | A relative taps a question on the neem tree and hears it in Hindi. Written prompts remain available. |
| Next | Transliteration | A reader can switch between the original script, Romanized text and an English translation without losing the original. |
| After core collaboration | Shared attachments | Save a reviewed document excerpt with room membership and consent checks. |
| Stretch | Interview review | Check the web interview on a physical phone and review transcripts with fluent speakers. |
| Stretch | Saaras speaker diarization | Separate speakers in a consented recording. Ask people to confirm labels before attribution. |

For the first return-visit test, leave “Who planted this tree?” on the neem. A second relative opens the room, listens to the prompt, corrects their transcript and approves the answer. This depends on room membership, shared persistence and object IDs.

## Proposed pilot

```mermaid
flowchart TB
 subgraph Clients
 A[Phone storyteller]
 B[Desktop helper]
 end
 A & B --> Auth[Supabase Auth]
 A & B --> N[Next server routes]
 Auth -->|Verified identity| N
 N --> M{Active membership and quota}
 M -->|Allowed| AI[Sarvam adapters]
 AI --> V[Schema and deterministic geometry]
 V --> P[Shared proposal]
 P --> C{Family review}
 C -->|Revise| V
 C -->|Accept| T[Postgres transaction]
 T --> E[Event log and room snapshot]
 E --> RT[Realtime with access policies]
 RT --> A & B
 M --> D[Stories and questions]
 D -->|Storage consent| W[Private audio]
 D --> L[Caption cache]
 L -->|Miss| AI
```

## Storage and ownership

```mermaid
erDiagram
 PROFILES ||--o{ MEMBERS : joins
 ROOMS ||--o{ MEMBERS : grants
 ROOMS ||--o{ INVITATIONS : issues
 ROOMS ||--o{ PROPOSALS : previews
 PROPOSALS ||--o| EVENTS : accepted
 ROOMS ||--o{ EVENTS : orders
 ROOMS ||--o{ STORIES : contains
 STORIES ||--o{ TRANSLATIONS : captions
 ROOMS ||--o{ QUESTIONS : leaves
 QUESTIONS ||--o{ ANSWERS : resolves
```

- Profiles use auth UUID and independent interface, speech, captions and prompts. Unique membership per room and user. Revocation blocks reads, writes and new signed audio URLs.
- Invitations store token digest, room, expiry and redemption time. Redeem once in a transaction. Guest session persists on that device. Require a new invite after session loss.
- Proposals carry ID, author, room, base revision, validated operations and status. Lock room, check role and revision again, reject stale proposals, append event and update snapshot atomically. Unique room/revision and proposal ID prevent duplicate acceptance. Undo adds a compensating event.
- Stories and questions point to durable object UUIDs. Preserve original text separately from translations keyed by story, version and language. Contributor controls deletion. Remove private blobs and cached captions with deleted stories.
- Enforce RLS on every table and storage object. Keep secrets on server. Before any public live deployment add verified sessions, membership, request limits and per-user credit quotas to the memory route. Do not log raw input. Reserve 25% of credits for tests and demo.

## Scene contract

Today POST /api/memory accepts multipart text (1–500 characters), repeated asset fields, optional translate=yes and target=hi or en, or file for transcription. Success returns actions, caption or text respectively. Invalid input returns 400, upstream failure 502, missing integration 503. Asset arrays are bounded to eight entries. The renderer uses fixed metre positions and one 8 × 6 floor. Walls imply a floor. Repeated assets deduplicate except two beds.

The local room uses 25 cm steps for furniture and 50 cm for floor dimensions, so the centred edge always lands on a 25 cm step. It checks rotated footprints, door clearance and wall containment. The studio asks which charpai to move when two are present. See [the catalogue](lib/catalogue.ts) and [24 original GLBs with source recipes](components/scene/models/README.md).

For the pilot, replace legacy string IDs with persistent UUIDs and versioned operations from PLAN §6. Keep model output declarative. The server must independently validate each change against the current room revision. Named placeholders and shared structural edits are still planned.

## Tradeoffs for review

Fixed slots make the first demo repeatable but cannot express free layouts. Snapshots simplify local undo but cannot reconcile parallel edits. Transactional revisions favor correctness over automatic merging. A stale proposal needs a new preview. Separate transcription and confirmation cost an extra interaction and let speakers correct names before interpretation.

