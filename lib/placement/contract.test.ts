import { expect, it } from "vitest";
import {
  sceneChangeSchema,
  sceneObjectsSchema,
  type SceneChange,
  type SceneObject,
} from "../contracts/scene";

const wall: SceneObject = {
  id: "back-1",
  asset: "back",
  x: 0,
  z: -3,
  rotation: 0,
  size: [8, 2, 0.16],
};
const door: SceneObject = {
  id: "door-1",
  asset: "door",
  wallId: wall.id,
  offset: 4,
  x: 0,
  z: -3,
  rotation: 0,
  size: [1, 2, 0.16],
};
const changes: SceneChange[] = [
  { type: "ADD_OBJECT", object: wall },
  { type: "MOVE_OBJECT", id: "bed-2", x: -2, z: 0.25 },
  { type: "ROTATE_OBJECT", id: "bed-2", rotation: Math.PI / 2 },
  { type: "RESIZE_OBJECT", id: wall.id, size: [6, 2, 0.16] },
  { type: "ATTACH_OPENING", object: door },
];
it.each(changes)("validates $type in Node", (change) => {
  expect(sceneChangeSchema.parse(change)).toEqual(change);
});
it("rejects invalid dimensions, coordinates, extra fields and invalid opening references", () => {
  for (const change of [
    { ...changes[0], object: door },
    { ...changes[1], x: 12.25 },
    { ...changes[1], id: "" },
    { ...changes[2], rotation: Infinity },
    { ...changes[3], size: [0, 2, 3] },
    { ...changes[4], object: { ...door, wallId: undefined } },
    { ...changes[4], object: { ...door, wallId: door.id } },
    { ...changes[4], object: { ...door, offset: -0.25 } },
    { ...changes[4], object: { ...door, offset: 24.25 } },
    { ...changes[0], force: true },
    { type: "DELETE" },
  ])
    expect(sceneChangeSchema.safeParse(change).success).toBe(false);
});
it("checks unique IDs, parent type and opening bounds independently of array order", () => {
  expect(sceneObjectsSchema.parse([door, wall])).toEqual([door, wall]);
  // Offsets start at one end of a wall, coordinates at the scene centre.
  const longWall = { ...wall, size: [24, 2, 0.16] };
  const opening = { ...door, x: 6, offset: 18 };
  expect(sceneObjectsSchema.parse([opening, longWall])).toEqual([
    opening,
    longWall,
  ]);
  for (const invalid of [
    [wall, wall],
    [door],
    [door, { ...wall, asset: "floor" }],
    [wall, { ...door, offset: 7.75 }],
  ])
    expect(sceneObjectsSchema.safeParse(invalid).success).toBe(false);
});

it("rejects non-wall parents and checks projected opening widths on side walls", () => {
  const invalid = { ...door, offset: 0, size: [Number.MIN_VALUE, 1, 0.1] };
  expect(sceneObjectsSchema.safeParse([{ ...wall, asset: "floor" }, invalid]).success).toBe(false);
  const side = { ...wall, asset: "left", size: [0.16, 2, 6] };
  for (const opening of [
    { ...door, size: [0.16, 2, 1] },
    { ...door, rotation: Math.PI / 2 },
  ]) {
    expect(sceneObjectsSchema.safeParse([side, { ...opening, offset: 0.2 }]).success).toBe(false);
    expect(sceneObjectsSchema.safeParse([side, { ...opening, offset: 0.5 }]).success).toBe(true);
  }
});
