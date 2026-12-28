import { catalogue } from "../catalogue";
import { assets, propose, type Scene } from "../scene";
import { describeHome, wings, type Home, type Room } from "./home";
import type { Position } from "./description";
import { households } from "./household";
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
  return parseDetails(input, base);
}

const props: [Position["asset"], RegExp][] = [
  ["neem", /\b(neem|trees?|ped|peepal)\b|नीम|पेड़|पेड़/],
  [
    "charpai",
    /\b(charpais?|charpoys?|khats?|cots?|beds?)\b|चारपाई|चारपाइ|खाट|पलंग/,
  ],
  ["radio", /\bradios?\b|रेडियो/],
  ["matka", /\b(matka|matki|water pot|ghada)\b|मटका|घड़ा|मटकी/],
  ["tulsi", /\b(tulsi|tulasi|holy basil)\b|तुलसी/],
  ["pump", /\b(hand[ -]?pump|pump)\b|हैंडपंप|हैंड पंप|नलका/],
  ["trunk", /\b(trunk|storage chest|sandook|sanduk)\b|संदूक|बक्सा/],
  ["chair", /\b(chairs?|kursi)\b|कुर्सी/],
  ["lantern", /\b(lantern|la+lte+n)\b|लालटेन/],
  ["tea", /\b(tea|chai|kettle)\b|चाय|केतली/],
];
const no =
  /\b(no|not|never|without|remove|delete|undo|nahi+n?|mat)\b|n['’]t\b|नही|हटाओ|मत\s/iu;
const up =
  /\b(upstairs|upper (?:floor|level)|(?:first|second|top|1st|2nd) floor|upar)\b|ऊपर|ऊपरी|पहली मंज़?िल/;
const down = /\b(downstairs|ground floor|ground level|neeche)\b|नीचे|भूतल/;
const two =
  /(?:\b(?:2|two|do)|दो|२)\s+(?:\w+\s+)?(?:charpai|charpoy|khat|cot|bed\b|beds\b|चारपाई|चारपाइ|खाट|पलंग)/;
const roomWords =
  /\b(kitchens?|rasoi|bed\s?rooms?|living room|living area|sitting room|drawing room|lounge|hall|baithak)\b|रसोई|किचन|शयनकक्ष|बेडरूम|बैठक|हॉल|सोने का कमरा/gu;
type Details = {
  actions: Scene;
  plan: Home | null;
  positions?: Position[];
  households?: string[];
};
function parseDetails(input: string, base: Home): Details {
  const parts = input
    .replace(/\b([1-3])\s*bhk\b/g, "$1 bedrooms, living room, kitchen")
    .replace(/\b(one|two|three|1|2|3)-(bedrooms?)\b/g, "$1 $2")
    .replace(
      /\b(bed|living|sitting|drawing)\s+room(s?)\b/g,
      (_, type: string, plural: string) =>
        type === "bed" ? "bedroom" + plural : type + " room" + plural,
    )
    .replace(
      /\b(balcony|patio|upstairs|downstairs|upper floor|ground floor|first floor)\s*:/g,
      ",$1,",
    )
    .split(/[,;!?\n।]|\.(?!\d)|\b(?:and|aur|but|while|with)\b|और|लेकिन|[•]/u)
    .map((part) => part.trim())
    .filter((part) => part && !no.test(part));
  const clean = parts.join(", ");
  // Match only whole words for broad terms such as city, floor and tree.
  const shell = clean.replace(/[a-z]+/g, (word) =>
    /city|town|village|blue|pink|rose|yellow/.test(word) &&
    !/^(city|town|village|blue|pink|rose|yellow)$/.test(word)
      ? " "
      : word,
  );
  const meta = describeHome(
    shell.replace(roomWords, "").replace(/walls?|दीवार/g, ""),
    base,
    false,
    true,
  );
  const plan: Home = { ...(meta ?? base) };
  if (plan.upper) plan.upper = { ...plan.upper };
  const actions: Scene = [];
  const positions: Position[] = [];
  const add = (a: Scene[number]) => {
    if (!actions.includes(a)) actions.push(a);
  };
  let upstairs = false;
  let roomsChanged = false;
  const requests: {
    upper: boolean;
    room: Room;
    side?: (typeof wings)[number];
    count: number;
  }[] = [];
  for (const part of parts) {
    if (up.test(part)) upstairs = true;
    if (down.test(part)) upstairs = false;
    if (upstairs && !plan.upper)
      plan.upper = { left: "none", right: "none", back: "none" };
    const x: Position["x"] =
      /\b(left|baay\w*|bayi|baaye)\b|बाई|बाय|बाएँ|बांई|बाईं/.test(part)
        ? "left"
        : /\b(right|daay\w*|dayi|daaye)\b|दाई|दाय|दाएँ|दांई|दाईं/.test(part)
          ? "right"
          : /\b(center|centre|middle|beech)\b|बीच/.test(part)
            ? "middle"
            : undefined;
    const z: Position["z"] = /\b(back|behind|rear|peeche|piche)\b|पीछे/.test(
      part,
    )
      ? "back"
      : /\b(front|entrance|gate|saamne)\b|सामने/.test(part)
        ? "front"
        : x === "middle"
          ? "middle"
          : undefined;
    const side = x && x !== "middle" ? x : z === "back" ? "back" : undefined;
    const matches = Array.from(part.matchAll(roomWords));
    for (const match of matches) {
      const room = /kitchen|rasoi|रसोई|किचन/.test(match[0])
        ? "kitchen"
        : /bed|बेड|शयन|सोने/.test(match[0])
          ? "bedroom"
          : "living";
      const prefix = part.slice(0, match.index);
      const count = /(\b(?:two|2|do)|दो|२)\s*$/.test(prefix)
        ? 2
        : /(\b(?:three|3|teen)|तीन|३)\s*$/.test(prefix)
          ? 3
          : 1;
      requests.push({
        upper: upstairs,
        room,
        side: matches.length === 1 ? side : undefined,
        count,
      });
    }
    if (
      /\b(courtyard|a+ngan|a+nga+n|patio|floor)\b|आँगन|आंगन|फ़र्श/.test(
        part.replace(up, "").replace(down, ""),
      )
    )
      add("floor");
    if (
      /\b(walls?|de+wa+r)\b|दीवार/.test(part) &&
      !/paint|colour|color|blue|pink|yellow|नील|गुलाबी|पील/.test(part)
    ) {
      if (/three|teen|तीन|3|walls/.test(part)) wings.forEach(add);
      else add(side ?? "back");
    }
    for (const [asset, pattern] of props) {
      if (!pattern.test(part)) continue;
      const double = asset === "charpai" && two.test(part);
      const second = asset === "charpai" && /\bsecond\b|दूसरी/.test(part);
      add(asset);
      if ((double || second) && actions.filter((a) => a === asset).length < 2)
        actions.push(asset);
      if (!x && !z) continue;
      positions.push({ asset, x, z, index: second ? 2 : 1 });
      if (double) positions.push({ asset, x, z, index: 2 });
    }
  }
  // Explicit locations take priority over suggestions for unassigned rooms.
  for (const { upper, room, side, count } of requests.sort(
    (a, b) => Number(!!b.side) - Number(!!a.side),
  )) {
    const level = upper ? plan.upper! : plan;
    if (side) level[side] = room;
    for (
      let n = wings.filter((w) => level[w] === room).length;
      n < count;
      n++
    ) {
      const free = wings.find((w) => level[w] === "none");
      if (free) level[free] = room;
    }
    roomsChanged = true;
  }
  const found: string[] = [];
  for (const [, , entries] of households)
    for (const [key, en, hi] of entries) {
      if (
        new RegExp("\\b" + en.toLowerCase() + "\\b").test(clean) ||
        clean.includes(hi.normalize())
      )
        found.push(key);
    }
  return {
    actions,
    plan: meta || roomsChanged || !samePlan(plan, base) ? plan : null,
    ...(positions.length ? { positions } : {}),
    ...(found.length ? { households: found } : {}),
  };
}
