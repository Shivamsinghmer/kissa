import { it, expect } from "vitest";
import { guideBudget } from "./guideBudget";

it("limits each caller and the whole worker, then releases the next window", () => {
  const take = guideBudget(2, 3);
  expect(take("alice", 100000)).toBe(true);
  expect(take("alice", 100000)).toBe(true);
  expect(take("alice", 100001)).toBe(false);
  expect(take("bob", 110000)).toBe(true);
  expect(take("charlie", 159999)).toBe(false);
  expect(take("alice", 160000)).toBe(true);
});
