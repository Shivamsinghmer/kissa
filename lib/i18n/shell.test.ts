import { expect, it } from "vitest";
import { languages } from "../languages";
import en from "../../messages/shell/en.json";
import translations from "../../messages/shell/candidates.json";
import { layoutKey, roomKey } from "../placement/roomStore";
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
