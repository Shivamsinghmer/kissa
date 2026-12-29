# Kissa house and courtyard models

## Puja room

![Home mandir with brass lamps, bells, flower garlands and a prayer mat](puja-room.jpg)

Choose **Add a room → Puja room** or tell Mithu “There was a mandir on the right.” The altar, lattice panels, offerings, lamps and mat form one movable room and one memory target. The lamps brighten when visiting in the walk. Reduced motion keeps their flames steady. Existing rooms use the same `rooms/puja.glb` path.

Rebuild only this room and its preview from the repository root with Blender 5.3.

```sh
blender -b --factory-startup --python-exit-code 1 -P components/scene/models/everyday.py -- components/scene/models/puja-room.jpg --puja
```

## Roof terrace and clothesline

Run `blender -b --factory-startup --python-exit-code 1 -P components/scene/models/terrace.py` to regenerate two separate GLBs in `public/models/rooms`. The terrace is an eight by six metre tiled deck with a parapet, drain and planters. The clothesline adds two suspended wires with pegs and folded cloth. Both share the same origin. A plain roof has no clothesline. Use **Rooftop** in the saved home to inspect this level.

## Guided homes and everyday objects

![Seven furnished spaces, a mango tree, a hand pump and seven household objects](everyday.jpg)

Describe a dining room, study, puja room, bathroom, toilet, storeroom or wash area. Use “upstairs” before the list for that floor. The guided view and walk use empty wings on the requested floor. Each set has a single memory target. Individual fittings inside a set stay together. The kitchen, bedroom and sitting room retain their existing individual targets.

![Sandstone well with a wooden frame, pulley, rope and bucket](kuan.jpg)

“Water well”, “kuan” and “कुआँ” place the well outside. Visiting it in the walk raises the pail. Mango trees and wells stay on the ground level. The hand pump has its own placement slot and lever. The seven loose pieces in **Everyday essentials** use the same miniature stands as the other household objects.

![Mango tree with arching leaf clusters, a ridged trunk and ripening fruit](mango.jpg)

Each extra room, tree, well or loose object gets a stable marker ID in a saved home. Repeated pieces can be added from the room editor. Each section has up to three wings on each of two floors. When a floor or courtyard runs out of space, the editor allocates another section. Storage groups stay internal. Use **Find a room** to reach additional rooms and **Add a room** for another furnished space. The guided view and walk project marker IDs into that section. The manual floor editor shows the original marker anchors. Model names are matched in English or Hindi. See [migration 12](../../../supabase/README.md) for shared homes.

Regenerate all 17 GLBs in Blender 5.3 from the repository root with the first command. The remaining commands also regenerate the review images.

```sh
blender -b --factory-startup --python-exit-code 1 -P components/scene/models/everyday.py
blender -b --factory-startup --python-exit-code 1 -P components/scene/models/everyday.py -- components/scene/models/everyday.jpg
blender -b --factory-startup --python-exit-code 1 -P components/scene/models/everyday.py -- components/scene/models/kuan.jpg --well
blender -b --factory-startup --python-exit-code 1 -P components/scene/models/everyday.py -- components/scene/models/mango.jpg --mango
```

## Household objects and childhood games

In the demo, open **Add objects**. In the room editor, open **Add to room**. Scroll past the original furnishings, choose an object, then keep or discard the preview. In the demo, **View up close** tilts down towards the object. In a room, choose the saved object to add a memory.

![Blender render of the 42 household models, with six childhood games in the last row](household.jpg)

The rows match the picker, left to right. The sheet scales each object for inspection.

| Group | Models |
| --- | --- |
| Cookware | Pressure cooker, kadai, roti tawa, masala dabba, chakla belan, sil batta |
| Serving | Tiffin carrier, idli stand, thali, filter coffee, chai kettle, pickle jar |
| Kitchen | Mixer grinder, hamam dasta, steel water filter, sabzi tokri, clay chulha, dish rack |
| Festivals and prayer | Diya, puja thali, brass ghanti, kalash, flower urli, kuthuvilakku |
| At home | Sewing machine, table fan, charcoal iron, mantel clock, bangle stand, harmonium |
| Music and courtyard | Tabla, dholak, carrom board, clay gullak, woven moorha, hand chakki |
| Childhood games | Badminton rackets and shuttle, cricket bat and ball, kite and firki, football, gilli danda, kanche and pouch |

