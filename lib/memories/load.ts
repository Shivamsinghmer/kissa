import type {
  MemoryPanelClient,
  ObjectMemories,
} from "./types";

export type MemoryLoadResult =
  | { status: "ready"; memories: ObjectMemories }
  | { status: "error" };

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
  } catch {
    return { status: "error" };
  }
}
