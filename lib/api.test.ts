import { it, expect, vi, afterEach } from "vitest";
import { POST } from "../app/api/memory/route";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
for (const [endpoint, payload, expected] of [
  ["speech-to-text", { transcript: "आँगन" }, { text: "आँगन" }],
  ["translate", { translated_text: "Courtyard" }, { caption: "Courtyard" }],
  [
    "v1/chat/completions",
    { choices: [{ message: { content: '{"actions":["floor"]}' } }] },
    { actions: ["floor"] },
  ],
  [
    "v1/chat/completions",
    { choices: [{ message: { content: '{"actions":["DELETE"]}' } }] },
    null,
  ],
] as const)
  it("handles " + endpoint + " " + JSON.stringify(expected), async () => {
    vi.stubEnv("SARVAM_API_KEY", "fixture-only");
    vi.stubEnv("KISSA_FIXTURE_MODE", "0");
    const mock = vi.fn(async () => Response.json(payload));
    vi.stubGlobal("fetch", mock);
    const body = new FormData();
    body.set("text", "आँगन");
    if (endpoint === "translate") body.set("translate", "yes");
    if (endpoint === "speech-to-text")
      body.set(
        "file",
        new File(["fixture"], "sample.wav", { type: "audio/wav" }),
      );
    const response = await POST(
      new Request("http://localhost/api/memory", { method: "POST", body }),
    );
    expect(mock).toHaveBeenCalledWith(
      "https://api.sarvam.ai/" + endpoint,
      expect.anything(),
    );
    if (expected) expect(await response.json()).toEqual(expected);
    else expect(response.status).toBe(502);
  });

it("keeps fixture requests offline even with provider credentials", async () => {
  vi.stubEnv("KISSA_FIXTURE_MODE", "1");
  vi.stubEnv("SARVAM_API_KEY", "unused");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  const body = new FormData();
  body.set("text", "आँगन");
  const response = await POST(
    new Request("http://localhost/api/memory", { method: "POST", body }),
  );
  expect(await response.json()).toEqual({ actions: ["floor"] });
  expect(mock).not.toHaveBeenCalled();
});
