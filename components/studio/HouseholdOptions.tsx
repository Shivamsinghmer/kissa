import { households } from "../../lib/placement/household";

export function HouseholdOptions({ hi, disabled, everyday = false, limit }: { hi: boolean; disabled: boolean; everyday?: boolean; limit?: number }) {
  const suffix = limit ? (hi ? ` · कुल ${limit} निशान तक` : ` · ${limit} marker slots total`) : "";
  return households.filter(([en]) => everyday || en !== "Everyday essentials").map(([en, hindi, entries]) => (
    <optgroup key={en} label={(hi ? hindi : en) + suffix} disabled={disabled}>
      {entries.map(([id, english, local]) => (
        <option key={id} value={"household:" + id}>{hi ? local : english}</option>
      ))}
    </optgroup>
  ));
}
