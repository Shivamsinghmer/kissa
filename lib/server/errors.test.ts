import { describe, expect, it } from "vitest";
import { KissaError } from "../contracts/rooms";
import { toResponse } from "./errors";

async function body(error: unknown) {
  const response = toResponse(error);
  return { status: response.status, json: (await response.json()) as { error: string } };
}

describe("route errors", () => {
  it("signals protected rooms without exposing database details", async () => {
    expect(await body({code:"22023",message:"room_has_memories",details:"private"})).toEqual({
      status:409, json:{error:"invalid", message:"room_has_memories"},
    });
  });
  it("keeps the code and status of a known refusal", async () => {
    expect(await body(new KissaError("unauthenticated", "no session"))).toMatchObject({
      status: 401,
      json: { error: "unauthenticated" },
    });
    expect(await body(new KissaError("denied", "no"))).toMatchObject({
      status: 403,
      json: { error: "denied" },
    });
    expect(await body(new KissaError("stale_revision", "moved"))).toMatchObject({
      status: 409,
      json: { error: "stale_revision" },
    });
    expect(await body(new KissaError("unavailable", "no env"))).toMatchObject({
      status: 503,
    });
  });

  it("translates the database's own refusals", async () => {
    expect(await body({ message: "invite_expired" })).toMatchObject({
      status: 410,
      json: { error: "invite_expired" },
    });
    expect(await body({ message: "invite_used" })).toMatchObject({
      status: 409,
      json: { error: "invite_used" },
    });
    expect(await body({ message: "denied", code: "42501" })).toMatchObject({
      status: 403,
    });
    expect(await body({ message: "boom", code: "XX000" })).toMatchObject({
      status: 502,
      json: { error: "network" },
    });
  });
});
