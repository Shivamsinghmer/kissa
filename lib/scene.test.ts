import { expect, it } from "vitest";
import { fixture, propose, schema } from "./scene";
it("starts empty and keeps previews isolated", () => {
  const base = [] as const;
  expect(propose([...base], fixture("ek bada aangan tha"))).toEqual(["floor"]);
  expect(base).toEqual([]);
});
it("attaches walls to one floor", () =>
  expect(propose(["floor"], fixture("तीन दीवारें"))).toEqual([
    "floor",
    "back",
    "left",
    "right",
  ]));
it("caps duplicate furniture", () =>
  expect(propose(["charpai"], fixture("Neem + two charpais"))).toEqual([
    "charpai",
    "neem",
    "charpai",
  ]));
it("rejects unexpected actions", () =>
  expect(schema.safeParse(["DELETE"]).success).toBe(false));
it("ignores unsupported memories", () => expect(fixture("a lake")).toEqual([]));
