import labels from "../../messages/shell/family.json";
import type { Language } from "../../lib/languages";

const translated: Record<string, Record<string, string>> = labels;
export function entryPhrase(lang: Language, en: string, hi: string) {
  return lang === "hi" ? hi : translated[lang]?.[en] ?? en;
}
