import { describe, expect, it, vi } from "vitest";
import { KissaError } from "../contracts/rooms";
import { isKitchen, isOpening, preview } from "./room";
import { proposeScene } from "./roomStore";
import {
  commitRoom,
  practicePort,
  privateLayout,
  readRoom,
  type ConfirmedLayout,
} from "./sharedRoom";

const id = "demo-home";
const initial = {
  roomId: id,
  revision: 0,
  objects: [],
  canEdit: true,
  canUndo: false,
  layoutVersion: 1,
} satisfies ConfirmedLayout;

function setup() {
  const data = new Map<string, string>();
  const cache = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  } as unknown as Storage;
  const locks = {
    request: async (_key: string, apply: () => unknown) => apply(),
  } as LockManager;
  const a = practicePort(id, cache, locks),
    b = practicePort(id, cache, locks);
  const start = readRoom(id, initial);
  const draft = proposeScene(start, { type: "add", assets: ["back"] })!;
  const share = () => commitRoom(a, id, start, { type: "share", draft }, true);
  return { a, b, start, draft, share, cache, locks };
}

describe("shared room editor", () => {
  it("approves only its own assistant draft and verifies the new private object IDs", async () => {
    const {a,b,start,draft}=setup();
    const accepted=await commitRoom(a,id,start,{type:"approveDraft",draft},false);
    expect(accepted.objects[0].id).not.toEqual(draft.objects[0].id);
    expect((await b.getScene(id)).objects).toEqual(accepted.objects);
    await expect(commitRoom(b,id,start,{type:"approveDraft",draft},false)).rejects.toMatchObject({code:"stale_revision"});
  });
  it("never accepts another member's competing proposal",async()=>{
    const {a,b,start,draft,share}=setup();
    const other=await share();
    const review=vi.spyOn(b,"reviewProposal");
    await expect(commitRoom(b,id,start,{type:"approveDraft",draft},false)).rejects.toMatchObject({code:"stale_revision"});
    expect(review).not.toHaveBeenCalled();
    expect(readRoom(id,await a.getScene(id)).pending).toEqual(other.pending);
  });
  it("uses UUIDs on the private path and checks the proposal against a separate read", async () => {
    const { a, start, draft } = setup();
    // Substitute the transport only. No Supabase user or database is involved.
    const sent = vi.spyOn(a, "proposeScene");
    const review = await commitRoom(
      a,
      id,
      start,
      { type: "share", draft },
      false,
    );
    const candidate = sent.mock.calls[0][2];
    expect(candidate).toEqual(review.pending?.objects);
    expect(candidate.every((o) => /^[a-f0-9-]{36}$/.test(o.id))).toBe(true);
    expect(review.objects).toEqual([]);
    const accepted = await commitRoom(
      a,
      id,
      review,
      {
        type: "accept",
        id: review.pending!.id,
      },
      false,
    );
    expect(accepted.objects).toEqual(candidate);
    const closed = { ...accepted, canEdit: false };
    const undo = vi.spyOn(a, "undoScene");
    await expect(
      commitRoom(a, id, closed, { type: "undo" }, false),
    ).rejects.toMatchObject({ code: "unavailable" });
    expect(undo).not.toHaveBeenCalled();
  });

  it("preserves server IDs, moved beds and opening geometry after adding another piece", () => {
    const base = preview([], {
      type: "add",
      assets: ["left", "charpai", "charpai"],
    })!;
    const kitchen = preview(base, {
      type: "opening",
      wallId: "left-1",
      kind: "kitchen",
    })!;
    const layout = privateLayout([], kitchen);
    const second = layout.filter((o) => o.asset === "charpai")[1];
    const moved = preview(layout, {
      type: "move",
      id: second.id,
      x: 1,
      z: 1,
      rotation: Math.PI / 2,
    })!;
    const added = preview(moved, { type: "add", assets: ["radio"] })!;
    const persisted = privateLayout(layout, added);
    const saved = readRoom(id, { ...initial, objects: persisted });
    expect(saved.objects).toHaveLength(layout.length + 1);
    expect(saved.objects.find((o) => o.id === second.id)).toMatchObject({
      x: 1,
      z: 1,
      rotation: Math.PI / 2,
    });
    const door = saved.objects.find(isOpening)!;
    expect(door).toEqual(layout.find(isOpening));
    expect(isKitchen(door)).toBe(true);
    expect(door.wallId).toBe(layout.find((o) => o.asset === "left")!.id);
  });

  it("keeps legacy and unversioned geometry read-only and rejects corrupt or foreign snapshots", async () => {
    const { a, draft } = setup();
    const legacy = readRoom(id, { roomId: id, revision: 2, objects: [] });
    const send = vi.spyOn(a, "proposeScene");
    await expect(
      commitRoom(a, id, legacy, { type: "share", draft }, false),
    ).rejects.toMatchObject({ code: "unavailable" });
    expect(send).not.toHaveBeenCalled();
    expect(
      readRoom(id, { roomId: id, revision: 2, objects: draft.objects }).canEdit,
    ).toBe(false);
    expect(() => readRoom("other", initial)).toThrow(/Wrong room/);
    expect(() =>
      readRoom(id, {
        ...initial,
        objects: [draft.objects[0], draft.objects[0]],
      }),
    ).toThrow();
    expect(() =>
      readRoom(id, {
        ...initial,
        objects: [{ id: "x", asset: "floor", x: 0, z: 0, rotation: 0 }],
      }),
    ).toThrow();
  });

  it("discards without a revision, rejects replay and restores the actual previous layout on undo", async () => {
    const { a, b, share } = setup();
    const first = await share();
    const oldId = first.pending!.id;
    const discarded = await commitRoom(
      b,
      id,
      first,
      { type: "discard", id: oldId },
      true,
    );
    expect(discarded).toMatchObject({ revision: 0, objects: [] });
    const second = await share();
    await expect(b.reviewProposal(id, oldId, "accept")).rejects.toMatchObject({
      code: "stale_revision",
    });
    const kept = await commitRoom(
      b,
      id,
      second,
      { type: "accept", id: second.pending!.id },
      true,
    );
    expect(kept.objects.filter((o) => o.asset === "back")).toHaveLength(1);
    expect(await a.getScene(id)).toMatchObject({
      revision: 1,
      objects: kept.objects,
    });
    const restored = await commitRoom(a, id, kept, { type: "undo" }, true);
    expect(restored).toMatchObject({
      revision: 2,
      objects: [],
      canUndo: false,
    });
    expect(await b.getScene(id)).toMatchObject({ revision: 2, objects: [] });
  });

  it("handles two reviewers racing with a single accepted revision", async () => {
    const { a, b, share } = setup();
    const { pending } = await share();
    const results = await Promise.allSettled(
      [a, b].map((c) => c.reviewProposal(id, pending!.id, "accept")),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await b.getScene(id)).revision).toBe(1);
    await expect(share()).rejects.toMatchObject({ code: "stale_revision" });
  });

  it("leaves a failed approval pending and reconciles a lost reply without submitting twice", async () => {
    const { a, b, share, cache } = setup();
    const current = await share();
    const action = { type: "accept", id: current.pending!.id } as const;
    vi.spyOn(cache, "setItem").mockImplementationOnce(() => {
      throw Error("write interrupted");
    });
    await expect(commitRoom(b, id, current, action, true)).rejects.toThrow(
      /interrupted/,
    );
    expect(readRoom(id, await a.getScene(id))).toEqual(current);
    vi.spyOn(b, "getScene").mockRejectedValueOnce(
      new KissaError("network", "offline"),
    );
    await expect(
      commitRoom(b, id, current, action, true),
    ).rejects.toMatchObject({ code: "network" });
    expect(await a.getScene(id)).toMatchObject({
      revision: 1,
      objects: current.pending!.objects,
    });
    await expect(
      commitRoom(b, id, current, action, true),
    ).rejects.toMatchObject({ code: "stale_revision" });
    expect((await a.getScene(id)).revision).toBe(1);
  });

  it("rejects an undo read that differs from both the receipt and prior layout", async () => {
    const { a, share } = setup();
    const current = await share();
    const kept = await commitRoom(a, id, current, { type: "accept", id: current.pending!.id }, true);
    const floor = kept.objects.filter((o) => o.asset === "floor");
    expect(floor).toHaveLength(1);
    vi.spyOn(a, "getScene").mockResolvedValueOnce({
      ...initial, revision: 2, objects: floor,
    });
    await expect(commitRoom(a, id, kept, { type: "undo" }, true))
      .rejects.toMatchObject({ code: "unavailable" });
  });

  it("refuses a revision-only acceptance or undo and never stores private rooms locally", async () => {
    const { a, b, share, cache, locks } = setup();
    expect(() => practicePort(crypto.randomUUID(), cache, locks)).toThrow(
      /Unknown practice/,
    );
    const current = await share();
    vi.spyOn(a, "getScene").mockResolvedValueOnce({ ...initial, revision: 1 });
    await expect(
      commitRoom(
        a,
        id,
        current,
        { type: "accept", id: current.pending!.id },
        true,
      ),
    ).rejects.toMatchObject({ code: "unavailable" });
    const kept = readRoom(id, await b.getScene(id));
    vi.spyOn(b, "getScene").mockResolvedValueOnce({
      ...initial,
      revision: 2,
      objects: kept.objects,
    });
    await expect(
      commitRoom(b, id, kept, { type: "undo" }, true),
    ).rejects.toMatchObject({ code: "unavailable" });
  });
});
