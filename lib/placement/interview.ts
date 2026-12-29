import { catalogue } from "../catalogue";
import { conversationPlan, type ConversationPlan, type Exchange } from "./guideTurn";
import { localDescription, emptyHome } from "./guidedHome";
import { wings, type Home } from "./home";
import { featureName, rooftop, type Feature } from "./homeFeatures";
import { householdLabel, householdModel } from "./household";
import { modelWords, negativePlacement, placingObject } from "./objectWords";
import { entranceHall, openSpace, passageIn } from "./passage";
import { floorNumber, floorPrefix, keepsake } from "./levels";
import { origin, type Side } from "./arrangement";
import { floorBoard } from "./floorBoard";
import { roomsOnFloor, type RoomRemoval } from "./removeRoom";
import { familyTargets } from "./family";
import { interiors, interiorAssets } from "./interiors";
import { type Layout, type Edit, sectionOf } from "./room";
import { proposeScene, type SavedRoom } from "./roomStore";

export type HouseEdit = Extract<Edit, { type: "house" }>;
export type Topic =
  | "place"
  | "people"
  | "storeys"
  | "rooms"
  | "direction"
  | "outside"
  | "done";
export type Interview = {
  topic: Topic;
  setting: Home["setting"];
  people?: number;
  floors?: number;
  level: number;
  answers: Record<number, string>;
  outside?: string;
  follow?: string;
  question?: string;
  language?: string;
};
export const begin: Interview = {
  topic: "place",
  setting: "village",
  level: 1,
  answers: {},
};
const numbers = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];
const hindi = [
  "शून्य",
  "एक",
  "दो",
  "तीन",
  "चार",
  "पाँच",
  "छह",
  "सात",
  "आठ",
  "नौ",
  "दस",
];
export function count(text: string) {
  const words = text
    .toLowerCase()
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 2406))
    .split(/[^\p{L}\p{M}\d]+/u);
  for (const word of words) {
    const n =
      Number(word) || Math.max(numbers.indexOf(word), hindi.indexOf(word));
    if (n > 0 && n < 1000) return n;
  }
}
const sideOf = (text: string) =>
  /\bleft\b|बाईं|बाएँ|बाय/i.test(text)
    ? "left"
    : /\bright\b|दाईं|दाएँ|दाय/i.test(text)
      ? "right"
      : /\bback\b|पीछे/i.test(text)
        ? "back"
        : undefined;
const exterior = (f: Feature) =>
  rooftop(f.kind) || f.kind === "well" || f.kind === "mango";
function details(text: string, locale: string) {
  const d = localDescription(text, emptyHome, locale);
  if (d.tooLarge) return;
  const rooms: Feature[] = [];
  for (const wing of wings) {
    const kind = d.plan?.[wing];
    if (kind && kind !== "none") rooms.push({ kind, side: wing, upper: false });
  }
  rooms.push(...(d.features ?? []).filter((f) => !exterior(f)));
  return { d, rooms };
}
export function advance(
  current: Interview,
  value: string,
  locale: string,
  branch?: "direction" | "continue",
) {
  const next: Interview = { ...current, question: undefined };
  const text = value.trim();
  const n = count(text);
  const nextLevel = () => {
    next.follow = undefined;
    if (current.level < (current.floors ?? 1)) {
      next.topic = "rooms";
      next.level++;
    } else next.topic = "outside";
  };
  switch (current.topic) {
    case "place":
      next.setting = text === "city" ? "city" : "village";
      next.topic = "people";
      break;
    case "people":
      if (text && !n) return;
      next.people = n;
      next.topic = "storeys";
      break;
    case "storeys":
      if (text && !n) return;
      next.floors = n;
      next.topic = "rooms";
      break;
    case "rooms": {
      if (!text) {
        nextLevel();
        break;
      }
      const info = details(text, locale);
      if (
        !info ||
        (!info.rooms.length && !info.d.passage) ||
        (info.d.passage && current.level !== 1) ||
        info.d.plan?.upper ||
        info.rooms.some((f) => f.upper)
      )
        return;
      next.answers = { ...current.answers, [current.level]: text };
      if (info.rooms.length === 1 && !sideOf(text) && branch !== "continue") {
        next.follow = featureName(info.rooms[0], locale === "hi");
        next.topic = "direction";
      } else nextLevel();
      break;
    }
    case "direction": {
      const side = sideOf(text);
      if (text && !side) return;
      if (side)
        next.answers = {
          ...current.answers,
          [current.level]:
            "On the " + side + " " + current.answers[current.level],
        };
      nextLevel();
      break;
    }
    case "outside": {
      const info = details(text, locale);
      if (
        text &&
        (!info ||
          !(
            info.d.actions.length ||
            info.d.households?.length ||
            info.d.features?.some(exterior)
          ))
      )
        return;
      next.outside = text;
      next.topic = "done";
      break;
    }
  }
  return next;
}
const blank = { left: "none", right: "none", back: "none" } as const;
export function spokenEdit(
  plan: ReturnType<typeof conversationPlan.parse>,
  locale = "en",
) {
  const edit = interviewEdit(
    {
      ...begin,
      setting: plan.setting ?? begin.setting,
      floors: Math.max(plan.floors ?? 1, ...plan.levels.map((l) => l.level)),
      answers: Object.fromEntries(plan.levels.map((l) => [l.level, l.rooms])),
      outside: plan.outside,
    },
    locale,
  );
  if (
    !edit.markers?.length &&
    edit.assets.every((a) => a === "floor") &&
    wings.every(
      (w) =>
        edit.home[w] === "none" &&
        (!edit.home.upper || edit.home.upper[w] === "none"),
    )
  )
    return;
  return edit;
}
const marker = (label: string) => ({ id: crypto.randomUUID(), label });
const locatedName = (level: number, room: string, name: string) =>
  [
    level === 1 ? "Ground" : level === 2 ? "Upper" : "Floor " + level,
    room,
    name,
  ].join(" · ");
