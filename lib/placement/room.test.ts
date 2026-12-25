import { describe, it, expect } from "vitest";
import { preview, isOpening, readLegacy, type Edit } from "./room";
import { roomStore, proposeScene } from "./roomStore";
import { place } from "./demo";
const start: Edit = {
  type: "add",
  assets: ["back", "left", "right", "neem", "charpai", "charpai", "radio"],
};
const base = preview([], start)!;
describe("room plans", () => {
  it("preserves IDs while clamping and anchoring the floor, walls and openings", () => {
    const kitchen = preview(base, {
      type: "opening",
      kind: "kitchen",
      wallId: "left-1",
    })!;
    const next = preview(kitchen, { type: "resize", width: 40, depth: 9.41 })!;
    expect(next.find((o) => o.asset === "floor")?.size).toEqual([
      24, 0.15, 9.5,
    ]);
    expect(next.find((o) => o.asset === "back")).toMatchObject({
      z: -4.75,
      size: [24, 2, 0.16],
    });
    expect(next.find(isOpening)).toMatchObject({
      id: "kitchen-left-1",
      asset: "door",
      x: -12,
      offset: 4.75,
    });
    expect(kitchen.find(isOpening)?.x).toBe(-4);
    expect(
      preview(base, { type: "opening", kind: "window", wallId: "bed-1" }),
    ).toBeNull();
    expect(preview(base, { type: "resize", width: 4, depth: 4 })).toBeNull();
  });
  it("snaps positions, accounts for rotated footprints and keeps door thresholds clear", () => {
    const move: Edit = {
      type: "move",
      id: "bed-2",
      x: 0.61,
      z: 1.7,
      rotation: Math.PI / 2,
    };
    expect(preview(base, move)?.find((o) => o.id === "bed-2")).toMatchObject({
      x: 0.5,
      z: 1.75,
      rotation: Math.PI / 2,
    });
    expect(preview(base, { ...move, x: -1.5, z: 0 })).toBeNull();
    expect(preview(base, { ...move, z: 2.25 })).toBeNull();
    const byWall = preview(base, { ...move, x: 3.25, z: 0 })!;
    expect(
      preview(byWall, { type: "opening", kind: "door", wallId: "right-1" }),
    ).toBeNull();
    expect(
      preview(byWall, { type: "opening", kind: "window", wallId: "right-1" }),
    ).toBeTruthy();
  });
  it("retains original live identities without displaying unsupported assets", () => {
    const room = {
      roomId: "example",
      revision: 3,
      objects: place(["charpai", "charpai"]).map((o, i) => ({
        ...o,
        id: "saved-" + i,
      })),
    };
    expect(readLegacy(room).map((o) => o.id)).toEqual(["saved-0", "saved-1"]);
    expect(() =>
      readLegacy({
        ...room,
        objects: [{ ...room.objects[0], asset: "unsupported" }],
      }),
    ).toThrow();
  });
  it("preserves the last confirmed revision after discard, interrupted approval and stale undo", () => {
    let data: string | null = null,
      blocked = true;
    const store = roomStore({
      getItem: () => data,
      setItem: (_, value) => {
        if (blocked) throw Error("quota");
        data = value;
      },
    });
    const empty = store.getScene(),
      draft = proposeScene(empty, start)!;
    expect(store.reviewProposal(draft, "discard")).toEqual(empty);
    expect(() => store.reviewProposal(draft, "accept")).toThrow("quota");
    expect(store.getScene()).toEqual(empty);
    blocked = false;
    const kept = store.reviewProposal(draft, "accept");
    expect(kept.objects).toHaveLength(8);
    expect(() => store.reviewProposal(draft, "accept")).toThrow("Refresh");
    expect(() => store.undoScene(0)).toThrow("Refresh");
    expect(store.undoScene(1)).toEqual({ ...empty, revision: 2 });
  });
});

it("places furniture within a resized floor without moving existing pieces", () => {
  const floor = preview([], { type: "add", assets: ["floor"] })!;
  const small = preview(floor, { type: "resize", width: 4, depth: 4 })!;
  const next = preview(small, { type: "add", assets: ["charpai"] })!;
  expect(next.find(o => o.id === "bed-1")).toBeDefined();
  const more = preview(next, { type: "add", assets: ["radio"] })!;
  expect(more.find(o => o.id === "bed-1")).toEqual(next.find(o => o.id === "bed-1"));
  expect(small).toHaveLength(1);
});
