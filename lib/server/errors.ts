/**
 * One place that turns a database refusal into an HTTP answer with a stable
 * code, so a screen can tell "you may not" from "it moved" from "try again".
 */
import { KissaError, type ErrorCode } from "../contracts/rooms";

type Mapped = { code: ErrorCode; status: number; message: string };

const MESSAGES: Record<string, Mapped> = {
  unauthenticated: { code: "unauthenticated", status: 401, message: "Sign in to continue." },
  denied: { code: "denied", status: 403, message: "You do not have access to this room." },
  room_has_memories: { code: "invalid", status: 409, message: "room_has_memories" },
  room_not_found: { code: "not_found", status: 404, message: "That room does not exist." },
  proposal_not_found: { code: "not_found", status: 404, message: "That proposal does not exist." },
  invite_not_found: { code: "not_found", status: 404, message: "That invitation does not exist." },
  story_not_found: { code: "not_found", status: 404, message: "That memory does not exist." },
  question_not_found: { code: "not_found", status: 404, message: "That question does not exist." },
  object_not_found: { code: "not_found", status: 404, message: "That object is not in this room." },
  invite_used: { code: "invite_used", status: 409, message: "That invitation was already used." },
  invite_expired: { code: "invite_expired", status: 410, message: "That invitation has expired." },
  stale_revision: {
    code: "stale_revision",
    status: 409,
    message: "The room moved on. Reload before trying again.",
  },
};

const STATUS: Record<string, number> = {
  unauthenticated: 401,
  denied: 403,
  not_found: 404,
  invite_expired: 410,
  invite_used: 409,
  stale_revision: 409,
  invalid: 400,
  unavailable: 503,
  network: 502,
};

export function toResponse(error: unknown) {
  if (error instanceof KissaError)
    return Response.json(
      { error: error.code, message: error.message },
      { status: STATUS[error.code] ?? 400 },
    );

  const raw = error as { message?: string; code?: string };
  const text = raw?.message ?? "";
  for (const key of Object.keys(MESSAGES)) {
    if (text.includes(key)) {
      const mapped = MESSAGES[key];
      return Response.json(
        { error: mapped.code, message: mapped.message },
        { status: mapped.status },
      );
    }
  }
  if (raw?.code === "28000")
    return Response.json(
      { error: "unauthenticated", message: MESSAGES.unauthenticated.message },
      { status: 401 },
    );
  if (raw?.code === "42501")
    return Response.json(
      { error: "denied", message: MESSAGES.denied.message },
      { status: 403 },
    );
  if (raw?.code === "22023")
    return Response.json(
      { error: "invalid", message: text || "That input is not valid." },
      { status: 400 },
    );
  return Response.json(
    { error: "network", message: "Could not reach the database." },
    { status: 502 },
  );
}
