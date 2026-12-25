
# Kissa — Revised product and hackathon execution plan

## 1. Product vision

**Kissa is a multilingual, collaborative 3D memory-building platform where Indian families reconstruct the places they remember through conversations.**

The experience begins with an empty space. As relatives describe their memories, the environment gradually takes shape.

A family could reconstruct:

- Their ancestral home in Rajasthan.
- A childhood apartment in Mumbai.
- Their grandparents' courtyard in Uttar Pradesh.
- A traditional house in Kerala.
- A small family shop in Kolkata.
- The street where their parents grew up.

The courtyard from our original proposal becomes our primary demonstration scenario. Families can construct other environments using the same underlying system.

### Core product principles

1. **Start blank.** Every family begins with an empty canvas.
2. **Build through conversation.** Speech is the primary creative interface.
3. **Support linguistic diversity.** Participants choose their own language.
4. **Build together.** Every confirmed change synchronizes across devices.
5. **Preserve uncertainty.** Families can leave details incomplete or disagree.
6. **Create reasons to reconnect.** Unanswered questions encourage future calls.

---

## 2. Hackathon strategy

I verified the [official hackathon website](https://www.sarvam.ai/year-end-hackathon#points), its published scoring configuration and the [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq).

### Important dates and constraints

| Item | Details |
|---|---|
| Track | Resolution 06 — Call Family More |
| Start | December 25, 2026, 12 AM IST |
| Deadline | December 30, 2026, 12 AM IST |
| Last full development day | December 29 |
| Team size | Maximum four |
| Provided credits | 1,000 hackathon credits |
| Leaderboard contribution | 10% |
| Judges' review | 90% |
| Review time | Approximately three hours |
| No-review window | Midnight to 8 AM IST |

### Our leaderboard target — 100/100

| Category | Scoring | Maximum | Our target |
|---|---|---:|---:|
| Project progress | Shipped stage | 25 | 25 |
| Sarvam products | 10 per product, maximum three | 30 | 30 |
| Daily commits | 3 per day, maximum five | 15 | 15 |
| Social posts | 4 per approved post, maximum five | 20 | 20 |
| Product feedback | One detailed submission | 10 | 10 |
| **Total** | | **100** | **100** |

### Progress milestones

| Stage | Points | Requirement |
|---|---:|---|
| Started | 5 | Public repository calling at least one Sarvam API |
| Building | 15 | Working core feature demonstrated through a live link or video |
| Shipped | 25 | Final submission, setup documentation and working link or demo |

These are cumulative stage values. Reaching Shipped earns 25 progress points.

### Sarvam integration strategy

| Product | Kissa feature | Priority |
|---|---|---|
| Saaras | Multilingual speech recognition | P0 |
| Sarvam 105B | Scene interpretation and contextual reasoning | P0 |
| Sarvam Translate | Multilingual captions and interface localization | P0 |
| Bulbul | Spoken prompts and accessibility | P1 |

The first three genuine integrations cover the maximum product points. Bulbul adds meaningful accessibility value.

We will avoid adding unrelated Sarvam services purely for the leaderboard.

### Daily leaderboard operations

Assign one team member to coordinate hackathon activity.

- Ensure all four members register on Luma.
- Use the same team name, **Kissa**, across updates.
- Maintain a public GitHub repository throughout development.
- Make meaningful commits on all five days.
- Submit progress updates as milestones are reached.
- Publish five distinct development posts through the team's approved accounts.
- Tag `@SarvamAI`, `@SarvamForDevs` and include `#SarvamYearEndHackathon`.
- Submit post links for approval.
- Submit one detailed product feedback report based on actual integration experience.
- Monitor Discord for team registration and final submission instructions.

Leaderboard updates and final project submission are separate processes. The team will complete public posts and external submissions through its own authorized accounts.

**Internal final submission target: December 29, 4 PM IST.**

This leaves eight hours before the deadline.

---

## 3. The evolving 3D environment

This is the biggest architectural change to our original plan.

We will build a modular scene construction engine that supports architecture, furniture, vegetation, outdoor elements and memory markers.

### How the experience evolves

#### Stage 1 — Empty canvas

The user enters a warm, neutral environment with a subtle ground grid.

The app asks:

> “Which place would you like to remember today?”

A family member starts speaking.

#### Stage 2 — Establish the place

> “Hamare ghar ke beech mein ek bada sa aangan tha.”

A courtyard floor appears.

#### Stage 3 — Construct the architecture

> “Aangan ke teen taraf deewarein thi aur saamne ek bada darwaza tha.”

Three walls and a doorway appear.

#### Stage 4 — Populate the environment

> “Ek kone mein neem ka ped tha aur uske neeche do charpai thi.”

The neem tree and charpais appear.

#### Stage 5 — Refine the memory

> “Nahi, ek charpai rasoi ke paas thi.”

The family chooses the appropriate bed and corrects its position.

#### Stage 6 — Preserve the story

The family attaches stories, recordings and unanswered questions to the objects.

```mermaid
flowchart LR
    A[Empty canvas] --> B[Floor and boundaries]
    B --> C[Walls and openings]
    C --> D[Objects and vegetation]
    D --> E[Family corrections]
    E --> F[Stories and questions]
    F --> G[Future visits]
    G --> D
```

### Modular building system

| Category | Initial components |
|---|---|
| Ground | Earth, cement, grass, tiled floor |
| Architecture | Walls, doors, windows, pillars |
| Furniture | Charpai, chair, table, bench |
| Nature | Neem tree, smaller plant |
| Household | Radio, utensils, storage container |
| Outdoor | Bicycle, hand pump |
| Memories | Story markers, question markers, named placeholders |

The essential release set includes a floor, walls, doors, windows, neem tree, charpai, kitchen entrance and radio. Additional components depend on the supplied libraries and available development time.

Use an invisible 24 × 24 metre construction grid with 25 cm increments. Floors and walls occupy only the portion of the canvas the family describes. Users can resize and extend rectangular floor sections.

Walls snap to floor boundaries. Doors and windows attach to wall segments. Objects can be placed even before the surrounding architecture is complete.

Unknown objects become named markers.

### Scene intelligence

The model will understand architectural instructions alongside object placement.

| Spoken instruction | Scene action |
|---|---|
| “Ek bada aangan tha” | Create a floor |
| “Teen taraf deewar thi” | Add three walls |
| “Saamne ek darwaza tha” | Insert a doorway |
| “Baayi taraf rasoi thi” | Add a labelled kitchen area |
| “Ped ke neeche do charpai thi” | Place two beds beneath a tree |
| “Ghar thoda aur bada tha” | Preview an expanded floor |
| “Khidki darwaze ke paas thi” | Insert a nearby window |
| “Pehle wala sahi tha” | Offer undo |

The engine supports modular construction and approximate remembered layouts. Free-form architectural reconstruction, automatic generation of arbitrary detailed meshes and multi-storey buildings remain future features.

---

## 4. Component libraries and visual direction

You will provide both UI component libraries and 3D asset libraries.

We will structure the application so these libraries can be integrated without rewriting the core product logic.

### UI component system

Create reusable application components for:

- Buttons and inputs.
- Microphone controls.
- Language selection.
- Object selection.
- Scene toolbars.
- Recording controls.
- Story cards.
- Invitation dialogs.
- Confirmation sheets.
- Notifications.

Use your supplied component libraries as the preferred visual foundation when available. Use accessible native controls or shadcn/ui for missing elements.

### 3D asset system

Every supplied 3D component will be registered in a common asset catalogue.

Each asset defines:

- Stable asset ID.
- Category.
- Model or component reference.
- Dimensions and scale.
- Placement rules.
- Collision boundaries.
- Multilingual names and aliases.
- Usage licence and attribution.
- Lightweight fallback representation.

For example:

```json
{
  "id": "charpai",
  "category": "furniture",
  "model": "/models/charpai.glb",
  "dimensions": [1.9, 0.5, 0.9],
  "placement": "ground",
  "aliases": [
    "चारपाई",
    "charpai",
    "woven bed",
    "खाट"
  ]
}
```

Use GLB/glTF as the preferred interchange format. Support React Three Fiber components through the same catalogue.

Optimize heavy assets before deployment, reuse shared geometry and textures, and include only assets whose licences allow the intended distribution. Keep restricted source assets outside the public repository.

### Visual direction

Maintain a warm, nostalgic Indian aesthetic while allowing the supplied libraries to influence the final design.

- Soft natural sunlight.
- Earthy colours.
- Warm ivory backgrounds.
- Muted green and terracotta accents.
- Handcrafted miniature environments.
- Gentle object placement transitions.
- Minimal interface clutter.
- Large, readable multilingual typography.

The environment should become more personal as the family adds memories.

---

## 5. Multilingual-first architecture

Kissa will support all **22 scheduled Indian languages plus English** for interface text, speech input, scene requests and translated captions, subject to each API's documented capabilities.

### Supported languages

| | | |
|---|---|---|
| Assamese | Bengali | Bodo |
| Dogri | Gujarati | Hindi |
| Kannada | Kashmiri | Konkani |
| Maithili | Malayalam | Manipuri |
| Marathi | Nepali | Odia |
| Punjabi | Sanskrit | Santali |
| Sindhi | Tamil | Telugu |
| Urdu | English | |

Hinglish and other code-mixed speech will use Saaras's code-mixed transcription where appropriate.

### Verified capability matrix

| Capability | Coverage |
|---|---|
| Speech recognition | 22 scheduled Indian languages + English |
| Text translation | 22 scheduled Indian languages + English |
| Interface localization | All 23 supported languages |
| Natural-language scene commands | Enabled for all 23, with quality evaluated separately |
| Bulbul spoken prompts | 11 supported language codes |
| Original recordings | Any spoken language |

Bulbul currently documents Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu.

For other supported languages, Kissa will show written prompts and offer playback in a supported language selected by the participant.

### Independent language preferences

Each participant can choose:

- Interface language.
- Speaking language or automatic detection.
- Preferred caption language.
- Spoken prompt language.

For example, a grandmother can speak Tamil while her grandson reads English captions and another relative uses Hindi controls.

They all interact with the same underlying scene.

### Implementation approach

- Use `next-intl` for application localization.
- Maintain stable translation keys and an English source catalogue.
- Generate initial language catalogues through Sarvam Translate.
- Cache interface translations at build time.
- Clearly identify machine-translated, unreviewed language versions.
- Use appropriate Noto fonts and system fallbacks.
- Support right-to-left layouts where the selected script requires them.
- Preserve original transcripts alongside translations.
- Maintain language-independent scene object IDs.
- Fall back to English for missing interface strings.
- Allow users to correct names, cultural terminology and captions.

We will test every language for basic interface and API compatibility. Hindi, English, Hinglish and at least one additional language spoken by a fluent volunteer will receive deeper conversational testing.

We will distinguish supported languages from languages whose quality has been independently reviewed.

---

## 6. Technical architecture

### Stack

| Layer | Technology |
|---|---|
| Framework | Next.js App Router |
| Programming language | TypeScript |
| UI | Supplied component libraries, Tailwind CSS |
| Localization | next-intl |
| 3D rendering | Three.js, React Three Fiber, Drei |
| State | Zustand |
| Validation | Zod |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Multiplayer | Supabase Realtime |
| Media storage | Supabase private Storage |
| AI | Sarvam APIs |
| Deployment | Vercel |
| Testing | Vitest and Playwright |

### Complete application architecture

```mermaid
flowchart TB
    A[Mobile storyteller] --> C[Kissa application]
    B[Laptop helper] --> C

    C --> D[Multilingual interface]
    D --> E[Voice or text input]

    E --> F[Saaras]
    F --> G[Sarvam 105B]
    G --> H[Scene action validator]

    H --> I[Architecture engine]
    H --> J[Object placement engine]
    H --> K[Clarification engine]

    I --> L[Shared scene preview]
    J --> L
    K --> L

    L --> M[Family approval]
    M --> N[(Supabase)]

    N --> O[Realtime synchronization]
    O --> A
    O --> B

    N --> P[Stories and questions]
    P --> Q[Sarvam Translate]
    Q --> R[Localized captions]
    R --> S[Bulbul where supported]

    T[Provided asset libraries] --> I
    T --> J
```

### Scene action interface

The interpretation engine supports:

- `CREATE_FLOOR`
- `RESIZE_FLOOR`
- `ADD_WALL`
- `ADD_OPENING`
- `ADD_ZONE`
- `ADD_OBJECT`
- `MOVE_OBJECT`
- `ROTATE_OBJECT`
- `ADD_MARKER`
- `CLARIFY`
- `NO_CHANGE`

Sarvam 105B receives the current utterance, language, scene summary, available asset catalogue, selection and unresolved clarification.

It produces validated, language-independent scene actions.

```json
{
  "actions": [
    {
      "type": "CREATE_FLOOR",
      "shape": "rectangle",
      "size": "large",
      "material": "earth",
      "ref": "courtyard"
    },
    {
      "type": "ADD_WALL",
      "anchor": "courtyard",
      "sides": ["left", "right", "back"]
    },
    {
      "type": "ADD_OBJECT",
      "asset": "neem_tree",
      "relation": "center",
      "anchor": "courtyard"
    }
  ]
}
```

The deterministic placement engine calculates coordinates, verifies geometry and prevents invalid arrangements. Unclear spatial references trigger clarification.

All scene changes are previewed before approval. Removing objects, deleting stories and changing access require explicit user controls.

### Data and synchronization

Use the following database entities:

| Entity | Responsibility |
|---|---|
| Profiles | Identity and language preferences |
| Rooms | Saved places and current scene revision |
| Room members | Access, participation and role |
| Invitations | Expiring single-use links |
| Scene proposals | Shared pending changes |
| Scene events | Accepted changes and undo history |
| Stories | Object-linked recordings and notes |
| Translations | Reviewed and generated captions |
| Questions | Outstanding questions and responses |

Use server-side transactions for scene changes, permanent object IDs and revision checks. Both clients receive confirmed scene updates using Supabase Realtime.

---

## 7. Team distribution

| Member | Role | Primary responsibilities |
|---|---|---|
| Builder 1 | Frontend and spatial engineering | UI integration, 3D environment, placement, mobile experience, assets |
| Builder 2 | Backend and AI engineering | Sarvam integrations, database, authentication, realtime, localization infrastructure |
| Member 3 | Product and language research | Family testing, translations, cultural terminology, asset sourcing, conversation design |
| Member 4 | Hackathon and quality management | Leaderboard, social content, testing, documentation, demo production and submission |

The two builders own technical integration. The other two members provide continuous testing and product feedback throughout the sprint.

Hold two daily integration checkpoints at approximately 1 PM and 8 PM IST. Keep the default branch deployable.

---

## 8. Five-day development schedule

### Day 1 — December 25

**Foundation, blank world and Sarvam integration**

| Builder 1 | Builder 2 |
|---|---|
| Setup frontend and design tokens | Setup Supabase and authentication |
| Integrate available component libraries | Configure Sarvam credentials |
| Build blank 3D canvas | Test Saaras, 105B and Translate |
| Implement floors and walls | Define structured scene actions |
| Render initial fixture-based objects | Setup multilingual infrastructure |

**Supporting team**

- Confirm registrations and team name.
- Organize component and asset libraries.
- Collect multilingual example descriptions.
- Schedule family testing.
- Prepare the first development post.

**Milestone:** A description produces a visible floor, wall or object.

**Leaderboard:** Public repository, actual Sarvam API usage, daily commit, Started update and first post.

---

### Day 2 — December 26

**Shared environment and multiplayer**

| Builder 1 | Builder 2 |
|---|---|
| Doors, windows and object placement | Private invitation redemption |
| Mobile storyteller interface | Room membership and security |
| Desktop helper interface | Realtime synchronization |
| Shared preview and correction controls | Persistent scene saving |
| Manual placement and undo | Generate language catalogues |

**Milestone:** Two relatives can join the same blank environment, build it together and reopen it later.

**Leaderboard:** Daily commit, working live link or demo, Building update and second post.

---

### Day 3 — December 27

**Multilingual intelligence**

| Builder 1 | Builder 2 |
|---|---|
| Voice and transcript interface | Complete speech-to-scene pipeline |
| Ambiguous object highlighting | Context and reference resolution |
| Modular 3D component integration | Multilingual commands and captions |
| Object memory panels | Story and question persistence |
| Mobile rendering optimization | Translation caching and validation |

Test conversational corrections, architecture generation and mixed-language interactions.

**Milestone:** A family can describe an environment, modify it and preserve written memories.

**Leaderboard:** Daily commit, verify three genuine Sarvam integrations, submit third post and prepare product feedback.

---

### Day 4 — December 28

**Emotional experience and family testing**

| Builder 1 | Builder 2 |
|---|---|
| Recording and playback interface | Private audio storage |
| Story cards and question markers | Consent and deletion |
| Visual polish | Bulbul integration |
| Language and accessibility testing | Permission and error handling |
| Asset optimization | Monitoring and performance |

Run the first independent family session.

Observe whether users:

- Understand how to begin with an empty environment.
- Can describe places in their preferred language.
- Correct misplaced objects.
- Discover and preserve stories.
- Leave meaningful questions for another relative.

**Milestone:** Feature-complete pilot.

**Leaderboard:** Daily commit, fourth post, detailed [Sarvam product feedback](https://tally.so/r/EqK2bo) and deployment update.

Freeze new features at the end of the day.

---

### Day 5 — December 29

**Release, return visit and submission**

| Time IST | Activity |
|---|---|
| 8–10 AM | Return family visit and final usability testing |
| 10 AM–12 PM | Critical bug fixes and final deployment |
| 12–1 PM | Final documentation, meaningful release commit and fifth post |
| 1–3 PM | Demo recording and pitch preparation |
| 3–4 PM | Final submission and Shipped leaderboard update |
| 4–8 PM | Verify approvals, submission status and deployment |
| 8 PM–midnight | Contingency window |

**Milestone:** Independently usable pilot submitted before the deadline.

---

## 9. Social media and leaderboard plan

Document genuine progress through five distinct posts.

| Day | Topic | Suggested visual |
|---|---|---|
| 1 | Why we are building Kissa | Concept introduction and blank canvas |
| 2 | Building a remembered home together | Two-device synchronization |
| 3 | Describing a place in Indian languages | Voice-to-scene demonstration |
| 4 | Preserving a story inside an object | Consented or fictional memory demonstration |
| 5 | Introducing the complete Kissa experience | Final product video |

Each post should explain something we learned, built or tested. Use fictional family information unless participants explicitly approve publication.

### Target leaderboard progression

| Day | Progress | Products | Commits | Posts | Feedback | Target total |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 5 | 10 | 3 | 4 | 0 | 22 |
| 2 | 15 | 20 | 6 | 8 | 0 | 49 |
| 3 | 15 | 30 | 9 | 12 | 0 | 66 |
| 4 | 15 | 30 | 12 | 16 | 10 | 83 |
| 5 | 25 | 30 | 15 | 20 | 10 | **100** |

These are targets subject to Sarvam's verification and approval.

---

## 10. Testing and release criteria

### Technical acceptance

| Metric | Target |
|---|---|
| Interface language catalogues | 23 |
| Basic language compatibility tests | All supported languages |
| Deep conversational testing | Hindi, English, Hinglish and one additional language |
| Initial mobile loading | Under 5 seconds on test devices |
| Shared scene updates | Under 1 second on stable connections |
| Median speech-to-preview time | Under 3 seconds |
| Supported command accuracy | At least 85% on the reviewed test set |
| Unapproved destructive changes | Zero |
| Saved scene restoration | All accepted edits restored |

Extend the existing 20 test scenarios to cover:

- Creating an environment from an empty canvas.
- Adding and resizing floors.
- Attaching openings to walls.
- Mixed-language descriptions and corrections.
- Right-to-left layouts and complex scripts.
- Missing or incompatible supplied components.
- Returning through remembered guest sessions.
- Phone microphone conflicts during regular calls.

### Privacy and security

- Private family rooms by default.
- Host authentication through email OTP.
- Single-use guest invitations expiring after 24 hours.
- Remembered anonymous guest identities.
- Fresh invitations for unrecognized devices.
- Server-side Sarvam credentials.
- Row-level database security.
- Explicit microphone activation.
- Separate consent for recording storage.
- Private audio files with controlled access.
- Contributor deletion and host revocation.
- No real family recordings, API keys or private data in the public repository.

### Credit management

Track actual Sarvam usage during development. The provided 1,000 credits should be treated as a finite platform allocation until their applicable billing conversion is verified.

Use cached interface translations, short speech clips, fixture responses during frontend development and on-demand generated speech. Reserve approximately 25% of the available allocation for family testing and the final demonstration.

---

## 11. Final demonstration strategy

The judges' review carries 90% of the score, so the final experience should communicate technical capability, cultural relevance and emotional value within two minutes.

| Time | Demonstration |
|---|---|
| 0–15 sec | Introduce the problem of losing family memories |
| 15–30 sec | Open an empty place and invite a relative |
| 30–50 sec | Describe the childhood home in an Indian language |
| 50–65 sec | Watch the floor, walls, doors and objects appear |
| 65–80 sec | Correct an object through conversation |
| 80–95 sec | Save an original story with translated captions |
| 95–105 sec | Leave an unanswered question |
| 105–120 sec | Another relative returns and completes the memory |

The most important visual transformation is the journey from an empty space to a personally meaningful place.

### Final deliverables

- Public GitHub repository.
- Deployed Kissa pilot.
- Multilingual interface.
- Collaborative modular 3D environment.
- Three core Sarvam integrations and accessible spoken prompts.
- Private family memory storage.
- Two-minute demonstration video.
- Setup and architecture documentation.
- Family usability findings.
- Five development posts.
- Detailed Sarvam product feedback.
- Final hackathon submission.

---

## 12. Scope protection

If our timeline becomes constrained, protect the core experience in this order.

**P0 — Must ship**

- Blank environment and modular construction.
- Speech and typed scene descriptions.
- Multilingual interface and captions.
- Shared scene editing.
- Family approval and corrections.
- Private invitations.
- Persistent stories and questions.
- Return visits.

**P1 — Complete after the core works**

- Original voice recordings.
- Bulbul prompts.
- Additional supplied 3D assets.
- Contextual conversation suggestions.
- Enhanced visual polish.

**After the hackathon**

- Multi-storey homes.
- Historical versions of places.
- Family trees.
- Generative 3D assets.
- Photographs as reconstruction references.
- Integrated calling.
- Native mobile applications.

The component libraries you provide will determine the final visual implementation. The existing component and asset interfaces allow development to begin with lightweight placeholders until those libraries are available.

---

## Our north star

> **Start with an empty space. Build a place from memories. Leave a reason to call again.**

That is the experience we will optimize for throughout these five days.

