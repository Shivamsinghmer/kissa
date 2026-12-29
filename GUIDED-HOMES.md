# Guided family homes

This release combines [family entry](team/ANSHIKA.md) and [private home editing](team/SHIVAM.md). Use the [walkthrough](FLOW.md#guided-private-homes) for a first visit. The public demo and the signed-in editor have different storage and controls.

## What changed

| Area | What a family can do | Implementation |
| --- | --- | --- |
| Sign-in and language | Pick any of the 23 supported interface languages. Keep one choice for the first visit or configure speech and captions separately. Indic labels have more space. | [Entry](components/ui/Entry.tsx), [Welcome](components/ui/Welcome.tsx) |
| Names and listening | Review optional dictated family and place names. Listen reads the current place name with a compatible on-device voice. Changing it stops playback. Missing voices show a notice. | [Name prompts](components/ui/entryPhrase.ts), [playback tests](e2e/place-listen.spec.ts) |
| Invitations and dashboard | Keep invitation context while entering the email code, choose whether to join, use native sharing where supported and return to recent stories, replies or unanswered questions. | [Overview route](app/api/family/overview/route.ts), [highlights](components/ui/FamilyHighlights.tsx) |
| Returning to a saved home | Open **My places** and select the home. **Hear or share a memory** starts expanded for 1–12 confirmed targets. Expand larger lists manually. Choose the named object to see its questions and replies. | [Guide](components/studio/room/Guide.tsx), [return test](e2e/return-visit.spec.ts) |
| Describe a home | Start empty, switch the picture between village and city, type up to 8,000 characters or review a transcript before preview. Permission is required for Sarvam processing. Discarding the draft keeps the words available for correction. | [FamilyPlan](components/studio/room/FamilyPlan.tsx), [local matching](lib/placement/guidedHome.ts) |
| More rooms and objects | Describe counts, floors, supported room types and common object locations. Add rooms later. Switch sections without losing the IDs that connect memories. | [Placement](lib/placement/room.ts), [projection](lib/placement/homeFeatures.ts) |
| Rooms and outdoors | Seven furnished sets cover dining, study, prayer, bath, toilet, storage and washing. A mango tree, hand pump and working well join seven household pieces. The tree has branching limbs, leaf clusters and fruit. | [Model catalogue and Blender scripts](components/scene/models/README.md) |
| Rooftop | Describe a roof terrace on its own or specify wires for drying clothes. Select **Rooftop** to inspect it or start a walk from that level. The roof uses its own view above the living floors. | [Roof and clothesline](components/scene/models/terrace.py), [walk](components/studio/walk/Walk.tsx) |
| Memories and access | Visit a room by name, open a saved object or follow an activity shortcut. Read-only homes offer reload. Existing member checks, approval and undo still apply. | [Room editor](components/studio/room/RoomEditor.tsx), [memory panel](components/memories/MemoryPanel.tsx) |

## Try a second edit

1. Create a place and describe a kitchen downstairs and an upstairs bedroom. Review and keep the preview.
2. Add “Above the upper floor we had a big chhat with wires to dry clothes” or “छत पर कपड़े सुखाने की तार थी”. The spelling “chat” needs physical context so ordinary conversations do not add terraces.
3. Check the clothesline, switch to the upper floor and confirm the bedroom is still there. Keep the changes and reopen the place. Choose **Rooftop** again to walk on the terrace.
4. Add more bedrooms than fit on one floor. Change **Home section** to visit them. Select the desired floor before adding a room.

## Rearrange a floor

1. Open a saved family home or a description preview. Choose a section, then **Ground floor** or **Upper floor**. Choose **Floor plan** above the 3D view.
2. Drag a loose courtyard object or a separate piece of bedroom, kitchen or sitting-room furniture. Move the pointer or finger until the preview is valid and release. An invalid drop leaves the last accepted position unchanged. The selector, zoom and 25 cm arrow buttons also work without dragging.
3. Drag the room name above its walls onto another wing to swap rooms, or onto an empty wing to move. The selector also offers destination buttons. Only rooms on the same floor of the current section can swap. A side room and the wider back room use different furniture layouts. Kissa remembers separate adjustments for each shape.
4. Switch back to **3D** or walk through the preview. Discard it to leave the saved home alone. In a shared room choose **Show my family**, review it, then **Yes, keep this**. In browser-only mode choose **Keep changes**. All moves in the preview share one undo step.

The bed keeps its story when its bedroom moves. Furniture stays inside its own room. Some furnished sets, such as the bathroom and storeroom, are single models. Move those rooms by their names. Individual fittings, exterior landmarks and the roof are fixed. The independent public demo retains its own controls.

## Corrections from review

- Repeated room and object requests accumulate within one description. Zero radios adds none. A named room can request an empty wing. Existing occupants keep their place.
- A successful provider response can clear inferred positions. A rooftop no longer replaces successful provider actions. A description cannot remove an upper floor required by a saved room in the walk editor.
- Replacing a dictated place name clears the earlier language hint. Punjabi dictation instructions, the family walk notice, story-dialog focus and plain terrace walking were corrected. The four-marker label is scoped to the standalone studio.

## Boundaries and release checks

- A section contains up to three wings per living floor, a ground and optional upper floor. A roof is an outdoor space. Extra sections share the saved home and its history. A furnished extra room is one memory target. Duplicate props can use miniature models. Identical names share one count label in the guided view. Selecting a piece shows its position in the group and keeps its own memory target.
- Local matching recognises supported vocabulary. Exact plans and dimensions are not inferred. Some model names and controls use English or Hindi. Device voices and transcription support vary by language.
- Recent activity covers up to 24 memberships and 60 recent records per category. These are dashboard summaries. They do not limit how many rooms can be added to a home.
- [Migration 12](supabase/README.md#larger-homes) replaces two functions. It is already applied on Kissa. It removes both the four-marker and 18-entry limits from shared layouts. A proposed layout must fit within 1 MiB. Existing homes need no conversion. Use the current client for expanded layouts.
- See [architecture](ARCHITECTURE.md#family-home-revision-contract), [test instructions](TESTING.md#guided-family-homes) and the release PR for verification. Real pronunciation and a consenting first-time user's observations remain separate checks.
