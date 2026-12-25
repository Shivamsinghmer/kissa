import { afterEach, expect, it, vi } from "vitest";
import { followUp } from "../../components/studio/walk/guide";

vi.mock("../server/session", () => ({
  verifyCallerToken: async (token: string) => {
    if (token !== "valid") throw Error("Invalid session");
    return { userId: "demo" };
  },
}));

const request = {
  hi: true,
  asset: "flowers" as const,
  turns: [{ question: "Which flowers?", reply: "Jasmine." }],
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("keeps offline conversations on the device", async () => {
  const call = vi.fn();
  vi.stubGlobal("fetch", call);
  vi.stubEnv("KISSA_FIXTURE_MODE", "1");
  expect(await followUp(request, "valid")).toBeNull();
  expect(call).not.toHaveBeenCalled();
});
it("validates a short conversation, tags the speaker and handles provider failure", async () => {
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  const call = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content: "किसने लगाया था?" } }] }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", call);
  expect(await followUp(request, "")).toBeNull();
  expect(await followUp(request, "expired")).toBeNull();
  expect(await followUp({ ...request, turns: [] }, "valid")).toBeNull();
  expect(call).not.toHaveBeenCalled();
  expect(await followUp(request, "valid")).toBe("किसने लगाया था?");
  const body = JSON.parse(call.mock.calls[0][1].body);
  expect(body.messages[0].content).toContain("Meera");
  expect(body.messages[0].content).toContain("Hindi");
  expect(body.messages[2]).toEqual({ role: "user", content: "Jasmine." });
  expect(await followUp(request, "valid")).toBeNull();
});
