import guided from "../../messages/studio/guided.json";
import candidates from "../../messages/studio/room.json";

// Static UI copy only. User-provided marker names, captions and IDs stay verbatim.
const labels: Record<string, Record<string, string>> = candidates;

const prompts: typeof labels = guided;

export function roomText(locale: string, english: string, hindi: string) {
  if (locale === "hi") return hindi;
  return prompts[locale]?.[english] ?? labels[locale]?.[english] ?? english;
}
