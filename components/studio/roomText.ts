import candidates from "../../messages/studio/room.json";

// Static UI copy only. User-provided marker names, captions and IDs stay verbatim.
const labels: Record<string, Record<string, string>> = candidates;

export function roomText(locale: string, english: string, hindi: string) {
  if (locale === "hi") return hindi;
  return labels[locale]?.[english] ?? english;
}
