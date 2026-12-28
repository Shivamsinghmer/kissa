import { furnished, upperItems, rooms } from "./home";
import { interiors } from "./interiors";
import { isOpening, isKitchen, type Layout } from "./room";
import { catalogue } from "../catalogue";

export function houseFloor(items: Layout) {
  return items.find((o) => o.asset === "floor" && o.home);
}

export function familyTargets(items: Layout, hi = false) {
  const targets = items.map((o) => ({
    id: o.id,
    walkId: o.id,
    asset: o.asset as string,
    title: isOpening(o)
      ? isKitchen(o)
        ? hi
          ? "रसोई"
          : "Kitchen entrance"
        : o.asset === "window"
          ? hi
            ? "खिड़की"
            : "Window"
          : hi
            ? "दरवाज़ा"
            : "Doorway"
      : o.asset === "marker"
        ? o.label
        : catalogue[o.asset][hi ? "hi" : "en"],
    interior: false,
  }));
  const floor = houseFloor(items);
  if (floor?.asset !== "floor" || !floor.home) return targets;
  const home = floor.home;
  const parts = [...furnished(home, [floor]).slice(1), ...upperItems(home)];
  for (const part of parts) {
    if (part.asset === "marker") continue;
    const title =
      "interior" in part
        ? interiors[part.asset].label[hi ? 1 : 0]
        : catalogue[part.asset][hi ? "hi" : "en"];
    const upper = part.id.startsWith("upper-");
    const side = part.id.replace(/^upper-/, "").split("-")[0] as
      | "left"
      | "right"
      | "back";
    const wing = (upper ? home.upper! : home)[side];
    const direction = hi
      ? { left: "बाएँ", right: "दाएँ", back: "पीछे" }[side]
      : side;
    targets.push({
      id: floor.id.replaceAll("-", "") + "-" + part.id,
      walkId: part.id,
      asset: part.asset,
      interior: true,
      title: [
        upper && (hi ? "ऊपर" : "Upstairs"),
        rooms[wing][hi ? 1 : 0] + " · " + direction,
        title,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }
  return targets;
}

export type FamilyTarget = ReturnType<typeof familyTargets>[number];
