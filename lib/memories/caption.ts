import { routeCall } from "../client/kissa";
import type { MemoryCaptionRequest } from "./types";

export const captionMemory: MemoryCaptionRequest = (roomId, content, target) =>
  routeCall("/api/rooms/" + encodeURIComponent(roomId) + "/captions", {
    method: "POST",
    body: { ...content, target },
  });