export function interviewEdit(state: Interview, locale: string): HouseEdit {
  const home: Home = { ...emptyHome, setting: state.setting };
  if ((state.floors ?? 1) > 1) home.upper = { ...blank };
  const edit: HouseEdit = {
    type: "house",
    home,
    assets: ["floor"],
    markers: [],
  };
  for (const [key, answer] of Object.entries(state.answers)) {
    const n = Number(key);
    const info = details(answer, locale);
    if (!info) continue;
    const level = n === 1 ? home : n === 2 ? home.upper : undefined;
    if (n === 1 && info.d.passage) edit.markers!.push(marker(info.d.passage));
    for (const f of info.rooms.sort(
      (a, b) => Number(!!b.side) - Number(!!a.side),
    )) {
      if (
        level &&
        f.side &&
        (f.kind === "kitchen" || f.kind === "living" || f.kind === "bedroom") &&
        level[f.side] === "none"
      ) {
        level[f.side] = f.kind;
      } else {
        edit.markers!.push({
          ...marker(
            floorPrefix(n) + featureName({ ...f, upper: n === 2 }, false),
          ),
          side: f.side,
        });
      }
    }
    // The extractor keeps each room and its objects in a single phrase.
    // Never attach to a guessed room when several names occur together.
    const phrases = info.rooms.length === 1 ? [answer] : answer.split(/[,;।]/);
    for (const phrase of phrases) {
      const group = info.rooms.length === 1 ? info : details(phrase, locale);
      if (!group || group.rooms.length !== 1) continue;
      const kind = group.rooms[0].kind;
      const matches = info.rooms.filter((r) => r.kind === kind);
      const side = sideOf(phrase);
      if (matches.length !== 1 && (!side || matches.filter(r=>r.side===side).length!==1)) continue;
      const name = featureName({ kind, upper: false }, false) + (matches.length > 1 ? " ("+side+")" : "");
      for (const asset of group.d.actions) {
        if (catalogue[asset].placement !== "ground") continue;
        // A furnished wing already owns its radio or water pot.
        if (
          level &&
          wings.some((w) => level[w] === kind) &&
          ((kind === "living" && asset === "radio") ||
            (kind === "kitchen" && asset === "matka"))
        )
          continue;
        const label = locatedName(n, name, catalogue[asset].en);
        if (label.length <= 48) edit.markers!.push(marker(label));
      }
      for (const id of group.d.households ?? []) {
        const label = locatedName(
          n,
          name,
          householdLabel("household:" + id, false)!,
        );
        if (label.length <= 48) edit.markers!.push(marker(label));
      }
    }
  }
  // An empty storey still exists when a family skips its room question.
  const populated = new Set(edit.markers!.map(m=>floorNumber(m.label)));
  for(let n=3;n<=Math.min(999,state.floors ?? 1);n++){
    if(!populated.has(n)) edit.markers!.push(marker(floorPrefix(n)+openSpace));
  }
  if (state.outside) {
    const d = localDescription(state.outside, emptyHome, locale);
    edit.assets.push(...d.actions);
    edit.positions = d.positions;
    for (const f of d.features ?? [])
      if (exterior(f)) edit.markers!.push(marker(featureName(f, false)));
    for (const id of d.households ?? [])
      edit.markers!.push(marker(householdLabel("household:" + id, false)!));
    for (const asset of d.copies ?? [])
      edit.markers!.push(marker(catalogue[asset].en));
  }
  return edit;
}

const floorPhrase =
  /\b(?:upstairs|downstairs|(?:ground|upper|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d+(?:st|nd|rd|th)?)[- ]floor|floor \d+)\b|ऊपर|नीचे|भूतल|(?:पहली|दूसरी|तीसरी|चौथी|पाँचवीं) मंज़?िल/i;
const floorBoundary = new RegExp("(?=" + floorPhrase.source + ")", "i");

// A fallback sketch can become context for the next answer. Build that
// context exclusively from recognized labels, never from the speaker's prose.
function sketchLabels(
  text: string,
  info: NonNullable<ReturnType<typeof details>>,
) {
  const objects = [
    ...info.d.actions
      .filter((a) => catalogue[a].placement === "ground")
      .map((a) => catalogue[a].en),
    ...(info.d.households ?? []).map(
      (key) => householdLabel("household:" + key, false)!,
    ),
  ];
  const yard = (info.d.features ?? [])
    .filter(exterior)
    .map((f) => featureName(f, false));
  if (!info.rooms.length) {
    yard.push(...objects.map(name => {
      const position = info.d.positions?.find(p => catalogue[p.asset].en === name);
      return [name, position?.x, position?.z].filter(Boolean).join(" ");
    }));
    if (/\bcourtyard\b|आँगन|आंगन/i.test(text)) yard.push("courtyard");
  }
  const rooms = info.rooms.map((f) => {
    const name =
      f.kind === "living"
        ? /\b(big|large|central)\b|बड़ा|बीच/i.test(text)
          ? "large hall"
          : "hall"
        : featureName({ ...f, upper: false }, false).toLowerCase();
    const side =
      f.side &&
      (sideOf(text) === f.side ||
        (f.side === "right" && /\bright\b|दाईं|दाएँ/i.test(text)) ||
        (f.side === "back" && /\bback\b|पीछे/i.test(text)))
        ? " on the " + f.side
        : "";
    const contents =
      info.rooms.length === 1 && objects.length
        ? " with " + objects.join(" and ").toLowerCase()
        : "";
    return name + side + contents;
  });
  if (info.d.passage)
    rooms.unshift(
      info.d.passage === entranceHall
        ? "rectangular entrance hall then open space"
        : "open space",
    );
  return { rooms, yard };
}

const storeyCount = /\b(?:two|three|four|five|six|seven|eight|nine|ten|\d{1,3})[- ](?:storeys?|story|stories|floors)\b|(?:दो|तीन|चार|पाँच|[०-९\d]+) मंज़?िल(?:ें|ा)?/i;

export function multiStoreyDescription(text:string, locale:string, base:Home) {
  const declared=count(text.match(storeyCount)?.[0] ?? "") ?? 0;
  const highest=Math.max(declared,...(text.match(new RegExp(floorPhrase.source,"gi"))??[]).map(s=>location(s)??0));
  if(highest<3 || highest>999)return;
  const plan=localCallPlan([{question:"",answer:text}],locale);
  const edit=spokenEdit({...plan, floors:highest,setting:plan.setting??base.setting},locale);
  if(edit)edit.home.finish=base.finish;
  return edit;
}

// Offline recovery works only from the person's answers. The question can
// supply a floor, never a room or object that the speaker did not confirm.
export function localCallPlan(
  turns: Exchange[],
  locale: string,
  initialLevel = 1,
): ConversationPlan {
  const rows = new Map<number, string[]>();
  let floors: number | null = null;
  let level = initialLevel,
    focus: number | null = null,
    setting: ConversationPlan["setting"] = null;
  const outside: string[] = [];
  for (const { question, answer } of turns) {
    if (/\b(city|town|shahar|sheher)\b|शहर/i.test(answer)) setting = "city";
    else if (/\b(village|gaon|gaav)\b|गाँव|गांव/i.test(answer))
      setting = "village";
    floors = count(answer.match(storeyCount)?.[0] ?? "") ?? floors;
    level = location(question) ?? level;
    const chunks = answer
      .replace(
        new RegExp(storeyCount.source,"gi"),
        "",
      )
      .split(floorBoundary)
      .flatMap(part => part.split(/(?=\b(?:outside|outdoors|in the yard)\b|बाहर)/i));
    for (const chunk of chunks) {
      level = location(chunk) ?? level;
      const text = chunk.replace(floorPhrase, " ").trim();
      if (!text) continue;
      const info = details(text, locale);
      if (!info) continue;
      const list = rows.get(level) ?? [];
      const { rooms, yard } = sketchLabels(text, info);
      if (info.rooms.length || info.d.passage) {
        const description = rooms.join(", ");
        if (!list.includes(description)) list.push(description);
        rows.set(level, list);
        focus = level;
      } else if (
        list.length &&
        sideOf(text) &&
        /^(?:on the |at the )?(?:left|back|right|बाएँ|दाएँ|पीछे)[.!।]?$/i.test(
          text,
        )
      ) {
        const last = details(list.at(-1)!, locale);
        if (last?.rooms.length === 1)
          list[list.length - 1] =
            list[list.length - 1] + " on the " + sideOf(text);
      }
      for (const label of yard)
        if (!outside.includes(label)) outside.push(label);
    }
  }
  return {
    setting,
    floors,
    levels: [...rows].map(([level, list]) => ({
      level,
      rooms: list.join(", "),
    })),
    outside: outside.join(", "),
    focus,
  };
}

