import { assets, type Scene } from "./scene";
type Entry = {
  category: "ground" | "architecture" | "nature" | "furniture" | "household";
  size: [number, number, number];
  en: string;
  hi: string;
  placement: "ground" | "boundary";
};
// Bounds in metres (X,Y,Z). All seven assets are original procedural meshes in app/world.tsx.
export const catalogue: Record<Scene[number], Entry> = {
  floor: {
    category: "ground",
    size: [8, 0.15, 6],
    en: "Courtyard",
    hi: "आँगन",
    placement: "ground",
  },
  left: {
    category: "architecture",
    size: [0.16, 2, 6],
    en: "Left wall",
    hi: "बाईं दीवार",
    placement: "boundary",
  },
  right: {
    category: "architecture",
    size: [0.16, 2, 6],
    en: "Right wall",
    hi: "दाईं दीवार",
    placement: "boundary",
  },
  back: {
    category: "architecture",
    size: [8, 2, 0.16],
    en: "Back wall",
    hi: "पीछे की दीवार",
    placement: "boundary",
  },
  neem: {
    category: "nature",
    size: [4, 5, 4.1],
    en: "Neem tree",
    hi: "नीम का पेड़",
    placement: "ground",
  },
  charpai: {
    category: "furniture",
    size: [2, 0.56, 0.94],
    en: "Charpai",
    hi: "चारपाई",
    placement: "ground",
  },
  radio: {
    category: "household",
    size: [0.8, 0.5, 0.33],
    en: "Radio",
    hi: "रेडियो",
    placement: "ground",
  },
};
export function describeChanges(scene: Scene, preview: Scene, locale: string) {
  return assets
    .flatMap((id) => {
      const count =
        preview.filter((x) => x === id).length -
        scene.filter((x) => x === id).length;
      const name = catalogue[id][locale === "hi" ? "hi" : "en"];
      return count > 0 ? [count === 1 ? name : name + " × " + count] : [];
    })
    .join(", ");
}
