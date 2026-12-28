import { destination, levelKey } from "./arrangement";
import { furnished, upperItems, rooms } from "./home";
import { interiors } from "./interiors";
import { isOpening, isKitchen, type Layout } from "./room";
import { roomText } from "../../components/studio/roomText";
import walk from "../../messages/studio/walk.json";
import { catalogue } from "../catalogue";

export function houseFloor(items: Layout) {
  return items.find((o) => o.asset === "floor" && o.home);
}

export function familyTargets(
  items: Layout,
  hi = false,
  locale = hi ? "hi" : "en",
) {
  const t = (en: string, hindi: string) => roomText(locale, en, hindi);
  const copy = walk[locale as keyof typeof walk];
  const targets = items.map((o) => ({
    id: o.id,
    walkId: o.id,
    asset: o.asset as string,
    title: isOpening(o)
      ? isKitchen(o)
        ? t("Kitchen entrance", "रसोई")
        : o.asset === "window"
          ? t("Window", "खिड़की")
          : t("Doorway", "दरवाज़ा")
      : o.asset === "marker"
        ? o.label
        : t(catalogue[o.asset].en, catalogue[o.asset].hi),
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
        ? (copy?.[`${part.asset}label`] ??
          interiors[part.asset].label[hi ? 1 : 0])
        : t(catalogue[part.asset].en, catalogue[part.asset].hi);
    const upper = part.id.startsWith("upper-");
    const side = part.id.replace(/^upper-/, "").split("-")[0] as
      | "left"
      | "right"
      | "back";
    const wing = (upper ? home.upper! : home)[side];
    const shown = destination(floor.arrangement?.[levelKey(0,upper)],side);
    const direction =
      locale === "en"
        ? shown
        : {
            left: t("Left", "बाएँ"),
            right: t("Right", "दाएँ"),
            back: t("Back", "पीछे"),
          }[shown];
    targets.push({
      id: floor.id.replaceAll("-", "") + "-" + part.id,
      walkId: part.id,
      asset: part.asset,
      interior: true,
      title: [
        upper && t("Upstairs", "ऊपर"),
        t(rooms[wing][0], rooms[wing][1]) + " · " + direction,
        title,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }
  return targets;
}

export type FamilyTarget = ReturnType<typeof familyTargets>[number];
