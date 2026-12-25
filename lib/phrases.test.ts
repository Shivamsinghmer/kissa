import { it, expect } from "vitest";
import { fixture, type Scene } from "./scene";
// Synthetic fixture examples. Empty arrays are unsupported requests, never deletions.
const cases: Array<[string, string, Scene]> = [
  ["en", "The courtyard was large", ["floor"]],
  ["hi", "बीच में आँगन था", ["floor"]],
  ["mixed", "Ek bada aangan tha", ["floor"]],
  ["en", "Three walls", ["back", "left", "right"]],
  ["hi", "तीन दीवारें", ["back", "left", "right"]],
  ["mixed", "Teen taraf deewarein thi", ["back", "left", "right"]],
  ["en", "A left wall", ["left"]],
  ["en", "A right wall", ["right"]],
  ["hi", "नीम का पेड़ था", ["neem"]],
  ["mixed", "Ek kone mein ped tha", ["neem"]],
  ["en", "A tree and two beds", ["neem", "charpai", "charpai"]],
  ["hi", "दो चारपाई थीं", ["charpai", "charpai"]],
  ["mixed", "Ped ke neeche do charpai thi", ["neem", "charpai", "charpai"]],
  ["hi", "एक खाट थी", ["charpai"]],
  ["en", "A small radio", ["radio"]],
  ["hi", "रेडियो था", ["radio"]],
  ["mixed", "Ek radio tha", ["radio"]],
  ["hi", "नहीं, चारपाई उधर थी", []],
  ["mixed", "Nahi, charpai rasoi ke paas thi", []],
  ["en", "Remove the radio", []],
  ["en", "There was no radio", []],
  ["hi", "रेडियो नहीं था", []],
  ["en", "The bedroom was bright", []],
  ["en", "Move the bed", []],
];
it.each(cases)("%s — %s", (_, phrase, expected) =>
  expect(fixture(phrase)).toEqual(expected),
);