The games are keepsakes for stories. Each set is one placeable GLB. Only the standalone demo uses four fixed placement sites. Saved homes allocate additional sites automatically. Shared rooms require `markerVersion: 1`. The walk and courtyard renderers resolve the English or Hindi name through the [catalogue](../../../lib/placement/household.ts). Other interface languages use the English names. Exact matches on older named markers also show the model. Keep these names stable when editing translations. The stored ID still anchors memories. An unrecognized label or a failed load leaves the regular marker intact. Shared homes use migration 12 for extra sections.

### Regenerate the 42 models

With Blender 5.3 on PATH, from the repository root, run

```sh
blender -b --factory-startup --python-exit-code 1 --python components/scene/models/household.py -- Kissa-household.blend
```

The generator overwrites `public/models/household/*.glb`, then saves the editable Blender overview and renders this sheet. Omit the final `-- Kissa-household.blend` to generate just the models. Keep the working Blender file outside Git. Each GLB sits on its own ground plane at a local origin. The renderer adds a low wooden stand, so the exports can be reused separately.

## Walk inside the house

Choose **Explore village** or **Explore city** and use **Walk to** to pick a room or an individual object. Tap an object in the scene or face it and press **E**. Use the action button to try it, then answer a memory prompt in English or Hindi. **Escape** closes the conversation. The TV and lamp stay on until switched off or you leave the walk. Other actions reset when their conversation closes. Replies last for the walk.

![Blender study of the kitchen, bedroom and sitting room](interiors.webp)

| Room         | Interactive objects                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kitchen      | Cook roti and watch the pressure cooker steam. Run the tap, pull out the spice cupboard drawer and open the fridge. |
| Bedroom      | Fold the quilt, open both wardrobe doors, light the bedside lamp and find bangles in the dressing table drawer.     |
| Sitting room | Lift the sofa cushion, open the family album, turn on the television and pull a book from the shelf.                |

In **Build house**, change any wing, preview it and keep or discard the layout. Each room is furnished automatically. The [room layouts](../../../lib/placement/home.ts) give each wing its own object IDs, footprints and orientation. The [interior catalogue](../../../lib/placement/interiors.ts) defines names, controls and memory questions for these 12 pieces. They are local to the walk and do not alter the shared courtyard object contract.

### Rebuild the interior collection

Run Blender 5.3 in a separate background process from the project root. Use a fresh file path outside the repository for the native scene. Omit the final `--` and path to build only the GLBs.

```sh
blender --background --factory-startup --python-exit-code 1 --python components/scene/models/interiors.py -- ../Kissa-rooms.blend
```

[interiors.py](interiors.py) uses [profiles.py](profiles.py) to build 12 individual GLBs with vertex colours and distinct moving parts. Keep the part names and pivots in sync with [RoomAction.tsx](../RoomAction.tsx). The optional Blender file has three display rooms, a camera and lighting. Press F12 to render. Rebuilding overwrites the exported models, so keep any manual edits in separate files.

## Furnish the courtyard

Open the studio and choose **Add objects → Furnished courtyard → Keep changes**. Select an object, then use **View up close** and orbit to inspect the details. Press the same control again or reset the camera to return. Try “मटका, तुलसी, हैंडपंप, संदूक” in the offline demo.

## Source and use

The courtyard recipes and Blender sources in this folder are the provenance for the project assets. The repository includes the SIL Open Font License 1.1 for [DM Sans](../../../app/fonts/dm-sans-LICENSE.txt) and [Fraunces](../../../app/fonts/fraunces-LICENSE.txt). These font licences do not grant a separate licence for the models. No external model or texture references were found in the 66 shipped GLBs.

