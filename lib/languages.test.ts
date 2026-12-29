import { it, expect, vi, afterEach } from "vitest";
import { silentWav } from "./testSceneClip";
import { languages, providerCode, fromProvider } from "./languages";
import { captionRequestSchema } from "./server/captions";
import { languageSchema } from "./server/memories";
import samples from "./samples.json";
import { POST } from "../app/api/memory/route";
import strings from "../messages/studio/indic.json";
import { describeHome, defaultHome } from "./placement/home";
import { fixture } from "./scene";
import { translate, commandText } from "../components/studio/StoryLanguage";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("covers all 22 scheduled languages and English, including the REST alias for Odia", async () => {
  expect(languages).toHaveLength(23);
  expect(providerCode("or")).toBe("od-IN");
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  for (const code of languages) {
    expect(languageSchema.parse(code)).toBe(code);
    expect(fromProvider(providerCode(code))).toBe(code);
    expect(
      captionRequestSchema.safeParse({
        text: "home",
        source: code,
        target: "or",
      }).success,
    ).toBe(true);
    if (code !== "hi" && code !== "en")
      expect(strings[code].title).toBeTruthy();
    expect(await translate(samples[code][0], code, "ta", false)).toBe(
      samples.ta[0],
    );
    expect(fixture(await commandText(samples[code][1], code, false))).toContain(
      "radio",
    );
    expect(
      describeHome(
        await commandText(samples[code][2], code, false),
        defaultHome,
      )?.upper?.back,
    ).toBe("bedroom");
  }
  expect(fetchMock).not.toHaveBeenCalled();
});
it("reports the caption engine only when the server translated the text", async () => {
  const onEngine = vi.fn();
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ caption: "घर", engine: "translate" }));
  vi.stubGlobal("fetch", fetchMock);
  await translate("home", "en", "en", true, undefined, onEngine);
  await translate(samples.en[0], "en", "hi", false, undefined, onEngine);
  expect(onEngine).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await translate("home", "en", "hi", true, undefined, onEngine)).toBe("घर");
  expect(onEngine).toHaveBeenCalledWith("translate");
});

it("forwards the chosen speech and caption codes, rejecting unsupported languages", async () => {
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  vi.stubEnv("SARVAM_API_KEY", "mock");
  const send = (body: FormData) =>
    POST(new Request("http://localhost/api/memory", { method: "POST", body }));
  const mock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ translated_text: "घर" }))
    .mockResolvedValueOnce(
      Response.json({ transcript: "வீடு", language_code: "ta-IN" }),
    );
  vi.stubGlobal("fetch", mock);
  const body = new FormData();
  body.set("text", "வீடு");
  body.set("source", "ta");
  body.set("target", "hi");
  body.set("translate", "yes");
  expect(await (await send(body)).json()).toEqual({ caption: "घर", engine: "translate" });
  expect(JSON.parse(mock.mock.calls[0][1].body)).toMatchObject({
    source_language_code: "ta-IN",
    target_language_code: "hi-IN",
  });
  body.delete("translate");
  body.set("file", silentWav(1));
  expect(await (await send(body)).json()).toEqual({
    text: "வீடு",
    language: "ta",
    engine: "saaras",
  });
  const audio = mock.mock.calls[1][1].body;
  expect(audio.get("model")).toBe("saaras:v4");
  expect(audio.get("language_code")).toBe("ta-IN");
  body.set("source", "fr");
  expect((await send(body)).status).toBe(400);
  expect(mock).toHaveBeenCalledTimes(2);
});
