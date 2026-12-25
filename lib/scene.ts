import { z } from "zod";
export const assets = [
  "floor",
  "back",
  "left",
  "right",
  "neem",
  "charpai",
  "radio",
] as const;
export const schema = z.array(z.enum(assets)).max(8);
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
  if (/remove|move|delete|undo|\b(no|not|without)\b|नहीं|nahi|don't/.test(s))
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
  return result;
}
