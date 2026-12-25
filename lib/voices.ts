/**
 * The scene as an index into a family's voices.
 *
 * Every object in the room is owned by the person who described it. Tapping an
 * object plays that person's voice in the language they spoke, with the other
 * language beneath. Objects nobody has described yet stay as faint outlines
 * until someone speaks about them, so the room fills in as the family talks.
 *
 * This file holds the demo cast. A live room reads the same shape from
 * room_stories (see lib/server/memories.ts); the ids match the object ids the
 * scene draws.
 */
import type { Language } from "./languages";
import type { Scene } from "./scene";

export type VoiceMemory = {
  objectId: string;
  speaker: string;
  relation: string;
  language: Language;
  original: string;
  translation: string;
  when: string;
  seconds: number;
  /** A real audio file for the demo, when one exists. */
  audio?: string;
  /** How this voice is produced, so the card can say which it is. */
  kind: "demo-sarvam" | "browser";
};

/** The room a first-time visitor lands in: a courtyard that already has voices. */
export const demoRoom: Scene = ["floor", "neem", "charpai", "charpai", "radio"];

export const demoVoices: VoiceMemory[] = [
  {
    objectId: "neem-1",
    speaker: "Nani",
    relation: "your grandmother",
    language: "hi",
    original: "यह नीम मैंने लगाया था, जब तुम्हारी माँ छोटी थी।",
    translation: "I planted this neem when your mother was small.",
    when: "March 1998",
    seconds: 7,
    audio: "/demo/nani-neem.wav",
    kind: "demo-sarvam",
  },
  {
    objectId: "charpai-1",
    speaker: "Papa",
    relation: "your father",
    language: "hi",
    original: "इस चारपाई पर दादा जी दोपहर में सोते थे।",
    translation: "Grandfather slept on this charpai in the afternoons.",
    when: "June 1984",
    audio: "/demo/papa-charpai.wav",
    kind: "demo-sarvam",
    seconds: 5,
  },
  {
    objectId: "radio-1",
    speaker: "Chacha",
    relation: "your uncle",
    language: "hi",
    original: "शाम को इसी रेडियो पर विविध भारती चलती थी।",
    translation: "In the evenings this radio played Vividh Bharati.",
    when: "1989",
    audio: "/demo/chacha-radio.wav",
    kind: "demo-sarvam",
    seconds: 6,
  },
  {
    objectId: "floor-1",
    speaker: "Ma",
    relation: "your mother",
    language: "hi",
    original: "आँगन में सुबह पानी छिड़का जाता था, धूल बैठ जाती थी।",
    translation: "We sprinkled the courtyard each morning so the dust would settle.",
    when: "every summer",
    audio: "/demo/ma-aangan.wav",
    kind: "demo-sarvam",
    seconds: 6,
  },
];

export type SceneObject = {
  id: string;
  asset: Scene[number];
  index: number;
};

/** Stable object ids: the second charpai is charpai-2, never just "charpai". */
export function objectIds(items: Scene): SceneObject[] {
  const seen: Record<string, number> = {};
  return items.map((asset) => {
    const index = (seen[asset] ?? 0) + 1;
    seen[asset] = index;
    return { id: asset + "-" + index, asset, index };
  });
}

export type Person = {
  name: string;
  relation: string;
  language: Language;
  objectIds: string[];
};

/** Who remembers what, in the order the room tells it. */
export function people(voices: VoiceMemory[] = demoVoices): Person[] {
  const byName = new Map<string, Person>();
  for (const voice of voices) {
    const person = byName.get(voice.speaker) ?? {
      name: voice.speaker,
      relation: voice.relation,
      language: voice.language,
      objectIds: [],
    };
    person.objectIds.push(voice.objectId);
    byName.set(voice.speaker, person);
  }
  return [...byName.values()];
}

export function voiceFor(objectId: string, voices: VoiceMemory[] = demoVoices) {
  return voices.find((voice) => voice.objectId === objectId) ?? null;
}

export function describedIds(items: Scene, voices: VoiceMemory[] = demoVoices) {
  return new Set(
    objectIds(items)
      .filter((object) => voiceFor(object.id, voices))
      .map((object) => object.id),
  );
}

/** Position of each object, so the panel and the outline agree with the draw. */
export const positions: Record<string, [number, number, number]> = {
  "neem-1": [-2.5, 0, -1.7],
  "charpai-1": [-1.5, 0, 0],
  "charpai-2": [-1.5, 0, 1.75],
  "radio-1": [2, 0, 1],
  "floor-1": [0, 0, 0],
  "back-1": [0, 0, -3],
  "left-1": [-4, 0, 0],
  "right-1": [4, 0, 0],
};
