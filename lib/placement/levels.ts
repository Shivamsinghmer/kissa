import { catalogue } from "../catalogue";
import { assets } from "../scene";
import { householdModel } from "./household";

// Numbered rooms share the existing section wire format. A dedicated section
// is a separate slice of the building, never an extra wing at ground level.
export function floorNumber(label: string) {
  return Number(/^Floor ([3-9]|[1-9]\d{1,2}) · /.exec(label)?.[1] ?? 0);
}
export const floorPrefix = (level: number) =>
  level > 2 ? "Floor " + level + " · " : "";

export function keepsake(label: string) {
  const match =
    /^(Ground|Upper|Floor (?:[3-9]|[1-9]\d{1,2})) · (.+?) · (.+)$/.exec(label);
  if (!match) return;
  const [, level, roomLabel, name] = match;
  const slot = / \((left|right|back)\)$/.exec(roomLabel);
  const room = slot ? roomLabel.slice(0, slot.index) : roomLabel;
  if (
    !householdModel(name) &&
    !assets.some(
      (a) => catalogue[a].placement === "ground" && catalogue[a].en === name,
    )
  )
    return;
  return {
    level: level === "Ground" ? 1 : level === "Upper" ? 2 : floorNumber(label),
    room,
    origin: slot?.[1],
    name,
  };
}
