// Reuse the saved marker format for circulation areas. The floor pattern
// is projected from the floor size, never from the marker's storage position.
export const entranceHall = "Entrance hall · Open space";
export const openSpace = "Open space";
export type Passage = typeof entranceHall | typeof openSpace;

export function passageIn(
  items: readonly { asset: string; label?: string }[],
): Passage | undefined {
  const markers = items.filter((item) => item.asset === "marker");
  if (markers.some((item) => item.label === entranceHall)) return entranceHall;
  if (markers.some((item) => item.label === openSpace)) return openSpace;
}
export function isPassage(label: string) {
  return label === entranceHall || label === openSpace ||
    /^Floor (?:[3-9]|[1-9]\d{1,2}) · Open space$/.test(label);
}

export function readPassage(input: string) {
  const area =
    /\b(?:empty|open|clear|vacant)\s+(?:space|area|passage)\b|खाली (?:जगह|स्थान)|खुली जगह|khali (?:jagah|jagha)/iu;
  const ground = input.split(
    /\b(?:upstairs|upper floor|first floor|second floor)\b|ऊपर|पहली मंज़?िल/iu,
  )[0];
  if (
    !area.test(ground) ||
    /\b(?:no|without|not|remove)\b|नहीं|हटाओ/iu.test(ground)
  )
    return { input };
  const hall = /\bhall\b|हॉल|हाल\b/iu;
  const entry =
    /\b(?:enter|entering|entrance|entry|front door|main door|gate|rectangular)\b|दरवाज़?ा|प्रवेश|घुसते|आयताकार/iu;
  const hasHall =
    hall.test(ground) &&
    entry.test(ground) &&
    !/\bdining\s+hall\b/i.test(ground);
  const passage: Passage = hasHall ? entranceHall : openSpace;
  // Join a leading direction ("on the right, a kitchen"), but retain
  // separators in a plan such as "kitchen on the right, bathroom on the left".
  const connected = (hasHall ? ground.replace(hall, " ") : ground).replace(
    /(\b(?:right|left)(?: side)?|दाईं ओर|बाईं ओर|दाएँ|बाएँ)\s*,\s*/giu,
    (pause, direction, index, source: string) => {
      const before = source.slice(0, index).split(/[,;.!?।\n]/).at(-1)!.trim();
      return /^(?:and\s*)?(?:(?:on|to|at)\s*)?(?:the)?$/i.test(before) ||
        /\b(?:space|area|passage|where|turn|go)(?:\s+(?:on|to|at|the|its))*$|जगह(?: के)?$/iu.test(before)
        ? direction + " "
        : pause;
    },
  );
  return { passage, input: connected + input.slice(ground.length) };
}