Run `npx vitest run lib/placement/modelBounds.test.ts` to compare transformed rest-pose bounds with the courtyard and interior catalogues. The floor top is at zero. The other models start within 2.5 cm of the ground. The 8 × 2 × 0.16 m wall also supplies the rotated side walls. Nominal envelopes include space for details such as appliance handles. The neem spans about 4.33 × 5.04 × 4.16 m including leaves. Do not use its canopy as a solid floor obstacle.

The 12 courtyard GLBs and 12 house GLBs are in [public/models](../../../public/models). These files use metres, Y up and ground-level pivots. The floor surface sits at Y = 0. Each file contains its geometry, materials and textures. No third-party model, texture pack, remote decoder or Blender installation is required. The tuning scale uses system-rendered text baked into the image. The leaves use double-sided cutout cards. Repeated pieces share geometry and textures in the studio.

| GLB     | Details                                                                                             |
| ------- | --------------------------------------------------------------------------------------------------- |
| charpai | Turned sheesham frame, jute lashings, geometric twill and tension cords                             |
| radio   | Walnut case, speaker cloth, AM scale, switches and tuning knobs                                     |
| neem    | Bark, branching canopy and compound leaf sprays                                                     |
| tulsi   | Painted masonry planter, soil and basil foliage                                                     |
| matka   | Earthen water pot on a low wooden stand with brass lid and lota                                     |
| pump    | Hand pump with handle, spout, concrete pad and zinc bucket                                          |
| trunk   | Indigo chest with metal straps, handles, rivets and lock                                            |
| chair   | Fan back, woven cane seat, wrapped joints and turned wooden legs                                    |
| lantern | Emerald enamel, glass chimney, wire cage and a glowing wick. Interacting adds warm light.           |
| tea     | Brass kettle with a curved spout, two indigo-striped cups of chai and a copper tray                 |
| floor   | Sandstone tiles on a raised courtyard base                                                          |
| wall    | Limewash with terracotta skirting and coping. Rotate and shorten the same mesh for both side walls. |

### Editing the three Blender courtyard models

![Blender render of the cane chair, chai set and lantern](heirlooms.webp)

In a separate background process, run the following from the project root with Blender 5.3 on your PATH. The final path is an example. Choose a new filename to preserve previous edits.

```sh
blender --background --factory-startup --python-exit-code 1 --python components/scene/models/heirlooms.py -- ./Kissa-heirlooms.blend
```

[heirlooms.py](heirlooms.py) rebuilds `chair.glb`, `lantern.glb` and `tea.glb`. Omit the final `--` and filename for GLBs only. The optional Blender file adds a studio floor, lights and a camera after the exports. Press F12 to render. Each prop has a named parent with meshes grouped by material. Change the script to make geometry changes reproducible. Save manual edits separately because rebuilding overwrites the GLBs.

To try them together, enter “कुर्सी, लालटेन, चाय” in the local demo, keep the preview, then explore the village and approach an object to read its questions.

### Editing the other nine courtyard models

Run `node components/scene/models/build.mjs` from the project root after `npm ci` on Node 24. The build uses Three.js and the Sharp package installed with Next. It overwrites the nine generated files. Edit the source recipes or keep hand-edited GLBs under separate filenames to avoid losing changes. For manual edits, import a GLB into Blender using **File → Import → glTF 2.0**, keep the origin and scale, and export a binary glTF.

- `mesh.mjs` combines geometry by finish and packs buffers into GLBs.
- `finish.mjs` produces the wood, clay and cloth textures with normal maps.
- `courtyard.mjs`, `garden.mjs` and `furniture.mjs` define the individual models.
- [Artifact](../Artifact.tsx) loads assets locally. Simpler fallback shapes remain available while loading or if a file fails.
- [Catalogue](../../../lib/catalogue.ts) stores nominal dimensions. [Demo placement](../../../lib/placement/demo.ts) stores starting positions. The canopy can overhang furniture. The demo keeps movement controls on the beds.

Run `npm run verify` after rebuilding. Set `KISSA_CAPTURE_MODELS=1` during verification for Chrome screenshots under `test-results`. Check all 66 files with the Khronos glTF Validator if changing the binary writer. No database changes are required for the offline demo.
