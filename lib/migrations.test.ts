import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const sql = (name: string) =>
  readFileSync(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8");

// Two shapes of the same mistake, both found while wiring the shared room:
// a uniqueness rule that membership events cannot satisfy, and a function
// overload that silently shadows the newer one. Neither shows up until a
// second person joins a room, so they are pinned here.
it("lets membership events share the room's revision", () => {
  const membership = sql("202612251200_membership.sql");
  const table = /create table public\.room_events \(([\s\S]*?)\n\);/.exec(membership);
  expect(table).not.toBeNull();
  expect(table![1]).not.toMatch(/unique \(/);
  expect(membership).toMatch(/create unique index room_events_layout_revision_once/);
  expect(membership).toMatch(/where kind in \('create','accept','undo'\)/);
});

it("drops the two-argument decide function before adding the object flag", () => {
  const objects = sql("202612251400_scene_objects_realtime.sql");
  const drop = objects.indexOf("drop function if exists public.kissa_decide_proposal(uuid, text)");
  const create = objects.indexOf("create or replace function public.kissa_decide_proposal(");
  expect(drop).toBeGreaterThan(-1);
  expect(create).toBeGreaterThan(-1);
  expect(drop).toBeLessThan(create);
});
