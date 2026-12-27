import { households } from "../../lib/placement/household";
import { markerLimit } from "../../lib/placement/markers";

export function HouseholdOptions({ hi, disabled }: { hi: boolean; disabled: boolean }) {
  const limit = hi ? `कुल ${markerLimit} निशान तक` : `${markerLimit} marker slots total`;
  return households.map(([en, hindi, entries]) => (
    <optgroup key={en} label={`${hi ? hindi : en} · ${limit}`} disabled={disabled}>
      {entries.map(([id, english, local]) => (
        <option key={id} value={"household:" + id}>{hi ? local : english}</option>
      ))}
    </optgroup>
  ));
}
