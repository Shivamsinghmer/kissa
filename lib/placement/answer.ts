import type { VoiceMemory } from "../voices";

/** What the room can answer: one memory, and the words in the question that it
 * actually answers. No memory means the room has nothing to say, and the
 * studio says so instead of inventing an answer. */
export type Answer = {
  memory: VoiceMemory;
  matched: string[];
};

// Words that carry no meaning on their own in either language the demo speaks.
const stop = new Set([
  "the", "and", "was", "were", "who", "what", "when", "where", "why", "how",
  "did", "does", "this", "that", "these", "those", "there", "here", "with",
  "from", "about", "tell", "you", "your", "our", "their", "his", "her", "its",
  "for", "are", "can", "could", "would", "should", "has", "have", "had", "been",
  "room", "house", "home", "place", "remember", "remembered", "memory",
  "क्या", "कौन", "कहाँ", "कहां", "कब", "कैसे", "क्यों", "था", "थी", "थे",
  "में", "का", "की", "के", "को", "यह", "वह", "ये", "वो", "तुम", "तुम्हारा",
  "तुम्हारी", "मैं", "मेरा", "मेरी", "और", "है", "हैं", "पर", "से", "कोई",
  "बारे", "बताओ", "कमरा", "घर", "आँगन", "आंगन",
]);

/** Split a question or a memory into the words worth matching, keeping the
 * script it was written in so Hindi questions match Hindi memories. */
export function words(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKC")
    // Marks stay inside the word: Devanagari vowel signs are marks, not letters.
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((word) => word.length > 2 && !stop.has(word));
}

const text = (memory: VoiceMemory) =>
  [
    memory.original,
    memory.translation,
    memory.speaker,
    memory.relation,
    memory.when,
    memory.objectId.replace(/-\d+$/, ""),
  ].join(" ");

/** Answer only from what the family actually said. The strongest memory wins;
 * a tie keeps the earlier one, so the answer is stable rather than arbitrary. */
export function askRoom(
  question: string,
  memories: VoiceMemory[],
): Answer | null {
  const asked = words(question);
  if (!asked.length) return null;
  const seen = memories.map((memory) => new Set(words(text(memory))));
  let best: Answer | null = null;
  let bestScore = 0;
  memories.forEach((memory, index) => {
    const matched = asked.filter((word) => seen[index].has(word));
    if (!matched.length) return;
    // A word only one memory contains is worth more than a word they share.
    const score = matched.reduce(
      (total, word) =>
        total + (seen.filter((said) => said.has(word)).length === 1 ? 2 : 1),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = { memory, matched };
    }
  });
  return best;
}
