import { expect, it } from "vitest";
import { askRoom, words } from "./answer";
import { demoVoices } from "../voices";

it("answers from the memory that holds the words asked about", () => {
  const answer = askRoom("who planted the neem?", demoVoices);
  expect(answer).not.toBeNull();
  expect(answer!.memory.objectId).toBe("neem-1");
  expect(answer!.matched).toContain("neem");
});

it("answers a Hindi question from a Hindi memory", () => {
  const answer = askRoom("नीम किसने लगाया था?", demoVoices);
  expect(answer).not.toBeNull();
  expect(answer!.memory.language).toBe("hi");
  expect(answer!.memory.objectId).toBe("neem-1");
});

it("can answer by the person rather than the object", () => {
  const answer = askRoom("what does Nani say?", demoVoices);
  expect(answer).not.toBeNull();
  expect(answer!.memory.speaker).toBe("Nani");
});

it("says nothing when nobody described what was asked about", () => {
  expect(askRoom("who built the aeroplane?", demoVoices)).toBeNull();
  expect(askRoom("", demoVoices)).toBeNull();
  expect(askRoom("the and what", demoVoices)).toBeNull();
});

it("drops the words that carry no meaning on their own", () => {
  expect(words("Who planted the neem tree?")).toEqual(["planted", "neem", "tree"]);
  expect(words("क्या नीम किसने लगाया था?")).toEqual(["नीम", "किसने", "लगाया"]);
});
