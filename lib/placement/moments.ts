import { catalogue } from "../catalogue";
import { assets } from "../scene";
import { isMarker, type DemoItem } from "./markers";

/** One remembered moment: which step it produced, what it changed, and the
 * sentence that made it when the person's own words are known. */
export type Moment = {
  at: number;
  added: string[];
  removed: string[];
  note: string;
};

const assetsOf = (items: DemoItem[]) => items.map((item) => item.asset);

function change(before: string[], after: string[]) {
  const added: string[] = [];
  const removed: string[] = [];
  for (const id of assets) {
    const delta =
      after.filter((x) => x === id).length - before.filter((x) => x === id).length;
    for (let i = 0; i < Math.abs(delta); i++) {
      if (delta > 0) added.push(id);
      else removed.push(id);
    }
  }
  return { added, removed };
}

/** The history a room carries: every step that changed it, in order. Steps
 * that changed nothing are left out so the list reads as moments, not frames.
 * `notes[at]` is what the person said to make step `at`, when it is known. */
export function moments(steps: DemoItem[][], notes: string[] = []): Moment[] {
  const found: Moment[] = [];
  for (let at = 1; at < steps.length; at++) {
    const { added, removed } = change(assetsOf(steps[at - 1]), assetsOf(steps[at]));
    for (const marker of steps[at].filter(isMarker)) {
      if (!steps[at - 1].some((o) => o.id === marker.id)) added.push("“" + marker.label + "”");
    }
    if (!added.length && !removed.length) continue;
    found.push({ at, added, removed, note: (notes[at] ?? "").trim() });
  }
  return found;
}

const name = (id: string, locale: string) =>
  catalogue[id as keyof typeof catalogue]?.[locale === "hi" ? "hi" : "en"] ?? id;

const list = (ids: string[], locale: string) => {
  const seen = [...new Set(ids)];
  return seen
    .map((id) => {
      const count = ids.filter((x) => x === id).length;
      return count === 1 ? name(id, locale) : name(id, locale) + " × " + count;
    })
    .join(", ");
};

/** What a moment did to the room, in the language the person is reading. */
export function momentLabel(moment: Moment, locale: string) {
  const added = moment.added.length ? list(moment.added, locale) : "";
  const removed = moment.removed.length ? list(moment.removed, locale) : "";
  if (added && removed)
    return locale === "hi"
      ? `${added} · ${removed} हटाया`
      : `${added} · removed the ${removed.toLowerCase()}`;
  if (removed)
    return locale === "hi"
      ? `${removed} हटाया`
      : `Removed the ${removed.toLowerCase()}`;
  return added;
}
