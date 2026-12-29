import { it, expect } from "vitest";
import { languages } from "./languages";
import { roomText } from "../components/studio/roomText";

it("provides notice, picker and first-memory guidance for each room locale", () => {
  for (const locale of languages.filter(lang => lang !== "en" && lang !== "hi")) {
    for (const key of [
      "Text and selected audio go to Sarvam. Clips under 30 seconds only.",
      "Choose audio under 30 seconds to send to Sarvam",
      "No memories yet. Choose an object to tell its story.",
    ]) {
      const message = roomText(locale, key, "");
      expect(message.trim(), locale).not.toBe("");
      expect(message, locale).not.toBe(key);
    }
  }
});
