import { it, expect, vi, afterEach } from "vitest";
import { POST } from "../app/api/memory/route";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("sends Chrome voice clips to Saaras without codec parameters or byte changes", async () => {
  vi.stubEnv("SARVAM_API_KEY", "fixture-only");
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  const mock = vi.fn().mockResolvedValue(Response.json({ transcript: "A radio" }));
  vi.stubGlobal("fetch", mock);
  const body = new FormData();
  body.set("file", new File(["fictional"], "voice.webm", { type: "audio/webm;codecs=opus" }));
  const response = await POST(new Request("http://localhost/api/memory", { method: "POST", body }));
  expect(response.status).toBe(200);
  const file = mock.mock.calls[0][1].body.get("file") as File;
  expect(file.type).toBe("audio/webm");
  expect(file.name).toBe("voice.webm");
  expect(await file.text()).toBe("fictional");
});
for (const [endpoint, payload, expected] of [
  ["speech-to-text", { transcript: "आँगन" }, { text: "आँगन", engine: "saaras" }],
  ["translate", { translated_text: "Courtyard" }, { caption: "Courtyard", engine: "translate" }],
  [
    "v2/chat/completions",
    { choices: [{ message: { content: '{"actions":["floor"]}' } }] },
    { actions: ["floor"], engine: "105b" },
  ],
  [
    "v2/chat/completions",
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

it("does not credit a provider for a same-language caption", async () => {
  vi.stubEnv("SARVAM_API_KEY", "unused");
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  const body = new FormData();
  body.set("text", "आँगन");
  body.set("source", "hi");
  body.set("target", "hi");
  body.set("translate", "yes");
  const response = await POST(new Request("http://localhost/api/memory", { method: "POST", body }));
  expect(await response.json()).toEqual({ caption: "आँगन", engine: null });
  expect(mock).not.toHaveBeenCalled();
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
  expect(await response.json()).toEqual({ actions: ["floor"], engine: "parser" });
  expect(mock).not.toHaveBeenCalled();
});

it.each([0.94, 0.08, null])("checks possible negation before extracting scene objects (%s)", async (probability) => {
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  const mock = vi.fn()
    .mockResolvedValueOnce(Response.json({ answers: { absent: { noul: probability } } }))
    .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: '{"actions":["radio"]}' } }] }));
  vi.stubGlobal("fetch", mock);
  const body = new FormData();
  body.set("text", probability === 0.08 ? "Not only a radio" : "There was no radio.");
  const response = await POST(new Request("http://localhost/api/memory", { method: "POST", body }));
  expect(mock.mock.calls[0][0]).toBe("https://api.sarvam.ai/v2/systemone");
  expect(JSON.parse(mock.mock.calls[0][1].body).model).toBe("sarvam-prism");
  expect(mock).toHaveBeenCalledTimes(probability === 0.08 ? 2 : 1);
  if (probability === null) expect(response.status).toBe(502);
  else if (probability === 0.08) expect(await response.json()).toEqual({ actions: ["radio"], engine: "105b" });
  else expect(await response.json()).toEqual({ actions: [], clarification: "absence", engine: "prism" });
});
