# Kissa courtyard models

Open the studio and choose **Add objects → Furnished courtyard → Keep changes**. Select an object, then use **View up close** and orbit to inspect the details. Press the same control again or reset the camera to return. Try “मटका, तुलसी, हैंडपंप, संदूक” in the offline demo.

## Source and use

Kissa's nine original GLBs are in [public/models](../../../public/models). These files use metres, Y up and ground-level pivots. The floor surface sits at Y = 0. Each file contains its geometry, materials and textures. No third-party model, texture pack, remote decoder or Blender installation is required. The tuning scale uses system-rendered text baked into the image. The leaves use double-sided cutout cards. Repeated pieces share geometry and textures in the studio.

| GLB     | Details                                                                                             |
| ------- | --------------------------------------------------------------------------------------------------- |
| charpai | Turned sheesham frame, jute lashings, geometric twill and tension cords                             |
| radio   | Walnut case, speaker cloth, AM scale, switches and tuning knobs                                     |
| neem    | Bark, branching canopy and compound leaf sprays                                                     |
| tulsi   | Painted masonry planter, soil and basil foliage                                                     |
| matka   | Earthen water pot on a low wooden stand with brass lid and lota                                     |
| pump    | Hand pump with handle, spout, concrete pad and zinc bucket                                          |
| trunk   | Indigo chest with metal straps, handles, rivets and lock                                            |
| floor   | Sandstone tiles on a raised courtyard base                                                          |
| wall    | Limewash with terracotta skirting and coping. Rotate and shorten the same mesh for both side walls. |

## Editing

Run `node components/scene/models/build.mjs` from the project root after `npm ci` on Node 24. The build uses Three.js and the Sharp package installed with Next. It overwrites the nine generated files. Edit the source recipes or keep hand-edited GLBs under separate filenames to avoid losing changes. For manual edits, import a GLB into Blender using **File → Import → glTF 2.0**, keep the origin and scale, and export a binary glTF.

- `mesh.mjs` combines geometry by finish and packs buffers into GLBs.
- `finish.mjs` produces the wood, clay and cloth textures with normal maps.
- `courtyard.mjs`, `garden.mjs` and `furniture.mjs` define the individual models.
- [Artifact](../Artifact.tsx) loads assets locally. Simpler fallback shapes remain available while loading or if a file fails.
- [Catalogue](../../../lib/catalogue.ts) stores nominal dimensions. [Demo placement](../../../lib/placement/demo.ts) stores starting positions. The canopy can overhang furniture. The demo keeps movement controls on the beds.

Run `npm run verify` after rebuilding. Set `KISSA_CAPTURE_MODELS=1` during verification for Chrome screenshots under `test-results`. Confirm the nine files with the Khronos glTF Validator if changing the binary writer. No database changes are required for the offline demo.
