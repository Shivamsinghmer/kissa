"use client";
import { createContext, useContext, useMemo } from "react";
import { languages, names, type Language } from "../../lib/languages";
import samples from "../../lib/samples.json";
import walk from "../../messages/studio/walk.json";
import strings from "../../messages/studio/indic.json";
export const StoryLanguage = createContext<{
  lang: Language;
  ui?: Language;
  target: Language;
  auto: boolean;
  prompt?: Language;
}>({ lang: "en", target: "hi", auto: true });
export function useStoryLanguage() {
  const prefs = useContext(StoryLanguage);
  const ui = prefs.ui ?? prefs.lang;
  const copy = useMemo(() =>
    ui === "en" || ui === "hi"
      ? undefined
      : { ...strings[ui], ...walk[ui] }, [ui]);
  return { ...prefs, ui, copy, promptSample: samples[ui], sample: samples[prefs.lang] };
}
export function Options() {
  return languages.map((lang) => (
    <option key={lang} value={lang}>
      {names[lang][1]}
      {lang !== "en" && lang !== "hi" ? " · " + names[lang][0] : ""}
    </option>
  ));
}
export async function translate(
  text: string,
  source: Language,
  target: Language,
  live: boolean,
  signal?: AbortSignal,
  onEngine?: (engine: string) => void,
): Promise<string> {
  if (source === target) return text;
  if (!live) {
    const n = samples[source].indexOf(text.trim());
    if (n < 0) throw Error("Select a sample to try captions offline.");
    return samples[target][n];
  }
  const data = new FormData();
  data.set("text", text);
  data.set("source", source);
  data.set("target", target);
  data.set("translate", "yes");
  const res = await fetch("/api/memory", {
    method: "POST",
    body: data,
    signal,
  });
  if (!res.ok) throw Error("Translation unavailable. Please retry.");
  const { caption, engine } = await res.json();
  if (engine === "translate") onEngine?.(engine);
  return caption;
}
export async function commandText(text: string, lang: Language, live: boolean, signal?: AbortSignal) {
  // Resolve the built-in examples deterministically, even when online.
  const sample = samples[lang].indexOf(text.trim());
  if (sample >= 0) return samples.en[sample];
  if (lang === "en" || lang === "hi" || /^[\x00-\x7f]+$/.test(text))
    return text;
  return translate(text, lang, "en", live, signal);
}
