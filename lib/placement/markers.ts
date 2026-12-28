import { z } from "zod";
import type { PlacedObject } from "../contracts/scene";

// Marker labels are local to the layout. Never send them as catalogue assets.
export const markerName = z.string().trim().min(1).max(48)
  .regex(/[\p{L}\p{N}]/u)
  .refine((s) => !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(s));
export const markerSchema = z.strictObject({
  asset: z.literal("marker"),
  id: z.string().regex(/^marker-[0-9a-f-]{36}$/),
  label: markerName,
  x: z.number().min(-3.5).max(3.5),
  z: z.number().min(-2.5).max(2.5),
  rotation: z.literal(0),
  size: z.tuple([z.literal(0.6), z.literal(1), z.literal(0.6)]),
});
export const roomMarkerSchema = markerSchema.extend({
  section: z.number().int().positive().optional(),
  id: z.uuid(),
  x: z.number().min(-12).max(12),
  z: z.number().min(-12).max(12),
  rotation: z.number().min(-2 * Math.PI).max(2 * Math.PI),
});
export type NamedMarker = z.infer<typeof roomMarkerSchema>;
export type DemoItem = PlacedObject | NamedMarker;
export const isMarker = (o: DemoItem): o is NamedMarker => o.asset === "marker";
export const models = (items: DemoItem[]) => items.filter((o) => o.asset !== "marker");

// Leave the default furniture positions clear, including the second bed.
const sites = [[0, 0.5], [2.75, 2.25], [0, -1.5], [-3.25, 1.75]];
export const markerLimit = sites.length;
export function markerPosition(items: DemoItem[]) {
  return sites.find(([x, z]) => !items.some((o) =>
    !["floor", "left", "right", "back"].includes(o.asset) &&
    Math.abs(x - o.x) < (o.asset === "neem" ? 0.6 : o.size[0] / 2 + 0.35) &&
    Math.abs(z - o.z) < (o.asset === "neem" ? 0.6 : o.size[2] / 2 + 0.35)
  ));
}
export function makeMarker(items: DemoItem[], name: string): NamedMarker | null {
  const site = markerPosition(items);
  const label = markerName.safeParse(name);
  if (!site || !label.success) return null;
  return {
    asset: "marker", id: "marker-" + crypto.randomUUID(), label: label.data,
    x: site[0], z: site[1], rotation: 0, size: [0.6, 1, 0.6],
  };
}

// Suggestions are editable. A description is never accepted as a name silently.
export function suggestedName(text: string) {
  const name = text.trim()
    .replace(/[.!?।]+$/u, "")
    .replace(/^(?:.*?(?:there was|there is|add|place|put|a+ngan me(?:in)?|आ[ँं]गन में)\s+)?(?:an? |the |ek |एक )?/i, "")
    .replace(/\s+(?:tha|thi|hai|था|थी|है)$/i, "");
  return markerName.safeParse(name).success ? name : "";
}

// Group text only. Each mesh keeps its own placement and memory ID.
export function groupLabels(labels: (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const label of labels) {
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts, ([label, n]) => n === 1 ? label : `${n} × ${label}`);
}

export function markerCaptions(
  items: readonly { id: string; asset: string; label?: string }[],
  selected?: string | null,
) {
  const groups = new Map<string, string[]>();
  for (const item of items) {
    if (item.asset !== "marker" || !item.label) continue;
    const ids = groups.get(item.label) ?? [];
    ids.push(item.id);
    groups.set(item.label, ids);
  }
  const captions = new Map<string, string>();
  for (const [name, ids] of groups) {
    const selectedIndex = selected ? ids.indexOf(selected) : -1;
    if (ids.length === 1) captions.set(ids[0], name);
    else if (selectedIndex >= 0) captions.set(ids[selectedIndex], `${name} · ${selectedIndex + 1}/${ids.length}`);
    else captions.set(ids[0], `${ids.length} × ${name}`);
  }
  return captions;
}
