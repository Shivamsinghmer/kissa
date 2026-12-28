import { catalogue } from "../catalogue";
import { assets, fixture, propose, type Scene } from "../scene";
import { describeHome, type Home } from "./home";
import guided from "../../messages/studio/guided.json";
import labels from "../../messages/studio/room.json";
import walk from "../../messages/studio/walk.json";

export const emptyHome: Home = {
  setting: "village",
  finish: "ochre",
  left: "none",
  right: "none",
  back: "none",
};

export function samePlan(a: Home, b: Home) {
  return (
    (["left", "right", "back"] as const).every(
      (key) => a[key] === b[key] && a.upper?.[key] === b.upper?.[key],
    ) &&
    a.setting === b.setting &&
    a.finish === b.finish
  );
}

export function addsDetail(
  assets: Scene,
  actions: Scene,
  base: Home,
  plan: Home | null,
) {
  return (
    propose(assets, actions).length > assets.length ||
    !!(plan && !samePlan(base, plan))
  );
}

// Local vocabulary for the labels people see in this language. Free-form
// interpretation goes to Sarvam only after the person gives permission.
export function localDescription(text: string, base: Home, locale: string) {
  let input = text.normalize().toLowerCase();
  if (Object.hasOwn(guided, locale)) {
    const lang = locale as keyof typeof guided;
    const words = new Map<string, string>();
    function add(word: string, command: string) {
      if (word) words.set(word.normalize().toLowerCase(), command);
    }
    for (const key of assets) {
      const en = catalogue[key].en;
      add((labels[lang] as Record<string, string>)[en], en);
      add((walk[lang] as Record<string, string>)[key], en);
    }
    for (const key of [
      "Kitchen",
      "Bedroom",
      "Sitting room",
      "Wall",
      "City",
      "Village",
      "Upstairs",
      "Upper floor",
      "Two",
      "On the left",
      "On the right",
      "At the back",
      "Yellow",
      "Pink",
      "Blue",
    ] as const)
      add(guided[lang][key], key);
    for (const key of ["Left", "Right", "Back"] as const)
      add(labels[lang][key], key);
    for (const [word, command] of [...words].sort(
      ([a], [b]) => b.length - a.length,
    ))
      input = input.replaceAll(word, " " + command.toLowerCase() + " ");
  }
  if (
    /\b(no|not|never|without|remove|move|delete|undo|nahi+n?|mat)\b|n['’]t\b|नही|हटाओ|मत\s/iu.test(
      input,
    )
  )
    return { actions: [], plan: null };
  // Split adjacent room names even without punctuation.
  input = input.replace(
    /(kitchen|bedroom|sitting room|living room|रसोई|बैठक|शयनकक्ष)\s+(?=kitchen|bedroom|sitting room|living room|रसोई|बैठक|शयनकक्ष)/gu,
    "$1, ",
  );
  // Avoid matching "tree" in "street", "ped" in "helped" or "city" in "electricity".
  const keywords =
    /trees?|ped|neem|city|floors?|courtyard|kitchen|bedroom|walls?|radio|chair|trunk|matka|charpais?|tulsi|village|town|living|sitting|blue|pink|rose|yellow|back|right|left/;
  input = input.replace(/[a-z]+/g, (word) => {
    const match = keywords.exec(word);
    return match && match[0] !== word ? " " : word;
  });
  const plan = describeHome(input, base, false, true);
  const actions = fixture(
    input.replace(
      /\b(?:upper|first|second|ground|top|two|one|2) floors?\b/g,
      "",
    ),
  );
  return { actions, plan };
}
