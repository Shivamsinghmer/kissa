# Kissa architecture · review draft 1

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
 V -->|Keep| H[Zustand snapshots]
 H --> V
 S -. optional .-> O[Supabase email OTP]
```

The route passes typed descriptions and asset IDs to 105B, selected clips to Saaras and translation requests to Translate. Upload returns editable text. Preview requires another explicit action. No audio is written by Kissa. Configured sign-in is independent of local scene state. Without auth configuration, validated snapshots restore from browser storage. With auth configured the history remains in memory only to avoid sharing layouts between accounts. The owner-only rooms migration is applied to the development project. The SQL isolation test uses a transaction that rolls back. No server endpoint currently saves a scene.

## Proposed Sarvam extensions

These are ideas for team review. Only the three products in the README have live tests today.

| Priority | Capability | First acceptance check |
|---|---|---|
| Next | Bulbul spoken prompts | A relative taps a question on the neem tree and hears it in Hindi. Written prompts remain available. |
| Next | Transliteration | A reader can switch between the original script, Romanized text and an English translation without losing the original. |
| After core collaboration | Document AI | With consent, extract a passage from a fictional handwritten letter and let the family correct it before attaching it to a scene object. |
| Stretch | Voice Agents | Pilot a web storytelling session with opt-in participation and a preview before changes. Evaluate telephony costs separately. |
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

Next replace string IDs with versioned operations from PLAN §6. Assign UUIDs at creation. Keep model output declarative. Resolve references and snap to 0.25 m inside 24 × 24 m bounds, check footprints and opening containment, ask for clarification on ambiguous objects. Unknown items become labelled markers. Keep destructive operations behind independent controls. Store licensed GLB paths, attribution, dimensions, aliases and procedural fallback per asset. lib/catalogue.ts contains bilingual names, placement categories and approximate bounds for the seven original procedural meshes in app/world.tsx. No external model files are included.

## Tradeoffs for review

Fixed slots make the first demo repeatable but cannot express free layouts. Snapshots simplify local undo but cannot reconcile parallel edits. Transactional revisions favor correctness over automatic merging. A stale proposal needs a new preview. Separate transcription and confirmation cost an extra interaction and let speakers correct names before interpretation.

