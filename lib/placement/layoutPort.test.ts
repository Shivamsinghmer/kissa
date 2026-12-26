import { describe, expect, it } from "vitest";
import { isKissaError } from "../contracts/rooms";
import { legacyLayout, parseLayout, parseProposal } from "./layoutPort";

const floor = {
  id: "a1111111-1111-4111-8111-111111111111",
  asset: "floor",
  x: 0,
  z: 0,
  rotation: 0,
  size: [8, 0.1, 6],
};
const chair = {
  id: "d1111111-1111-4111-8111-111111111111",
  asset: "chair",
  x: 1,
  z: 1,
  rotation: 0,
  size: [1, 1, 1],
};
const room = {
  roomId: "r1",
  layoutVersion: 1,
  revision: 2,
  objects: [floor, chair],
  pending: null,
  canEdit: true,
  canUndo: false,
};

describe("layout port", () => {
  it("accepts a complete layout and carries the versioned fields", () => {
    const parsed = parseLayout(room);
    expect(parsed.revision).toBe(2);
    expect(parsed.objects).toHaveLength(2);
    expect(parsed.canEdit).toBe(true);
  });

  it("refuses a response the editor could not open, at the boundary", () => {
    const { canUndo: _dropped, ...withoutCanUndo } = room;
    const error = (() => {
      try {
        parseLayout(withoutCanUndo);
      } catch (e) {
        return e;
      }
    })();
    expect(isKissaError(error, "invalid")).toBe(true);
  });

  it("refuses furniture that does not fit rather than trusting the server", () => {
    const outside = { ...room, objects: [floor, { ...chair, x: 12 }] };
    expect(() => parseLayout(outside)).toThrow();
  });

  it("tells a legacy room from a versioned one", () => {
    const old = { roomId: "r1", revision: 1, legacy: ["floor", "charpai"] };
    expect(legacyLayout(old)?.revision).toBe(1);
    expect(legacyLayout(room)).toBeNull();
    expect(
      isKissaError(
        (() => {
          try {
            parseLayout(old);
          } catch (e) {
            return e;
          }
        })(),
        "invalid",
      ),
    ).toBe(true);
  });

  it("builds the v1 proposal only while the preview matches the revision", () => {
    const pending = {
      ...room,
      pending: { id: "p1", baseRevision: 2, objects: [floor, chair] },
    };
    expect(parseProposal("r1", parseLayout(pending))).toMatchObject({
      id: "p1",
      roomId: "r1",
      baseRevision: 2,
      status: "pending",
    });
    const stale = {
      ...room,
      pending: { id: "p1", baseRevision: 1, objects: [floor, chair] },
    };
    expect(() => parseProposal("r1", parseLayout(stale))).toThrow();
    expect(() => parseProposal("r1", parseLayout(room))).toThrow();
  });
});
