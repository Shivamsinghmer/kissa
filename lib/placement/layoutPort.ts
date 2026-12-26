/**
 * The versioned layout response, named in one place.
 *
 * lib/contracts/rooms.ts still describes the v1 asset-only scene: getScene()
 * returns a snapshot and a proposal carries per-object changes. Shivam has not
 * answered whether the versioned layout replaces that, so the client keeps the
 * contract's signatures and every versioned response is parsed here instead of
 * asserted. A wrong shape then stops at the boundary with an `invalid` error
 * rather than surfacing inside the editor as a room that will not open.
 *
 * If he adopts the versioned shape: move `confirmed` into lib/contracts/rooms.ts,
 * have getScene/reviewProposal/undoScene return it, and delete this file.
 * If he keeps v1: the versioned fields stay behind this module and the
 * shared-layout flag stays off.
 */
import { z } from "zod";
import { KissaError, type Proposal } from "../contracts/rooms";
import { confirmed, type ConfirmedLayout } from "./sharedRoom";

const legacy = z.object({
  roomId: z.string(),
  revision: z.number().int().nonnegative(),
  legacy: z.unknown(),
});

/** A room that still holds the asset-name array instead of a layout. */
export function legacyLayout(raw: unknown) {
  const parsed = legacy.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** A complete layout, validated. Throws rather than trusting the response. */
export function parseLayout(raw: unknown): ConfirmedLayout {
  const parsed = confirmed.safeParse(raw);
  if (!parsed.success)
    throw new KissaError("invalid", "The room sent a layout Kissa could not read.");
  return parsed.data;
}

/** The v1 proposal shape, built from the versioned pending preview. */
export function parseProposal(roomId: string, layout: ConfirmedLayout): Proposal {
  const pending = layout.pending;
  if (!pending || pending.baseRevision !== layout.revision)
    throw new KissaError("stale_revision", "Check the room again.");
  return {
    id: pending.id,
    roomId,
    baseRevision: pending.baseRevision,
    changes: pending.objects,
    status: "pending",
  };
}
