# Guided family homes

This release combines [family entry](team/ANSHIKA.md) and [private home editing](team/SHIVAM.md). Use the [walkthrough](FLOW.md#guided-private-homes) for a first visit. The public demo and the signed-in editor have different storage and controls.

## First visit and place controls

1. Name your home. Choose Village or City with Mithu, or skip the questions and describe the home in one go.
2. Try “A rectangular hall at the entrance, then an open space with a bathroom on the left and a kitchen on the right.” The ground floor uses two connected open zones. The plan shows their names and the 3D view uses different floor finishes. These are parts of the central floor, with no extra furniture or dividing wall.
3. Check the preview. In a shared home, share and approve the proposed layout before inviting someone. Both editing modes use the same furniture and floor selection.
4. Use **Share a private link** or **Invite**. Each person needs their own link. Choose an object together, then use **Hear or share a memory** to listen or add a story.
5. In **My places**, the owner can choose **Delete place**. Check the name and confirm with **Delete permanently** or cancel with **Keep this place**. Deletion removes the entire place, invitations, layout history and memories for everyone. If any recordings exist, read the extra warning. To include all clips, even guests’ clips, check the box and choose **Delete place and recordings**. File removal runs in batches. If interrupted, some clips may already be gone. Reopen **My places** to check and retry. The server rechecks ownership and the layout revision.

## Removing a room in local practice

These steps work in both practice and shared homes. Open a saved home, choose a floor and use **Delete a room** below **Add a room**. You can also ask Mithu “Delete the puja room” or “मंदिर हटा दो”. A direct request with one matching room opens a preview. If several bedrooms match, use the selector to choose by position.

Check the floor, side, room and any attached keepsakes. **Cancel deletion** leaves the home alone. **Delete room** removes the room and its furnishings. **Undo last change** restores them. You can also share the preview across tabs and compare it with the saved layout first.

A saved story or question on a room, its furniture or a keepsake blocks deletion. Loose courtyard objects stay in place. The shared database now has [migration 14](supabase/README.md#room-removal-review). Older installations hide this option until the capability is installed.

## Mithu and the home interview

**Hear a memory while walking**

Choose **Walk through home**. Approach the bat and face it, or choose **Visit a room → Walk to an object → Cricket bat**. Press **E** or tap the interaction button to start a conversation. Choose **Listen to memory** on the right or inside the conversation to hear the latest saved story. **Open memories** shows the full collection.

The player uses the family recording when available. It reads written stories with a matching local voice and shows the words if that voice is missing. Leaving the object stops playback. Unsaved previews cannot read private memories.

**Ask Mithu in a saved home**

These are examples. You can change the wording or dictate the request.

| What you want | What you might say | What to review |
|---|---|---|
| Two rooms upstairs | “In the upper floor, create a puja room and a store room.” | Both rooms appear in one proposal. |
| Another floor | “Could we have another floor with a study?” | The next numbered floor and study appear together. |
| Remove a room | “On the fifth floor, please remove the study.” | Check the floor and room, then confirm or cancel. |
| An object with a story | “Put a kite in the upstairs bedroom and add a story to it: We flew it every Sunday.” | Check the kite, its room and the story. |
| A story about an existing item | “Share a memory about the kite: We made it from paper.” | Check the existing kite before attaching a second story. |

1. Type in the bar at the bottom of the home, or tap the microphone once. Allow microphone access if the browser asks. Sarvam transcribes the clip. Sending text and layout for extra suggestions is a separate option. Stop recording to check the words. Press **Enter** or tap the arrow to review. **Shift+Enter** starts another line.
2. Try “Every evening in the courtyard, we used to play cricket and gilli danda.” The review lists the cricket bat and gilli danda. Mithu reuses matching courtyard objects and proposes only missing ones. To save a note on one object, try “Add a story to the cricket bat: This was Nana’s gift.”
3. **Edit request** brings the words back to the bar. Type or dictate a replacement. In the popup, edit the story itself or dictate a new one. Check the named objects. **Deny** dismisses the suggestion. **Approve** saves the layout and attaches a separate copy of the story to each listed object. Edits to one copy stay with that object.
4. If the objects saved but a story could not be confirmed, keep the review open and choose **Retry**. Kissa uses the same request key for each pending story. If the room changed, check the current layout before reviewing again.

For a room addition try “Add a puja room on the second floor.” A named floor takes priority over the selected floor. Second floor means the upper floor here. Use separate requests for different rooms and use the floor plan for repositioning. Clear additions work on this device. Other phrasing can use the connected guide with consent. Dictation needs transcription.

**Start with a walk.** Describe what you saw as you came in. Say which floor you mean when you go upstairs. If a room is missing, stop and use **Edit summary** to change that floor. You can leave directions out. Suggested positions are approximate until you review them.

The model receives separate interviewer and resident lines. A transcript-shaped reply fails validation. When the first reply is empty or unusable, a labelled local sketch can recover recognized room and object names. It uses catalogue labels to avoid carrying the original sentences into the next request. The summary lasts only for the current interview.

Home Interviewer v3 follows a walk through the home. Its instructions call for up to six follow-ups, accepting a skip and avoiding repeated questions about directions. The household count is optional. Switching the interface language keeps the interview in its starting language. The guide accepts up to 64,000 bytes per request and budgets 20 calls per signed-in person and 100 in total per minute on each server worker.

Home Interviewer v2 uses 1.15× speed, +0.14 pitch, the Eager response setting and short follow-ups. Interruptions remain enabled. English and Hindi have a shorter in-app greeting. The local browser raises the pitch of the incoming home agent audio, preserving the SDK’s chunk duration. The separate Listen control uses device speech synthesis with its own pitch and rate. The effect leaves the microphone stream and family stories alone.

To add the [furnished puja room](components/scene/models/README.md#puja-room), say “Mandir on the right” or “ऊपर दाईं तरफ पूजा घर”. In a saved home choose **Add a room → Puja room**. The floor plan moves the whole space together. A separate **Puja thali** can have its own story.

This branch changes the private room editor. The public demo keeps its own flow. An owner or invited member with edit access can start with the interview, give a single description or switch to the manual editor.

```mermaid
flowchart TD
  Start -->|Talk to Mithu| Consent[Consent and start microphone]
  Consent --> Call[Hosted Sarvam interviewer]
  Call -->|Completed answer| Extract[105B extracts a corrected plan]
  Extract --> Sketch[Private 3D sketch]
  Sketch -->|Another answer| Call
  Sketch -->|Stop and review| Check[Check or correct summary]
  Check -->|Update preview| Sketch
  Check -->|Review this home| Preview
  Start[City or village] --> People[Who lived here?]
  People --> Count[How many floors?]
  People -->|Already gave the floor count| Rooms[Rooms on this floor]
  Count --> Rooms
  Rooms -->|One room without a position| Side[Which side?]
  Side --> More{Another floor?}
  Rooms --> More
  More -->|Yes| Rooms
  More -->|No| Outside[Courtyard or terrace]
  Outside --> Preview[Inspect 3D and floor plan]
  Rooms -->|Preview now| Preview
  Start -->|Skip interview| One[Describe in one go]
  One --> Preview
  Preview -->|Keep or share and approve| Saved[Saved home]
  Saved --> Ask[Type or dictate in the Mithu bar]
  Ask --> Review[Review room, objects and editable story]
  Review -->|Edit request| Ask
  Review -->|Deny| Ask
  Review -->|Approve| Verify[Verify saved object]
  Verify -->|With a story| Attach[Attach one copy per confirmed object ID]
  Attach -->|Lost acknowledgement| Retry[Retry same story request]
  Retry --> Attach
```

- Ground counts as level 1. The upper floor is level 2. Higher floors with described rooms appear as numbered sections in the plan, 3D view and walk. Select **Floor 3** to inspect the storeroom. These are separate views with no continuous staircase above the upper floor. Skipping a higher floor leaves its rooms unspecified.
- **Go back** revisits a question. The household count guides follow-ups and never creates accounts. Interview state is temporary. Preview a partial home once a room is known. **Skip interview** opens the independent one-shot editor.
- **Talk to Mithu** opens a live voice interview in an empty editable shared room. Check consent and press **Start voice interview**. The AI can ask for missing details while the home redraws beside it, or above it on phones. A location changes the backdrop. A room or supported outdoor detail produces geometry. The preview follows complete answers, so processing takes time. The latest answer supersedes an unfinished request. If service fails, check the labelled local sketch or retry. If a later change fails, the earlier sketch is available for review with a warning.
- **Stop and review** releases the microphone. **Edit summary** lets the speaker correct the setting, household count, rooms on each floor and outdoor features. **Update preview** redraws the corrected sketch on the device. **Review this home** opens the existing draft flow. Sharing and approval are separate explicit decisions. Closing or hiding the tab stops the call. Sarvam may retain call data. Use fictional examples for tests. Kissa replaces processed speech fragments with an in-memory summary. Only the approved layout is stored in the home. The people count and conversational text are temporary.
- The live call uses the browser Voice Agents SDK with a separate committed home agent. Configure the existing voice workspace variables, a distinct server-only `SARVAM_HOME_VOICE_APP_ID`, the Sarvam API key and live shared layouts. The home call is offered for English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. This list describes configured languages. Quality and switching need human checks. The original object interview keeps its own agent.
- The room guide endpoint verifies the caller and room membership. During a call it sends the last compact plan and pending exchanges to Sarvam 105B for structured extraction. The client builds geometry from supported labels. A model cannot write a scene. During a step-by-step interview it sends the current answer and limited context only with consent. Without sharing, typed responses use local matching. **Tap to speak** remains single-answer transcription. The guide stores approved story text without the raw microphone recording.
- **Ask Mithu** can group supported rooms on one floor in a single preview. Use a separate request for another floor. If several rooms match a removal, choose one by floor and side before confirming. Rooms with saved memories remain protected. Name the floor and room if the family owns several similar objects. If the target is unclear, specify more detail. For unsupported changes use the floor plan or manual editor. The model cannot approve a change. Story text proposed by the model must occur verbatim in the request. The person can correct it before approval.
- Higher levels and room-specific keepsakes use readable marker labels and existing section storage. One example is **Floor 3 · Storeroom · Kite**. Saved layout UUIDs identify memories. Approval verifies the exact proposal and returned IDs before a separate story write. If the story write fails after the object is saved, retry in the open dialog. An interrupted layout decision may leave a shared proposal for the family to review. Undoing a layout is independent of deleting a story.
- English and Hindi have dedicated new prompts. Other languages use available translations and English fallback. Consented generated questions request the selected language. Live provider behavior, a real invited account and physical phone input need separate verification.

## What changed

| Area | What a family can do | Implementation |
| --- | --- | --- |
| Sign-in and language | Pick any of the 23 supported interface languages. Keep one choice for the first visit or configure speech and captions separately. Indic labels have more space. | [Entry](components/ui/Entry.tsx), [Welcome](components/ui/Welcome.tsx) |
| Names and listening | Review optional dictated family and place names. Listen reads the current place name with a compatible on-device voice. Changing it stops playback. Missing voices show a notice. | [Name prompts](components/ui/entryPhrase.ts), [playback tests](e2e/place-listen.spec.ts) |
| Invitations and dashboard | Keep invitation context while entering the email code, choose whether to join, use native sharing where supported and return to recent stories, replies or unanswered questions. | [Overview route](app/api/family/overview/route.ts), [highlights](components/ui/FamilyHighlights.tsx) |
| Returning to a saved home | Open **My places** and select the home. **Hear or share a memory** starts expanded for 1–12 confirmed targets. Expand larger lists manually. Choose the named object to see its questions and replies. | [Guide](components/studio/room/Guide.tsx), [return test](e2e/return-visit.spec.ts) |
| Describe a home | Start empty, switch the picture between village and city, type up to 8,000 characters or review a transcript before preview. Permission is required for Sarvam processing. Discarding the draft keeps the words available for correction. | [FamilyPlan](components/studio/room/FamilyPlan.tsx), [local matching](lib/placement/guidedHome.ts) |
| More rooms and objects | Describe counts, floors, supported room types and common object locations. Add rooms later. Select a floor, then use **Find a room** for additional rooms. | [Placement](lib/placement/room.ts), [projection](lib/placement/homeFeatures.ts) |
| Rooms and outdoors | Seven furnished sets cover dining, study, prayer, bath, toilet, storage and washing. A mango tree, hand pump and working well join seven household pieces. The tree has branching limbs, leaf clusters and fruit. | [Model catalogue and Blender scripts](components/scene/models/README.md) |
| Rooftop | Describe a roof terrace on its own or specify wires for drying clothes. Select **Rooftop** to inspect it or start a walk from that level. The roof uses its own view above the living floors. | [Roof and clothesline](components/scene/models/terrace.py), [walk](components/studio/walk/Walk.tsx) |
| Memories and access | Visit a room by name, open a saved object or follow an activity shortcut. Read-only homes offer reload. Existing member checks, approval and undo still apply. | [Room editor](components/studio/room/RoomEditor.tsx), [memory panel](components/memories/MemoryPanel.tsx) |

## Try a second edit

1. Create a place and describe a kitchen downstairs and an upstairs bedroom. Review and keep the preview.
2. Add “Above the upper floor we had a big chhat with wires to dry clothes” or “छत पर कपड़े सुखाने की तार थी”. The spelling “chat” needs physical context so ordinary conversations do not add terraces.
3. Check the clothesline, switch to the upper floor and confirm the bedroom is still there. Keep the changes and reopen the place. Choose **Rooftop** again to walk on the terrace.
4. Add more bedrooms than fit on one floor. Open **Find a room** to visit them by name. Select the desired floor before adding a room.

## Rearrange a floor

1. Open a saved family home or a description preview. Choose **Ground floor**, **Upper floor**, or the numbered floor you want. Choose **Floor plan** above the 3D view.
2. Drag a loose courtyard object or a separate piece of bedroom, kitchen or sitting-room furniture. Move the pointer or finger until the preview is valid and release. An invalid drop leaves the last accepted position unchanged. The selector, zoom and 25 cm arrow buttons also work without dragging.
3. Drag the room name above its walls onto another wing to swap rooms, or onto an empty wing to move. The selector also offers destination buttons. Only rooms visible together on the same floor can swap. A side room and the wider back room use different furniture layouts. Kissa remembers separate adjustments for each shape.
4. Switch back to **3D** or walk through the preview. Discard it to leave the saved home alone. In a shared room choose **Show my family**, review it, then **Yes, keep this**. In browser-only mode choose **Keep changes**. All moves in the preview share one undo step.

The bed keeps its story when its bedroom moves. Furniture stays inside its own room. Some furnished sets, such as the bathroom and storeroom, are single models. Move those rooms by their names. Individual fittings, exterior landmarks and the roof are fixed. The independent public demo retains its own controls.

## Corrections from review

- Repeated room and object requests accumulate within one description. Zero radios adds none. A named room can request an empty wing. Existing occupants keep their place.
- A successful provider response can clear inferred positions. A rooftop no longer replaces successful provider actions. A description cannot remove an upper floor required by a saved room in the walk editor.
- Replacing a dictated place name clears the earlier language hint. Punjabi dictation instructions, the family walk notice, story-dialog focus and plain terrace walking were corrected. The four-marker label is scoped to the standalone studio.

## Boundaries and release checks

- The editor shows up to three wings together. Additional rooms share the same home and history. A rooftop is an outdoor space above the highest living floor. A furnished extra room is one memory target. Duplicate props can use miniature models. Identical names share one count label in the guided view. Selecting a piece shows its position in the group and keeps its own memory target.
- Local matching recognises supported vocabulary. Exact plans and dimensions are not inferred. Some model names and controls use English or Hindi. Device voices and transcription support vary by language.
- Recent activity covers up to 24 memberships and 60 recent records per category. These are dashboard summaries. They do not limit how many rooms can be added to a home.
- [Migration 12](supabase/README.md#larger-homes) replaces two functions. It is already applied on Kissa. It removes both the four-marker and 18-entry limits from shared layouts. A proposed layout must fit within 1 MiB. Existing homes need no conversion. Use the current client for expanded layouts.
- See [architecture](ARCHITECTURE.md#family-home-revision-contract), [test instructions](TESTING.md#guided-family-homes) and the release PR for verification. Real pronunciation and a consenting first-time user's observations remain separate checks.

## Describing objects in everyday language

Open the bathroom in **Hear or share a memory**, close its panel and tell Mithu “यहाँ मग्गा रखो” or “Place the mugga here.” Mithu uses the room you just inspected. If several destinations are possible, choose the one you mean. You can also name it directly. “बाथरूम में बाल्टी और मग्गा रखो” proposes a bucket and a bathing mug together. Look at the proposal and approve or deny it. The two items have separate memory IDs.

A story after “क्योंकि” stays in its original words. In the home interview, an answer like “बाल्टी और मग्गा” can refer back to the bathroom in a question when that bathroom is already on the plan.

The local matcher recognizes the English and Hindi catalogue and selected regional names. Spellings and phrasing vary. Sarvam can interpret additional wording when text sharing is enabled. Review the proposed objects before saving. Dictation still sends audio to Sarvam.

## Walking and changing a room

Choose **Walk through home**, then **Controls** on the right. On a laptop, W and S move forward and back, A and D step sideways, and the arrow keys or mouse drag change where you look. Near an object, press E to interact or L to play or stop its saved memory when available. Escape closes help before leaving the walk. On a phone, tap the floor, drag to look, and use **Interact** or **Listen to memory**. **Visit a room** also takes you directly to an object.

Tell Mithu “In upper floor, I want one bathroom, remove one bedroom and add one bathroom.” You can also ask “Replace the upstairs bedroom with a bathroom” or “ऊपर का बेडरूम हटाकर बाथरूम बना दो”. If several bedrooms match, choose a side. Review which room and furnishings will be removed. **Cancel replacement** keeps the previous layout. **Replace room** saves one revision. Saved memories and questions still block removing their targets. Only direct supported commands can replace rooms.

## Walking from the entrance to the roof

Choose **Walk through home**. Use **Go to floor** to jump straight to a saved level, or take the stairs one level at a time. **Rooftop** appears if you added a terrace or clothesline. **Visit a room** lists the rooms on this floor. On a phone, tap a direction arrow to step or hold it to keep walking. Drag the view to look around. Tap an arrow during an automatic walk to take over.

Try “Add a storeroom behind the kitchen on the ground floor.” Mithu looks for an existing kitchen on that floor. If there are two, choose one. Check the position before approving. Behind means the back wing in this layout. If the back is occupied, the preview identifies another available position. When the current view is full the new room is accessible by name on the same floor. The kitchen and its saved memories stay in place.
