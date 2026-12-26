import { z } from "zod";
export const assets = [
  "floor",
  "back",
  "left",
  "right",
  "neem",
  "charpai",
  "radio",
  "matka",
  "tulsi",
  "pump",
  "trunk",
  "chair",
  "lantern",
  "tea",
] as const;
export const maxObjects = assets.length + 1; // one additional charpai
export const schema = z.array(z.enum(assets)).max(maxObjects);
export type Scene = z.infer<typeof schema>;
export function propose(scene: Scene, actions: Scene) {
  const next = [...scene];
  for (const a of actions) {
    if (["left", "right", "back"].includes(a) && !next.includes("floor"))
      next.unshift("floor");
    if (
      !next.includes(a) ||
      (a === "charpai" && next.filter((x) => x === a).length < 2)
    )
      next.push(a);
  }
  return next;
}
export function fixture(input: string) {
  const s = input.toLowerCase();
  const result: Scene = [];
  if (/remove|move|delete|undo|\b(no|not|without)\b|नहीं|नही|nahi|don't|(?:^|[\s\p{P}])मत(?=$|[\s\p{P}])/u.test(s))
    return result;
  if (/floor|courtyard|a+ngan|आँगन|आंगन|फ़र्श/.test(s)) result.push("floor");
  if (/wall|de+wa+r|दीवार/.test(s)) {
    if (/three|teen|तीन|3|walls/.test(s)) result.push("back", "left", "right");
    else
      result.push(
        /left|बाई/.test(s) ? "left" : /right|दाई/.test(s) ? "right" : "back",
      );
  }
  if (/neem|tree|ped|नीम|पेड़/.test(s)) result.push("neem");
  if (/charpai|\bbeds?\b|चारपाई|खाट/.test(s)) {
    result.push("charpai");
    if (/two|\bdo\b|दो|2/.test(s)) result.push("charpai");
  }
  if (/radio|रेडियो/.test(s)) result.push("radio");
  if (/matka|matki|water pot|ghada|मटका|घड़ा|मटकी/.test(s))
    result.push("matka");
  if (/tulsi|tulasi|holy basil|तुलसी/.test(s)) result.push("tulsi");
  if (/hand[ -]?pump|हैंडपंप|हैंड पंप|नलका/.test(s)) result.push("pump");
  if (/\btrunk\b|storage chest|sandook|sanduk|संदूक|बक्सा/.test(s))
    result.push("trunk");
  if (/\b(chair|kursi)\b|कुर्सी/.test(s)) result.push("chair");
  if (/\b(lantern|la+lte+n)\b|लालटेन/.test(s)) result.push("lantern");
  if (/\b(tea|chai|kettle)\b|चाय|केतली/.test(s)) result.push("tea");
  return result;
}
