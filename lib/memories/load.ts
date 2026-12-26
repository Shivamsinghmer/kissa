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

export async function readMemories(
  client: MemoryPanelClient,
  roomId: string,
  objectId: string,
): Promise<MemoryLoadResult> {
  try {
    return {
      status: "ready",
      memories: await client.getMemories(roomId, objectId),
    };
  } catch (error) {
    return { status: isMemoryAccessError(error) ? "inaccessible" : "error" };
  }
}
