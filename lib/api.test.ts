import { it, expect, vi, afterEach } from "vitest";
import { POST } from "../app/api/memory/route";
import { POST as voice } from "../app/api/voice/route";
import { silentWav } from "./testSceneClip";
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
  // One 20ms silent Opus packet in a streaming WebM container.
  const bytes = Buffer.from("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZ/8VSalmvCrXsYMPQkBEYYgLYfv0rwPhQE2Akk1lZGlhYnVubnkgdjEuNjYuOFdBkk1lZGlhYnVubnkgdjEuNjYuOBZUrmuwrq7XgQFzxYEBg4ECnIEAIrWcg3VuZIaGQV9PUFVTVruEF9eEAOGJtYRHO4AAn4EBH0O2df/ngQCgjKGHgQAAAPj//puBFBxTu2uQu46zgQC3ifeBAfGBdvCBAw==","base64");
  body.set("file", new File([new Uint8Array(bytes)], "voice.webm", { type: "audio/webm;codecs=opus" }));
  const response = await POST(new Request("http://localhost/api/memory", { method: "POST", body }));
  expect(response.status).toBe(200);
  const file = mock.mock.calls[0][1].body.get("file") as File;
  expect(file.type).toBe("audio/webm");
  expect(file.name).toBe("voice.webm");
  expect(Buffer.from(await file.arrayBuffer())).toEqual(bytes);
});

it.each([0, 29.999, 30, 45, "invalid"] as const)("validates %s before sending audio", async seconds => {
  vi.stubEnv("SARVAM_API_KEY", "fixture-only");
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  const mock = vi.fn().mockResolvedValue(Response.json({ transcript: "Test" }));
  vi.stubGlobal("fetch", mock);
  const body = new FormData();
  body.set("file", seconds === "invalid"
    ? new File(["not audio"], "clip.wav", { type: "audio/wav" })
    : silentWav(seconds));
  const response = await POST(new Request("http://localhost/api/memory", { method: "POST", body }));
  const valid = seconds === 29.999;
  expect(response.status).toBe(valid ? 200 : 400);
  expect(mock).toHaveBeenCalledTimes(valid ? 1 : 0);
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
        silentWav(1),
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

it("reads a memory aloud in the language it was spoken in, not only Hindi", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  const mock = vi
    .fn()
    .mockResolvedValue(Response.json({ audios: [Buffer.from("RIFF").toString("base64")] }));
  vi.stubGlobal("fetch", mock);
  const response = await voice(
    new Request("http://localhost/api/voice", {
      method: "POST",
      body: JSON.stringify({ text: "எங்கள் வீட்டில் ஒரு முற்றம் இருந்தது.", language: "ta" }),
    }),
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("audio/wav");
  expect(mock.mock.calls[0][0]).toBe("https://api.sarvam.ai/text-to-speech");
  const sent = JSON.parse(mock.mock.calls[0][1].body);
  expect(sent.target_language_code).toBe("ta-IN");
  expect(sent.speaker).toBe("kavya");
  expect(await response.arrayBuffer()).toHaveProperty("byteLength", 4);
});

it("sends Odia with the REST code the speech model expects", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test-only");
  const mock = vi
    .fn()
    .mockResolvedValue(Response.json({ audios: [Buffer.from("RIFF").toString("base64")] }));
  vi.stubGlobal("fetch", mock);
  await voice(
    new Request("http://localhost/api/voice", {
      method: "POST",
      body: JSON.stringify({ text: "ଆମ ଘରେ ଏକ ଅଗଣା ଥିଲା।", language: "or" }),
    }),
  );
  expect(JSON.parse(mock.mock.calls[0][1].body).target_language_code).toBe("od-IN");
});

it("leaves a language the speech model does not read to the browser voice", async () => {
  vi.stubEnv("SARVAM_API_KEY", "unused");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  const response = await voice(
    new Request("http://localhost/api/voice", {
      method: "POST",
      body: JSON.stringify({ text: "کٲشُر", language: "ks" }),
    }),
  );
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: "unsupported" });
  expect(mock).not.toHaveBeenCalled();
});

it("passes the complete home description to 105B and validates returned object directions",async()=>{
  vi.stubEnv("SARVAM_API_KEY","unused");
  vi.stubEnv("KISSA_FIXTURE_MODE","0");
  const home={setting:"city",finish:"blue",left:"none",back:"none",right:"none"};
  const output={actions:["neem"],home,positions:[{asset:"neem",x:"right"}]};
  const mock=vi.fn(async (_url:string,_init:RequestInit)=>Response.json({choices:[{message:{content:JSON.stringify(output)}}]}));
  vi.stubGlobal("fetch",mock);
  const text="We used to come here every summer. ".repeat(80)+"Place a neem tree on the right.";
  const body=new FormData();
  body.set("home",JSON.stringify(home));
  body.set("text",text);
  const send=()=>POST(new Request("http://localhost/api/memory",{method:"POST",body}));
  expect(await (await send()).json()).toEqual({...output,engine:"105b"});
  expect(JSON.parse(String(mock.mock.calls[0][1].body)).messages.at(-1).content).toBe(text);
  output.positions[0].x="somewhere";
  expect((await send()).status).toBe(502);
  body.set("text","a".repeat(8001));
  expect((await send()).status).toBe(400);
  expect(mock).toHaveBeenCalledTimes(2);
});
