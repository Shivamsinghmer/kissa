import { expect, it } from "vitest";
import { languages } from "../languages";
import en from "../../messages/shell/en.json";
import translations from "../../messages/shell/candidates.json";
import { layoutKey, roomKey } from "../placement/roomStore";
import { studioMessages } from "./studioMessages";
import indic from "../../messages/studio/indic.json";

it("resolves the studio catalogue from the interface and preserves English fallbacks", () => {
  const defaults = studioMessages("en");
  for (const lang of languages) {
    const localized = studioMessages(lang);
    for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
      expect(localized[key]?.trim(), lang + "." + key).toBeTruthy();
    }
    if (lang === "hi" || lang === "en") continue;
    expect(localized.hint).toBe(indic[lang].hint);
    expect(localized.room).toBe(indic[lang].title);
    expect(localized.sampleDraft).toBe(defaults.sampleDraft);
  }
});
it("covers all interface languages and keeps interpolation fields", () => {
  expect(Object.keys(translations).sort()).toEqual(
    languages.filter((k) => k !== "en").sort(),
  );
  for (const candidate of Object.values(translations)) {
    expect(Object.keys(candidate).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(candidate[key].trim().length).toBeGreaterThan(0);
      expect(candidate[key].match(/\{[^}]+\}/g)).toEqual(
        en[key].match(/\{[^}]+\}/g),
      );
    }
  }
});
it("keeps named practice layouts independent and rejects private keys", () => {
  const a = "00000000-0000-0000-0000-000000000111";
  expect(layoutKey("demo-home")).toBe(roomKey);
  expect(layoutKey("practice-" + a)).not.toBe(
    layoutKey("practice-" + a.replace("111", "222")),
  );
  expect(() => layoutKey(a)).toThrow();
});
