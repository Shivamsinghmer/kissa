import type {
  MemoryPanelClient,
  ObjectMemories,
} from "./types";
import { isKissaError } from "../contracts/rooms";

export type MemoryLoadResult =
  | { status: "ready"; memories: ObjectMemories }
  | { status: "inaccessible" }
  | { status: "error" };

export function isMemoryAccessError(error: unknown) {
  return isKissaError(error, "denied") || isKissaError(error, "unauthenticated");
}

// Give each read its own controller. Even a client waiting on a session or
// ignoring cancellation must release the panel before the next poll.
export async function readMemories(
  client: MemoryPanelClient,
  roomId: string,
  objectId: string,
  controller = new AbortController(),
): Promise<MemoryLoadResult> {
  const { signal } = controller;
  if (signal.aborted) return { status: "error" };
  const timeout = setTimeout(() => controller.abort(), 12_000);
  const cancelled = new Promise<null>((resolve) => {
    signal.addEventListener("abort", () => resolve(null), { once: true });
  });
  try {
    const memories = await Promise.race([
      client.getMemories(roomId, objectId, signal),
      cancelled,
    ]);
    return memories ? { status: "ready", memories } : { status: "error" };
  } catch (error) {
    return { status: isMemoryAccessError(error) ? "inaccessible" : "error" };
  } finally {
    clearTimeout(timeout);
  }
}
