import { catalogue } from "../catalogue";
import { assets, propose, type Scene } from "../scene";
import { describeHome, wings, type Home, type Room } from "./home";
import type { Position } from "./description";
import { type Feature } from "./homeFeatures";
import { households } from "./household";
import { modelWords, negativePlacement } from "./objectWords";
import { readPassage, type Passage } from "./passage";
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
  let input = modelWords(text, locale);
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
  const {input: description,passage}=readPassage(input);
  const details=parseDetails(description,base);
  return passage ? {...details,passage,plan:details.plan ?? base} : details;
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
  [
    "pump",
    /\b(hand[ -]?pumps?|pumps?|nalka|chapakal|chapa[ -]?kal)\b|हैंडपंप|हैंड पंप|हैण्डपम्प|चापाकल|नलका/,
  ],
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
  /\b(kitchens?|rasoi|bed\s?rooms?|living rooms?|living areas?|sitting rooms?|drawing rooms?|lounges?|halls?|baithak)\b|रसोई|किचन|शयनकक्ष|बेडरूम|बैठक|हॉल|सोने का कमरा/gu;
type Details = {
  passage?: Passage;
  actions: Scene;
  copies?: Scene;
  copyPositions?: (Position | undefined)[];
  plan: Home | null;
  positions?: Position[];
  tooLarge?: boolean;
  households?: string[];
  features?: Feature[];
};
function howMany(prefix: string) {
  const match = prefix.match(
    /(?:\b(two|three|four|five|six|seven|eight|nine|ten|do|teen|\d+)|(दो|तीन|चार|पाँच|२|३))\s*$/,
  );
  if (!match) return 1;
  const counts: Record<string, number> = {
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    do: 2,
    teen: 3,
    दो: 2,
    तीन: 3,
    चार: 4,
    पाँच: 5,
    "२": 2,
    "३": 3,
  };
  return counts[match[1] ?? match[2]] ?? Number(match[1]);
}
function parseDetails(input: string, base: Home): Details {
  const parts = input
    .replace(/\bpooja\s+thali\b/g, "puja thali")
    .replace(/\b(?:pooja|puja)[ -]?(?:room|ghar)s?\b|\b(?:prayer rooms?|mandir|pooja mandapam)\b|पूजा\s*(?:(?:का\s*)?कमरा|घर|कक्ष)|पूजाघर|मन्दिर|मंदिर|பூஜை அறை|పూజ గది|ಪೂಜಾ ಕೋಣೆ|പൂജാമുറി|ঠাকুরঘর|દેવઘર|देवघर/gu, "puja room")
    .replace(
      /\b(bathrooms|toilets|storerooms|studies|washrooms|puja rooms|dining rooms|store rooms|wash areas)\b/g,
      (word) => (word === "studies" ? "study" : word.slice(0, -1)),
    )
    .replace(/\b(?:water |garden )?taps?\b/g, "water tap")
    .replace(/\b(?:plastic |water )?buckets?\b/g, "bucket")
    .replace(/\b(?:water |bath )?mugs?\b/g, "water mug")
    .replace(/\b(?:air |desert )?coolers?\b/g, "air cooler")
    .replace(/\b(?:plastic )?stools?\b/g, "plastic stool")
    .replace(/\bbed[ -]?r{1,2}o{1,2}m(s?)\b/g, "bedroom$1")
    .replace(
      /\b(hall|living room|sitting room|lounge)\s*,?\s+(?:which\s+)?(?:is|was)\s+(?:very\s+)?(big|large|spacious|huge|wide)\b/g,
      "$2 $1",
    )
    .replace(/\b([1-9]\d*)\s*bhk\b/g, "$1 bedrooms, living room, kitchen")
    .replace(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)-(bedrooms?)\b/g,
      "$1 $2",
    )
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
    .filter((part) => part && !no.test(part) && !negativePlacement(part));
  const clean = parts.join(", ");
  // Match only whole words for broad terms such as city, floor and tree.
  // "chat" is also a conversation. Require physical context for that spelling.
  const drying = /\b(?:clothes[ -]?lines?|washing lines?|dry(?:ing)? (?:the |our )?(?:clothes|laundry)|hang(?:ing)? (?:up )?(?:the |our )?(?:clothes|laundry)|kapde sukha\w*|kapde ki taar)\b|कपड़[ेों]+.{0,12}सुखा|कपडे.{0,12}सुखा|कपड़[ेों]+.{0,10}तार/u.test(clean);
  const terrace = /\b(?:roof(?:[ -]?top)?|terrace|chh?atth?|chhat|chath|chhat par)\b|छत/u.test(clean) ||
    (/\bchat\b/.test(clean) && (drying || /\babove (?:the )?(?:first|upper|top) floor\b/.test(clean)));
  const roofFeature = terrace ? (drying ? "clothesline" : "terrace") : null;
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
  const features: Feature[] = [];
  // Bound work while typing a single description, independently of the saved home.
  const batchSize = 5000;
  let requestedRooms = 0;
  if (roofFeature) features.push({kind: roofFeature, upper: false});
  let quantity = 1;
  let tooLarge = false;
  function remember(feature: Feature) {
    if (features.length + quantity > batchSize) {
      tooLarge = true;
      return;
    }
    for (let i = 0; i < quantity; i++) features.push(feature);
  }
  const actions: Scene = [];
  const copies: Scene = [];
  const copyPositions: (Position | undefined)[] = [];
  const positions: Position[] = [];
  const add = (a: Scene[number]) => {
    if (!actions.includes(a)) actions.push(a);
  };
  let upstairs = false;
  let roomsChanged = !!roofFeature;
  const requests: {
    upper: boolean;
    room: Room;
    side?: (typeof wings)[number];
    wide: boolean;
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
    quantity = howMany(
      part.split(
        /\b(?:bathroom|washroom|store ?room|toilet|dining|puja|pooja|study|wash area|mango trees?|wells?)\b|स्नानघर|भंडार|कुआँ/,
      )[0],
    );
    const side = x && x !== "middle" ? x : z === "back" ? "back" : undefined;
    if (
      /\b(?:dining(?:[ -]?(?:area|room|hall|table))?)\b|भोजन कक्ष|डाइनिंग/.test(
        part,
      )
    )
      remember({ kind: "dining", upper: upstairs, ...(side ? {side} : {}) });
    if (
      /\b(?:study(?: room)?|home office|reading room)\b|पढ़ाई का कमरा|अध्ययन कक्ष/.test(
        part,
      )
    )
      remember({ kind: "study", upper: upstairs, ...(side ? {side} : {}) });
    if (
      /\b(?:(?:pooja|puja)(?!\s+thali)|temple)\b/.test(
        part,
      )
    )
      remember({ kind: "puja", upper: upstairs, ...(side ? {side} : {}) });
    if (
      !(drying && terrace && !/wash area|washing machine|laundry room/.test(part)) && /\b(?:laundry|wash area|utility room|washing (?:area|machine))\b|धुलाई|वॉशिंग मशीन|कपड़े धोने की जगह/.test(
        part,
      )
    )
      remember({ kind: "laundry", upper: upstairs, ...(side ? {side} : {}) });
    if (/\b(?:toilet|wc|latrine)\b|शौचालय/.test(part))
      remember({ kind: "toilet", upper: upstairs, ...(side ? {side} : {}) });
    if (
      /\b(?:bath[ -]?room|wash[ -]?room|bath)\b|बाथरूम|स्नानघर|गुसलखाना/.test(
        part,
      )
    )
      remember({ kind: "bathroom", upper: upstairs, ...(side ? {side} : {}) });
    if (
      /\b(?:store|storage)[ -]?room\b|स्टोर\s*रूम|भंडार\s*(?:कक्ष|घर)/.test(
        part,
      )
    )
      remember({ kind: "storeroom", upper: upstairs, ...(side ? {side} : {}) });
    const nouns = part.replace(
      /\b(?:as well|well[ -](?:lit|ventilated|kept|built|maintained|stocked|furnished|designed|known|decorated|organised|organized))\b/g,
      "",
    );
    if (
      /^(?:well|wells)$|\b(?:an?|our|the|old|stone|water|village|family|brick|near|outside|beside|big|deep|small|two|three|four|five|six|seven|eight|nine|ten|\d+) wells?\b|\bwells? (?:near|by|beside|at|in|outside|on|with)\b|\bku(?:a+n?|wa+n?|e+n?)\b|कु(?:आ[ँं]?|ंआ|ए[ँं]?|ँआ)/u.test(
        nouns,
      )
    )
      remember({ kind: "well", upper: false });
    const otherObjects = part.replace(/\b(?:chai kettle|filter coffee)\b/g, "").replace(
      /\b(?:mango[ -]+trees?|aam ka ped)\b|आम\s*का\s*पेड़/gu,
      () => {
        remember({ kind: "mango", upper: false });
        return "";
      },
    );
    const matches = Array.from(part.matchAll(roomWords));
    for (const match of matches) {
      if (
        match[0] === "hall" &&
        /\bdining[ -]$/.test(part.slice(0, match.index))
      )
        continue;
      const room = /kitchen|rasoi|रसोई|किचन/.test(match[0])
        ? "kitchen"
        : /bed|बेड|शयन|सोने/.test(match[0])
          ? "bedroom"
          : "living";
      const prefix = part.slice(0, match.index);
      const count = howMany(prefix);
      if (requestedRooms + count > batchSize) {
        tooLarge = true;
        continue;
      }
      requestedRooms += count;
      requests.push({
        wide:
          room === "living" &&
          /\b(big|large|spacious|wide|huge)\b|बड़ा|बड़ी/.test(prefix),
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
      if (!pattern.test(otherObjects)) continue;
      const requested = howMany(
        otherObjects.slice(0, otherObjects.search(pattern)),
      );
      if (requested === 0) continue;
      if (requested + copies.length > batchSize) {
        tooLarge = true;
        continue;
      }
      const second = asset === "charpai" && /\bsecond\b|दूसरी/.test(part);
      const count = asset === "charpai" && (second || two.test(part)) ? Math.max(2, requested) : requested;
      const existing = actions.filter(a => a===asset).length;
      // A numbered reference targets an existing bed. A repeated noun in a
      // separate clause requests another instance with its own position.
      for (let i = second ? 0 : existing; i < (second ? count : existing + count); i++) {
        if (i < (asset === "charpai" ? 2 : 1)) {
          if(i >= existing) actions.push(asset);
          if ((x || z) && (!second || i === 1)) positions.push({asset,x,z,index:i===1?2:1});
        } else {
          copies.push(asset);
          copyPositions.push(x || z ? {asset,x,z} : undefined);
        }
      }
    }
  }
  // Explicit locations take priority over suggestions for unassigned rooms.
  const totals = new Map<string,number>();
  for (const { upper, room, side, count, wide } of requests.sort(
    (a, b) =>
      Number(!!b.side) - Number(!!a.side) || Number(b.wide) - Number(a.wide),
  )) {
    const level = upper ? plan.upper! : plan;
    if (!count) continue;
    // Two rooms may both be described on one side. Keep the first rather
    // than overwriting it with the second, and allocate the overflow below.
    const reserved = new Set(features.filter(f=>f.upper===upper && f.side).map(f=>f.side));
    const original = upper ? base.upper : base;
    if (side && (level[side]==="none" || original?.[side]===level[side]) && !reserved.has(side)) level[side] = room;
    const key = (upper ? "up-" : "down-") + room;
    const total = (totals.get(key) ?? 0) + count;
    totals.set(key,total);
    for (
      let n = wings.filter((w) => level[w] === room).length + features.filter(f => f.upper === upper && f.kind === room).length;
      n < total;
      n++
    ) {
      const free =
        wide && level.back === "none" && !reserved.has("back")
          ? "back"
          : wings.find((w) => level[w] === "none" && !reserved.has(w));
      if (free) level[free] = room;
      else if (room !== "none") features.push({ kind: room, upper });
    }
    roomsChanged = true;
  }
  const found: string[] = [];
  for (const [, , entries] of households)
    for (const [key, en] of entries) {
      const matches = [
        ...clean.matchAll(
          new RegExp(
            "(?<![\\p{L}\\p{M}\\p{N}])" + en.toLowerCase() + "s?(?![\\p{L}\\p{M}\\p{N}])",
            "gu",
          ),
        ),
      ];
      for (const match of matches) {
        // The prayer plate has its own model. Do not place a dinner plate too.
        if (key === "thali" && /(?:\bpuja|पूजा की)\s+$/u.test(clean.slice(0,match.index))) continue;
        const count = howMany(clean.slice(0, match.index));
        if (count + found.length > batchSize) {
          tooLarge = true;
          break;
        }
        for (let i = 0; i < count; i++) found.push(key);
      }
    }
  return {
    actions,
    plan: meta || roomsChanged || !samePlan(plan, base) ? plan : null,
    ...(positions.length ? { positions } : {}),
    ...(copies.length ? { copies } : {}),
    ...(copyPositions.some(Boolean) ? {copyPositions} : {}),
    ...(tooLarge || found.length + features.length + copies.length > batchSize
      ? { tooLarge: true }
      : {}),
    ...(features.length ? { features } : {}),
    ...(found.length ? { households: found } : {}),
  };
}