// A well-formed model reply may still repeat the previous floor verbatim.
// Reconcile only affirmative additions. Corrections belong to the full planner.
export function reconcileCallPlan(
  previous: ConversationPlan | undefined,
  turns: Exchange[],
  locale: string,
  model?: ConversationPlan,
): ConversationPlan | undefined {
  if (turns.some(({answer}) =>
    negativePlacement(answer) || /\b(?:not|no|never|without|remove|delete|move|replace|instead|actually|wrong|don't|don’t|nahi|nahin)\b|नहीं|हटा|बदलो/i.test(answer)
  )) return model;
  // A short object answer can refer back to a confirmed room on this floor.
  // Never infer a new room from the interviewer's words.
  const contextual = turns.map(turn=>{
    const command = modelWords(turn.answer,locale);
    const floor = location(turn.question) ?? previous?.focus ?? 1;
    const last = previous?.levels.find(l=>l.level===floor);
    if (!last || location(command) || /\b(?:outside|courtyard|yard)\b|बाहर/.test(command)) return turn;
    const info = details(command, locale);
    if (!info?.d.households?.length || info.rooms.length) return turn;
    const prior = details(last.rooms, "en");
    const question = details(turn.question, locale);
    const side = question?.rooms.length === 1 ? sideOf(turn.question) : undefined;
    const candidates = prior?.rooms.filter(room =>
      question?.rooms.length === 1
        ? room.kind === question.rooms[0].kind && (!side || side===room.side)
        : /\bhere\b/.test(command),
    );
    if (candidates?.length !== 1) return turn;
    const room = featureName({...candidates[0],upper:false},false);
    return {...turn,answer:room+(side ? " on the "+side : "")+" with "+command};
  });
  const heard = localCallPlan(contextual, locale, previous?.focus ?? 1);
  if (!heard.levels.length && !heard.outside && !heard.floors) return model;
  const rows = new Map(model?.levels.map(row => [row.level, row.rooms]));
  let recovered = false;
  for (const row of [...(previous?.levels ?? []), ...heard.levels]) {
    let current = rows.get(row.level) ?? "";
    if (!current) {
      rows.set(row.level, row.rooms);
      recovered = true;
      continue;
    }
    const source = details(row.rooms, "en");
    if (!source) continue;
    for (const phrase of sketchLabels(row.rooms, source).rooms) {
      const existing = details(current, "en");
      const addition = details(phrase, "en");
      if (!existing || !addition) continue;
      if (addition.d.passage && existing.d.passage) continue;
      const kind = addition.rooms[0]?.kind;
      if (kind && existing.rooms.some(r => r.kind === kind)) {
        // An unchanged room can still have newly described contents.
        const parts = current.split(/[,;।]/);
        const matching = parts.filter(part=>{
          const group = details(part,"en");
          return group?.rooms.length===1 && group.rooms[0].kind===kind && (!sideOf(phrase) || sideOf(phrase)===sideOf(part));
        });
        if (matching.length===1 && addition.d.households?.length) {
          const part = matching[0];
          const known = details(part,"en")?.d.households ?? [];
          const missing = addition.d.households.filter(key=>!known.includes(key))
            .map(key=>householdLabel("household:"+key,false)!.toLowerCase());
          if (missing.length) {
            current = parts.map(p=>p===part ? p+" with "+missing.join(" and ") : p).join(",");
            rows.set(row.level,current);
            recovered=true;
          }
        }
        continue;
      }
      // A different answer to the same explicit side replaces the old one.
      if (sideOf(phrase) && sideOf(phrase) === sideOf(current)) continue;
      if (!kind && !addition.d.passage) continue;
      current += ", " + phrase;
      rows.set(row.level, current);
      recovered = true;
    }
  }
  const outside = [...new Set([model?.outside, previous?.outside, heard.outside]
    .flatMap(value => value?.split(/,\s*/) ?? []).filter(Boolean))].join(", ");
  if (!recovered && model && outside === model.outside && (!heard.floors || model.floors)) return model;
  const result = conversationPlan.safeParse({
    setting: model?.setting ?? heard.setting ?? previous?.setting ?? null,
    floors: model?.floors ?? heard.floors ?? previous?.floors ?? null,
    people: model?.people ?? previous?.people,
    focus: heard.focus ?? model?.focus ?? previous?.focus ?? null,
    levels: [...rows].map(([level, rooms]) => ({level, rooms})),
    outside,
  });
  return result.data;
}

function location(text: string) {
  const cleaned = text.toLowerCase().replace(/-floor\b/g, " floor");
  if (/\b(?:ground floor|downstairs)\b|भूतल|नीचे/.test(cleaned)) return 1;
  if (
    /\b(?:upper floor|upstairs|first floor|second floor|1st floor|2nd floor)\b|पहली मंज़?िल|ऊपर|दूसरी मंज़?िल/.test(
      cleaned,
    )
  )
    return 2;
  const n = cleaned.match(
    /\b(third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d+)(?:st|nd|rd|th)?[- ]floor\b|\bfloor (\d+)\b|(तीसरी|चौथी|पाँचवीं) मंज़?िल/,
  );
  if (!n) return;
  const ordinals = [
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "eighth",
    "ninth",
    "tenth",
  ];
  if (n[3]) return 3 + ["तीसरी", "चौथी", "पाँचवीं"].indexOf(n[3]);
  return Number(n[1] ?? n[2]) || 3 + ordinals.indexOf(n[1]);
}
// Only resident-authored requests can open a removal preview. Keep competing
// matches as choices, including identical room names on separate floors.
export function removalOptions(layout: Layout, text: string) {
  const command = text.normalize().trim().toLowerCase()
    .replace(/[,،]/g, " ").replace(/[.?!।]+$/, "").replace(/\s+/g, " ").trim();
  const floors = command.match(new RegExp(floorPhrase.source, "gi")) ?? [];
  if (floors.length > 1) return;
  const level = location(command);
  const rest = command.replace(
    new RegExp("(?:(?:from|on|in) )?(?:the |my |our )?(?:" + floorPhrase.source + ")(?: पर| में| का| की| से)?","i"),
    " ",
  ).replace(/\s+/g," ").trim();
  const english = /^(?:(?:can|could|would) you |(?:i|we) (?:want|need) to )?(?:please )?(?:remove|delete|take out) (?:please )?(?:(?:the|my|our|a|one) )?(.+?)(?: please)?$/.exec(rest);
  const hindi = /^(?:कृपया )?(.+?)(?: को)? (?:हटाओ|हटाएँ|हटा दो|हटा दें)$/.exec(rest);
  const target = english?.[1] ?? hindi?.[1];
  if (!target) return;
  const side = sideOf(target);
  const name = target.replace(/^(?:left|right|back)(?: side)? /,"")
    .replace(/ (?:on (?:the )?|at (?:the )?)?(?:left|right|back)$/,"");
  const from = roomKind(name);
  if (!from) return;
  const options: PlacementRoom[] = [];
  for (const section of new Set(layout.map(sectionOf))) {
    for (const upper of [false, true]) {
      for (const room of roomsOnFloor(layout, section, upper)) {
        const number = room.floor || (upper ? 2 : 1);
        if (room.kind !== from || (side && room.edit.side !== side) || (level && level !== number)) continue;
        options.push({level:number,section,side:room.edit.side,swap:room.edit,
          name:featureName({kind:from,upper:false},false)});
      }
    }
  }
  return {from,level,options};
}
export function deletionRequest(layout: Layout, text: string) {
  const result = removalOptions(layout,text);
  return result?.options.length === 1 ? result.options[0].swap : undefined;
}
export function splitStory(value: string) {
  const attached = /^(.*?)\s*(?:[,;.]\s*|\s+(?:and|then|और)\s+)(?:(?:add|attach|save|include|tell|leave)\s+)?(?:(?:a|my|this|the)\s+)?(?:story|memory|note|कहानी|याद)(?:\s+(?:to|on|for|about)\s+(?:it|this|that))?\s*(?:[:–—]|is\s+)\s*(.+)$/is.exec(value.trim());
  if (attached?.[1].trim()) return {command:attached[1].trim(),story:attached[2].trim()};
  const match =
    /\s+(?:because|kyunki|क्योंकि|क्यूंकि|story\s*:|याद\s*:)\s*|[.!?।]\s+|[,\s]+(?=(?:we|i|my \w+) (?:used to|would|always|flew|played)\b|हम रोज़)/i.exec(
      value.trim(),
    );
  if (!match)
    return {
      command: value.trim(),
      story: /^(we|my|i |हम|मैं|मेरी|मेरे)/i.test(value.trim())
        ? value.trim()
        : "",
    };
  return {
    command: value.trim().slice(0, match.index),
    story: value
      .trim()
      .slice(match.index + match[0].length)
      .trim(),
  };
}
// Interpret a list as a single additive edit, independent of wording or the
// position of the floor in the sentence. Never turn a landmark into a new room.
function roomList(room: SavedRoom, text: string, locale: string, fallback: number, newFloor = false) {
  const floor = room.objects.find(o => o.asset === "floor");
  if (floor?.asset !== "floor" || !floor.home || negativePlacement(text)) return;
  const mentions = text.match(new RegExp(floorPhrase.source, "gi")) ?? [];
  if (new Set(mentions.map(location)).size > 1) return;
  const level = location(text) ?? fallback;
  if (level < 1 || level > 999) return;
  const content = text.replace(
    new RegExp("(?:(?:in|on|to) )?(?:the )?(?:" + floorPhrase.source + ")(?: पर| में)?", "gi"), " ",
  )
    .replace(/\b(?:plus|as well as|along with|and also)\b|[&+]|तथा|एवं/gi, ",");
  const info = details(content, locale);
  if (!info || !info.rooms.length) return;
  if (!newFloor && info.rooms.length === 1) {
    // A clear request for a room belongs on the requested floor even when a
    // room of the same kind exists elsewhere. An object/story still resolves
    // against its existing room through familyChange.
    if (!/\b(?:add|make|build|create|want|need|another|new|more|have|like)\b|बना|जोड़|चाहिए/i.test(content) ||
        /\b(?:story|memory|note|to the|inside|in the|into|with|put|place|keep)\b|याद|कहानी|रख/i.test(content) ||
        interiorAssets.some(a => interiors[a].label.some(label => content.toLowerCase().includes(label.toLowerCase())))) return;
  }
  const { d, rooms } = info;
  if (d.passage || d.actions.some(a => a !== "floor") || d.households?.length ||
      d.features?.some(exterior) ||
      /\b(?:move|replace|swap|change|turn|convert|instead|except|behind|between|near|beside|next to|from|into|opposite|existing|or|which|where|how many|used to|remember)\b|के पीछे|के पास|के बगल|हटा|बदल|या तो/i.test(content)) return;
  const home = level > 1 && !floor.home.upper
    ? { ...floor.home, upper: { ...blank } } : floor.home;
  const markers = rooms.map(feature => ({
    ...marker(floorPrefix(level) + featureName({ ...feature, upper: level === 2 }, false)),
    side: feature.side,
  }));
  const draft = proposeScene(room, { type: "house", home, assets: [], markers });
  if (!draft) return;
  const indices = new Map(draft.objects.map((item, i) => [item.id, i]));
  const targets: PromptTarget[] = [];
  for (const {id, label} of markers) {
    const index = indices.get(id);
    if (index === undefined) return;
    targets.push({ index, label });
  }
  const section = sectionOf(draft.objects[targets[0].index]);
  return { change: { draft, section, level, added: markers.map(m => m.label) }, targets };
}

// Keep straightforward additions independent of the network. Neither path
// writes a layout or story. The caller must show the decision for review.
export async function suggestFamilyChange(
  room: SavedRoom,
  original: string,
  locale: string,
  activeLevel: number,
  ask: () => Promise<{ command: string; story: string } | undefined>,
) {
  const { command: raw, story } = splitStory(original);
  const command = modelWords(raw, locale);
  if (negativePlacement(command)) return;
  if (
    /\b(no|not|remove|move|delete|replace|without|don't|don’t|never)\b|नहीं|हटाओ/i.test(
      command,
    )
  )
    return;
  const floors = command.match(new RegExp(floorPhrase.source, "gi")) ?? [];
  if (new Set(floors.map(location)).size > 1) return;
  const adding = placingObject(command);
  const level = location(command);
  const list = roomList(room, command, locale, activeLevel);
  if (list && (!story || story === original.trim()))
    return { ...list, story: "", device: true };
  const local = familyChange(
    room,
    command,
    locale,
    adding ? activeLevel : undefined,
  );
  const usable = local && (local.draft || story.trim());
  if (adding && local && (usable || local.targetId))
    return { change: local, story, device: true };
  try {
    const result = await ask();
    if (result?.command) {
      // A translation may omit a floor but may never override one.
      const translated = location(result.command);
      if (level && translated && level !== translated) return;
      const translatedList = roomList(room, result.command, "en", level ?? activeLevel);
      if (translatedList && !result.story)
        return { ...translatedList, story: "", device: false };
      const change = familyChange(
        room,
        result.command,
        locale,
        level ?? (adding ? activeLevel : undefined),
      );
      if (change && (change.draft || result.story.trim()))
        return { change, story: result.story, device: false };
    }
  } catch (error) {
    if (
      !usable ||
      (error instanceof DOMException &&
        ["NotAllowedError", "AbortError"].includes(error.name))
    )
      throw error;
  }
  if (usable) return { change: local, story, device: true };
}

type PromptTarget = { index: number; targetId?: string; label: string };
type PromptSuggestion = {
  courtyard?: boolean;
  placement?: {direction:Side; alternative:boolean; separate:boolean; anchor:string};
  change: Pick<
    NonNullable<ReturnType<typeof familyChange>>,
    "draft" | "section" | "level" | "added"
  >;
  targets: PromptTarget[];
  story: string;
  device: boolean;
};

const names = [
  ["bedroom","bedroom","bed room","बेडरूम","शयनकक्ष"],
  ["kitchen","kitchen","रसोई","किचन"],
  ["bathroom","bathroom","bath room","washroom","स्नानघर","बाथरूम"],
  ["puja","puja room","pooja room","prayer room","mandir","मंदिर","पूजा घर","पूजा कक्ष"],
  ["storeroom","storeroom","store room","storage room","स्टोर रूम","भंडार कक्ष"],
  ["living","living room","sitting room","hall","बैठक"],
  ["toilet","toilet","शौचालय"],["study","study","study room","पढ़ाई का कमरा"],["dining","dining room","भोजन कक्ष"],
  ["laundry","wash area","laundry","laundry room","utility room","कपड़े धोने की जगह"],
] as const;
const roomKind = (name: string) => names.find(([, ...words])=>words.some(w=>w===name))?.[0];

// Parse direct replacements locally. Never infer destructive intent from a
// generated paraphrase or a story. Keep the user's floor and side explicit.
export function roomReplacement(layout: Layout, text: string, activeLevel: number) {
  const command = text.normalize().trim().toLowerCase().replace(/[,.!।]+/g, " ").replace(/\s+/g," ").trim();
  const level = location(command) ?? activeLevel;
  // "Replace the upstairs bedroom..." is equivalent to "Upstairs, replace the bedroom...".
  const located = command.replace(/^(replace|turn|convert|change|remove|delete) (the |a |one )?(upstairs|downstairs|upper floor|ground floor) /, "$3 $1 $2");
  const withoutPrefix = located
    .replace(/^(?:(?:in|on) )?(?:the )?(?:ground floor|upper floor|upstairs|downstairs|(?:first|second|third|[1-9]\d{0,2}(?:st|nd|rd|th)?) floor|floor [1-9]\d{0,2}|ऊपर|नीचे|भूतल|पहली मंज़?िल|दूसरी मंज़?िल)(?: पर| में| का| की)? /,"")
  const rest = (withoutPrefix !== located ? withoutPrefix :
    located.replace(/ (?:on |in )?(?:the )?(?:ground floor|upper floor|upstairs|downstairs|third floor|floor \d+)$/,""))
    .replace(/^please /,"");
  const kind=roomKind;
  const parts = /^(?:i want (?:one |a )?(.+?) )?(?:remove|delete) (.+?) (?:and |then )?(?:add|build|make) (.+)$/.exec(rest);
  const swap = /^(?:replace|change|turn|convert) (.+?) (?:with|into|to) (.+)$/.exec(rest)
    ?? /^(.+?) (?:की जगह|हटाकर|हटा कर|को हटाकर) (.+?) (?:बनाओ|बना दो|बनाएँ)$/.exec(rest);
  if (!parts && !swap) return;
  const clean=(s:string)=>s.replace(/^(?:a|one|the|एक) /,"");
  const source = clean(parts?.[2] ?? swap![1]);
  const side = /^(left|right|back) /.exec(source)?.[1];
  const from = kind(source.replace(/^(left|right|back) /,""));
  const to = kind(clean(parts?.[3] ?? swap![2]));
  if (!from || !to || from===to || (parts?.[1] && kind(parts[1])!==to)) return;
  const options: PlacementRoom[]=[];
  for (const section of new Set(layout.map(sectionOf))) {
    for (const r of roomsOnFloor(layout,section,level===2)) {
      if ((r.floor || (r.edit.upper?2:1))!==level || r.kind!==from || (side && side!==r.edit.side)) continue;
      const label = floorPrefix(level) + featureName({kind:to,upper:level===2},false);
      options.push({
        level, section, side:r.edit.side, name:featureName({kind:from,upper:false},false),
        swap: { ...r.edit, replacement: {id:crypto.randomUUID(),label} },
      });
    }
  }
  return { options, from, to, level };
}

export type PlacementRoom = {
  swap?: RoomRemoval;
  name: string;
  side?: Side;
  section: number;
  level: number;
};

// Resolve "here" only against the visible saved section. A clicked room,
// an item in it and its built-in furniture all identify the same destination.
export function placementRooms(room: SavedRoom, text: string, locale: string,
  level: number, section: number, selected?: string) {
  const command = modelWords(splitStory(text).command, locale);
  if (!/\bhere\b/i.test(command) || negativePlacement(command) ||
      /\bcourtyard\b/i.test(command) || location(command)) return;
  const info = details(command, locale);
  if (!info?.d.households?.length || info.rooms.length) return;
  const board = floorBoard(room.objects, section, level === 2);
  const target = selected && familyTargets(room.objects).find(o=>o.id===selected);
  const options: PlacementRoom[] = [];
  let current: PlacementRoom | undefined;
  for (const slot of roomsOnFloor(room.objects, section, level===2)) {
    const side = slot.edit.side;
    const option = { name:featureName({kind:slot.kind,upper:false},false), side, level, section };
    options.push(option);
    if (selected && (slot.marker===selected || slot.inside.some(o=>o.item.id===selected) ||
        (section===0 && target && target.interior &&
          target.walkId.startsWith((level===2?"upper-":"")+origin(board?.level,side)+"-"))))
      current=option;
  }
  if (level===1 && section===0) {
    const courtyard = {name:"courtyard",level,section};
    options.push(courtyard);
    if(target && target.asset==="floor") current=courtyard;
  }
  return {options, current:current ?? (options.length===1 ? options[0] : undefined)};
}

// A recollection can name several objects without ever saying "add".
// Resolve explicit courtyard items together so one review covers the whole scene.
// A reference room names an existing landmark, not a second room to add.
export function relativeAddition(layout:Layout, text:string, activeLevel:number) {
  const raw=splitStory(text).command.normalize().toLowerCase().replace(/[,.!?।]/g," ").replace(/\s+/g," ").trim();
  const floors=raw.match(new RegExp(floorPhrase.source,"gi"))??[];
  if(floors.length>1 || negativePlacement(raw)) return;
  const level=location(raw) ?? activeLevel;
  const cmd=raw.replace(new RegExp("(?:(?:in|on) )?(?:the )?(?:"+floorPhrase.source+")(?: पर| में)?","i")," ").replace(/\s+/g," ").trim();
  const match=/^(?:please )?(?:add|build|make|create|put|place) (?:a |an |one |another |the )?(.+?) (?:in )?(?:behind|at the back of) (?:the |my |our )?(?:(left|right|back) )?(.+)$/.exec(cmd);
  const hi=/^(.+?) के पीछे (?:एक )?(.+?) (?:बनाओ|बना दो|बनाएँ|जोड़ो|जोड़ें|जोड़ दो)$/.exec(cmd);
  if(!match && !hi) return;
  const to=roomKind(match?.[1]??hi![2]);
  const from=roomKind(match?.[3]??hi![1]);
  if(!to || !from) return;
  const options:PlacementRoom[]=[];
  for(const section of new Set(layout.map(sectionOf))){
    for(const r of roomsOnFloor(layout,section,level===2)){
      if((r.floor || (r.edit.upper?2:1))!==level || r.kind!==from || (match?.[2] && r.edit.side!==match[2])) continue;
      options.push({level,section,side:r.edit.side,name:featureName({kind:from,upper:false},false)});
    }
  }
  return {from,to,options,level};
}

export async function suggestPrompt(
  room: SavedRoom,
  value: string,
  locale: string,
  activeLevel: number,
  ask: Parameters<typeof suggestFamilyChange>[4],
  here?: PlacementRoom,
): Promise<PromptSuggestion | undefined> {
  const original = value.trim();
  // Check the instruction only. Negation in an attached memory is allowed.
  const note =
    /^(?:(?:please\s+)?(?:add|attach|save|tell|leave|share|record)\s+)?(?:a |this |my |the )?(?:story|memory|note)\s+(?:to|for|on|about)\s+(.+?)\s*(?:[:–—]|[.]\s+)\s*(.+)$/is.exec(
      original,
    );
  const parts = note
    ? { command: note[1], story: note[2] }
    : splitStory(original);
  if (negativePlacement(parts.command)) return;
  const baseFloor = room.objects.find((o) => o.asset === "floor");
  if (!note && baseFloor?.asset === "floor" && baseFloor.home) {
    const relative=relativeAddition(room.objects,original,activeLevel);
    if(relative){
      const {level,options,to}=relative;
      const anchor=here ? options.find(r=>r.side===here.side && r.section===here.section && r.level===here.level)
        : options.length===1 ? options[0] : undefined;
      if(!anchor)return;
      const upper=level===2;
      const entry=marker(floorPrefix(level)+featureName({kind:to,upper},false));
      const free=floorBoard(room.objects,anchor.section,upper)?.rooms.filter(r=>!r.occupied);
      if(!free)return;
      // Prefer the rear wing. If already occupied, describe the actual
      // alternative before approval. Never move or replace an existing room.
      const draft=proposeScene(room,{type:"house",home:baseFloor.home,assets:[],
        markers:[{...entry,side:"back",targetSection:free.length ? anchor.section : undefined}]});
      if(!draft)return;
      const index=draft.objects.findIndex(o=>o.id===entry.id);
      if(index<0)return;
      const section=sectionOf(draft.objects[index]);
      const placed=roomsOnFloor(draft.objects,section,upper).find(r=>r.marker===entry.id);
      if(!placed)return;
      const separate=section!==anchor.section;
      return {
        change:{draft,section,level,added:[entry.label]},
        story:parts.story,targets:[{index,label:entry.label}],device:true,
        placement:{direction:placed.edit.side,alternative:separate || placed.edit.side!=="back",separate,anchor:anchor.name}
      };
    }
    // A floor request can include a list of rooms for the new level.
    const floorRequest = original.toLowerCase().replace(/[.?!।]+$/u,"")
      .replace(/\s+/g," ").trim()
      .replace(/^(?:(?:could|would|can) (?:you|we) |(?:we|i) (?:would like|want|need)(?: to)? |let['’]s )?(?:please )?/,"")
      .replace(/,? please$/,"");
    const nextFloor = /^(?:(?:add|create|build|make|have|get|put in) (?:me |us )?)?(?:another |one more |one |an? )?(?:new |extra |additional )?(?:floor|storey|level)(?: to (?:the|my|our) (?:house|home))?(?: (?:with|having|and add|and put) (.+))?$/u.exec(floorRequest);
    const explicit = /^(?:add|create|build|make|have|get|put in|one more|another|new|extra|additional|a new|an extra)\b/.test(floorRequest) ||
      /\b(?:want|need|would like)\b/i.test(original);
    if ((nextFloor && explicit) || /^(?:एक और|एक नई|एक) (?:मंज़?िल|फ़?्लोर) (?:जोड़ो|जोड़ें|बनाओ|जोड़ दो|बना दो)$|^ek (?:aur |naya )?(?:floor|manzil) (?:add karo|bana do|jod do)$|^(?:add|create|build|make) (?:another|one more|a new) story$/iu.test(floorRequest)) {
      let top = baseFloor.home.upper ? 2 : 1;
      for (const item of room.objects)
        if (item.asset === "marker") top = Math.max(top, floorNumber(item.label));
      if (top >= 999) return;
      const level = top + 1;
      const label = locale === "hi" ? "मंज़िल " + level : level === 2 ? "Upper floor" : "Floor " + level;
      if (nextFloor?.[1]) {
        if (floorPhrase.test(nextFloor[1]) || negativePlacement(nextFloor[1])) return;
        const list = roomList(room, nextFloor[1], locale, level, true);
        if (!list) return;
        return { ...list, change:{...list.change,added:[label,...list.change.added]},story:"",device:true };
      }
      const anchor = level > 2 ? marker(floorPrefix(level) + openSpace) : undefined;
      const draft = proposeScene(room, {
        type: "house",
        home: { ...baseFloor.home, upper: baseFloor.home.upper ?? { ...blank } },
        assets: [],
        markers: anchor ? [anchor] : [],
      });
      if (!draft) return;
      const page = anchor && draft.objects.find(o => o.id === anchor.id);
      if (anchor && !page) return;
      return {
        change: { draft, section: page ? sectionOf(page) : 0, level, added: [label] },
        story: "", targets: [], device: true,
      };
    }
    const layout = localDescription(original, baseFloor.home, locale);
    if (layout.passage) {
      if (
        !layout.plan ||
        layout.tooLarge ||
        passageIn(room.objects) ||
        (location(original) ?? activeLevel) !== 1 ||
        (layout.plan.upper !== undefined && !baseFloor.home.upper) ||
        layout.actions.some((a) => a !== "floor") ||
        layout.households?.length ||
        wings.some(
          (w) =>
            baseFloor.home![w] !== "none" &&
            baseFloor.home![w] !== layout.plan![w],
        )
      )
        return;
      const passage = marker(layout.passage);
      const markers = [
        { ...passage, targetSection: 0 },
        ...(layout.features ?? []).map((f) => ({
          ...marker(featureName(f, false)),
          side: f.side,
          targetSection: 0,
        })),
      ];
      const draft = proposeScene(room, {
        type: "house",
        home: layout.plan,
        assets: [],
        markers,
      });
      if (!draft) return;
      const index = draft.objects.findIndex((o) => o.id === passage.id);
      if (index < 0) return;
      const board = floorBoard(draft.objects, 0, false);
      const added = [layout.passage as string];
      for (const wing of board?.rooms ?? []) {
        if (!wing.occupied) continue;
        const kind = wing.feature?.kind ?? wing.kind;
        if (kind !== "none" && baseFloor.home[wing.side] !== kind)
          added.push(
            wing.side +
              " · " +
              featureName({ kind, upper: false }, locale === "hi"),
          );
      }
      return {
        change: { draft, section: 0, level: 1, added },
        targets: [{ index, label: layout.passage }],
        story: "",
        device: true,
      };
    }
  }
  const narrative =
    !note &&
    /\b(?:we|i|my|our|used to|every (?:day|evening|morning|night))\b|हम|मैं|मेरी|मेरे|हर शाम|रोज़?/i.test(
      original,
    ) &&
    !/\b(?:add|put|build|create|place|because)\b|\bstory\s*:|जोड़|रखो|बना|क्योंकि|याद\s*:/i.test(
      original,
    );
  let command = modelWords(narrative ? original : parts.command, locale)
    .replace(
      /\bcricket\b(?:[\s-]+bat\b)?|क्रिकेट(?: का बल्ला| बैट)?/gi,
      "Cricket bat",
    )
    .replace(/\bgilli[\s-]*danda\b|गिल्ली[\s-]*डंडा/gi, "Gilli danda");
  const story = narrative ? original : parts.story;
  if (
    /\b(no|not|remove|move|delete|replace|without|don't|don’t|never|instead)\b|नहीं|हटाओ/i.test(
      command,
    )
  )
    return;
  const mentioned = command.match(new RegExp(floorPhrase.source, "gi")) ?? [];
  if (new Set(mentioned.map(location)).size > 1) return;
  const context = placementRooms(room, original, locale, activeLevel, here?.section ?? 0);
  if (context) {
    const chosen = here
      ? context.options.find(option=>option.name===here.name && option.side===here.side && option.level===here.level)
      : context.current;
    if (!chosen) return;
    command = command.replace(/\bhere\b/g, () => [chosen.side, chosen.name].filter(Boolean).join(" "));
  }
  const courtyard = /\b(?:courtyard|a+nga+n)\b|आ[ँं]?गन/i.test(command);
  const info = details(command, locale);
  const items = info?.d.households ?? [];
  // Review related objects together and give each a stable, separate ID.
  if (info && info.rooms.length === 1 && items.length > 1) {
    if (new Set(items).size !== items.length ||
        info.d.actions.some(a=>a!=="floor") || !placingObject(command)) return;
    const name = featureName({...info.rooms[0],upper:false},false);
    const level = location(command);
    const changes = items.map(key=>familyChange(room,
      ["add",level && "floor "+level, sideOf(command), name, householdLabel("household:"+key,false)]
        .filter(Boolean).join(" "), "en", level ?? activeLevel, here?.section));
    const first=changes[0];
    if (!first) return;
    const targets: PromptTarget[] = [];
    const markers: NonNullable<HouseEdit["markers"]> = [];
    let home = baseFloor?.asset==="floor" ? baseFloor.home : undefined;
    for (const change of changes) {
      if (!change || change.section!==first.section || change.level!==first.level) return;
      if (change.draft) {
        const edit = change.draft.edit;
        if (edit.type!=="house") return;
        home = edit.home;
        for(const m of edit.markers ?? [])
          if(!markers.some(other=>other.label===m.label)) markers.push(m);
      }
      targets.push({index:-1,targetId:change.targetId,label:change.label});
    }
    if (!home) return;
    const draft = markers.length ? proposeScene(room,{type:"house",home,assets:[],markers}) : null;
    if(markers.length && !draft) return;
    for(const target of targets) {
      const id = target.targetId ?? markers.find(item=>item.label===target.label)?.id;
      target.index=(draft?.objects ?? room.objects).findIndex(item=>item.id===id);
      if(target.index<0) return;
    }
    return {change:{draft,level:first.level,section:first.section,added:markers.map(m=>m.label)},
      targets,story,device:true};
  }
  if (context && !courtyard) {
    const change = familyChange(room,command,locale,activeLevel,here?.section);
    if (!change || change.level!==activeLevel) return;
    return {change,targets:[change],story,device:true};
  }
  if (
    info &&
    items.length &&
    !info.rooms.length &&
    (courtyard || items.length > 1)
  ) {
    if (
      new Set(items).size !== items.length ||
      info.d.actions.some(
        (a) => a !== "floor" && catalogue[a].placement === "ground",
      ) ||
      info.d.features?.length ||
      (location(command) ?? (courtyard ? 1 : activeLevel)) !== 1 ||
      (/\bfloor\b|मंज़?िल/i.test(command) && !location(command))
    )
      return;
    const base = room.objects.find((o) => o.asset === "floor");
    if (base?.asset !== "floor") return;
    const markers: NonNullable<HouseEdit["markers"]> = [];
    const targets: PromptTarget[] = [];
    for (const key of items) {
      const label = householdLabel("household:" + key, false)!;
      const matches = room.objects.filter(
        (o) =>
          o.asset === "marker" &&
          sectionOf(o) === 0 &&
          householdModel(o.label) === key,
      );
      if (matches.length > 1) return;
      if (!matches.length) markers.push({ ...marker(label), targetSection: 0 });
      targets.push({ index: -1, targetId: matches[0]?.id, label });
    }
    if (!markers.length && !story) return;
    const draft = markers.length
      ? proposeScene(room, {
          type: "house",
          home: base.home ?? emptyHome,
          assets: [],
          markers,
        })
      : null;
    if (markers.length && !draft) return;
    const objects = draft?.objects ?? room.objects;
    for (const target of targets) {
      const id =
        target.targetId ?? markers.find((m) => m.label === target.label)?.id;
      target.index = objects.findIndex((o) => o.id === id);
      if (target.index < 0) return;
    }
    return {
      courtyard: true,
      change: {
        draft,
        section: 0,
        level: 1,
        added: markers.map((m) => m.label),
      },
      targets,
      story,
      device: true,
    };
  }
  if (narrative || note) {
    const change = familyChange(
      room,
      command,
      locale,
      courtyard ? 1 : undefined,
    );
    if (change) return { change, targets: [change], story, device: true };
    if (note) return;
  }
  const result = await suggestFamilyChange(
    room,
    command === modelWords(parts.command, locale) || narrative
      ? original
      : command + (story ? " because " + story : ""),
    locale,
    activeLevel,
    ask,
  );
  if (result && "targets" in result) return result;
  if (result)
    return {
      ...result,
      targets: [result.change],
      story: narrative ? original : result.story,
    };
}

export function familyChange(
  room: SavedRoom,
  command: string,
  locale: string,
  defaultLevel?: number,
  selectedSection?: number,
) {
  const base = room.objects.find((o) => o.asset === "floor");
  if (
    base?.asset !== "floor" ||
    !command.trim() ||
    /\b(no|not|remove|move|delete|replace|without|don't)\b|नहीं|हटाओ/i.test(
      command,
    )
  )
    return;
  command = modelWords(command, locale);
  if (negativePlacement(command)) return;
  const named = location(command);
  if (!named && /\bfloor\b|मंज़?िल/i.test(command)) return;
  const requested = named ?? defaultLevel;
  const text = command.replace(/\bbed[ -]+rooms?\b/gi, "bedroom").replace(
    /\b(?:upstairs|downstairs|(?:ground|first|second|upper|third|\d+\w*)[- ]floor|floor \d+)\b|ऊपर|नीचे|भूतल|(?:पहली|दूसरी|तीसरी) मंज़?िल/gi,
    " ",
  );
  const info = details(text, locale);
  if (!info || info.rooms.length > 1) return;
  const { d, rooms } = info;
  const feature = rooms[0];
  // Furniture IDs are derived from the saved floor and original wing.
  // Resolve only a unique confirmed item, even if a room changed sides.
  const itemKinds = d.households?.length && placingObject(text) ? [] : interiorAssets.filter(
    (key) =>
      new RegExp("\\b" + key + "\\b", "i").test(text) ||
      interiors[key].label.some((label) =>
        text.toLowerCase().includes(label.toLowerCase()),
      ) ||
      (key === "wardrobe" && text.includes("अलमारी")),
  );
  const builtIn =
    feature?.kind === "living"
      ? "radio"
      : feature?.kind === "kitchen"
        ? "matka"
        : undefined;
  const furnished =
    builtIn && d.actions.includes(builtIn) ? builtIn : undefined;
  if (itemKinds.length || furnished) {
    if (itemKinds.length + Number(!!furnished) !== 1 || !base.home) return;
    const options = familyTargets(room.objects).filter((target) => {
      if (!target.interior || target.asset !== (furnished ?? itemKinds[0]))
        return false;
      const upper = target.walkId.startsWith("upper-");
      if (requested && (upper ? 2 : 1) !== requested) return false;
      const side = wings.find((w) =>
        target.walkId.replace(/^upper-/, "").startsWith(w + "-"),
      );
      return (
        !feature ||
        (side &&
          (upper ? base.home?.upper : base.home)?.[side] === feature.kind)
      );
    });
    if (options.length > 1 || (!options.length && !furnished)) return;
    const target = options[0];
    if (target)
      return {
        draft: null,
        index: -1,
        targetId: target.id,
        level: target.walkId.startsWith("upper-") ? 2 : 1,
        section: 0,
        label: target.title,
        added: [] as string[],
      };
  }
  const assets = d.actions.filter(
    (a) =>
      catalogue[a].placement === "ground" &&
      (a !== "floor" ||
        (!feature && !d.households?.length && d.actions.length === 1)),
  );
  const names = [
    ...(d.households ?? []).map(
      (key) => householdLabel("household:" + key, false)!,
    ),
    ...assets.map((a) => catalogue[a].en),
  ];
  if (names.length > 1 || (!names.length && !feature)) return;
  const name = names[0];
  const home = { ...(base.home ?? emptyHome) };
  const markers: NonNullable<HouseEdit["markers"]> = [];
  const layout = room.objects;
  const sections = new Set(layout.map(sectionOf));
  let matches: { section: number; level: number; side: Side; source: Side }[] = [];
  let roomSlot = "";
  if (feature) {
    for (const section of sections) {
      if (selectedSection !== undefined && section!==selectedSection) continue;
      const first = layout.find(
        (o) => o.asset === "marker" && sectionOf(o) === section,
      );
      const number = first?.asset === "marker" ? floorNumber(first.label) : 0;
      for (const level of number ? [number] : [1, 2]) {
        if ((named || !name) && requested && requested !== level) continue;
        const board = floorBoard(layout, section, level === 2);
        for (const wing of board?.rooms ?? []) {
          if ((wing.feature?.kind ?? wing.kind) === feature.kind)
            matches.push({ section, level, side: wing.side, source: origin(board?.level, wing.side) });
        }
      }
    }
    // Prefer the visible floor, but never invent a duplicate bedroom there
    // when the only bedroom is on another floor.
    if (requested && matches.some(m => m.level === requested))
      matches = matches.filter(m => m.level === requested);
    if (matches.length > 1 && name && sideOf(command)) {
      matches = matches.filter(m => m.side === sideOf(command));
      if (matches.length !== 1) return;
      roomSlot = " (" + matches[0].source + ")";
    }
    if (matches.length > 1) return;
  }
  const level = matches[0]?.level ?? requested ?? 1;
  if (level > 999 || (level > 1 && !feature)) return;
  if (level === 2 && !home.upper) home.upper = { ...blank };
  const title = feature && featureName({ ...feature, upper: false }, false);
  if (feature && !matches.length) {
    markers.push({
      ...marker(
        floorPrefix(level) +
          featureName({ ...feature, upper: level === 2 }, false),
      ),
      side: sideOf(command),
    });
  }
  if (!name && !markers.length) return;
  const label = title && name ? locatedName(level, title + roomSlot, name) : name;
  if (label?.length > 48) return;
  const existing = name
    ? layout.filter((o) =>
        o.asset === "marker"
          ? title
            ? o.label === label && (matches.length===0 || sectionOf(o)===matches[0].section)
            : o.label === name ||
              (!!householdModel(name) &&
                householdModel(o.label) === householdModel(name)) ||
              keepsake(o.label)?.name === name
          : !title && o.asset === assets[0],
      )
    : [];
  if (existing.length > 1) return;
  if (name && !existing.length)
    markers.push({ ...marker(label), targetSection: matches[0]?.section });
  if (existing.length && markers.length) return;
  const draft = markers.length
    ? proposeScene(room, { type: "house", home, assets: [], markers })
    : null;
  if (markers.length && !draft) return;
  const objects: Layout = draft?.objects ?? layout;
  const id = existing[0]?.id ?? markers.at(-1)?.id;
  const index = objects.findIndex((o) => o.id === id);
  const target = objects[index];
  if (!target) return;
  return {
    draft,
    index,
    targetId: draft ? undefined : target.id,
    level:
      target.asset === "marker"
        ? (keepsake(target.label)?.level ?? level)
        : level,
    section: sectionOf(target),
    label: target.asset === "marker" ? target.label : name,
    added: markers.map((m) => m.label),
  };
}
