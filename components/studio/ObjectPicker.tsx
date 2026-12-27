import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  X,
  Layers,
  Scan,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { roomText } from "./roomText";
import { catalogue } from "../../lib/catalogue";
import type { SelectionHandler } from "../../lib/contracts/scene";
import type { DemoItem } from "../../lib/placement/markers";
import { nudge } from "../../lib/placement/demo";

const arrows = [
  ["left", ArrowLeft],
  ["back", ArrowUp],
  ["forward", ArrowDown],
  ["right", ArrowRight],
] as const;

export function objectLabel(item: DemoItem, locale: string, items?: DemoItem[]) {
  if (item.asset === "marker") return item.label;
  const { en, hi } = catalogue[item.asset];
  const name = roomText(locale, en, hi);
  if (item.asset !== "charpai") return name;
  const beds = items?.filter((o) => o.asset === "charpai");
  const number = beds ? beds.findIndex((o) => o.id === item.id) + 1 : item.id.split("-").at(-1);
  return name + " " + number;
}

export default function ObjectPicker({
  items,
  selectedObjectId,
  onSelect,
  onMove,
  onFocus,
  inspecting,
  busy,
  moving,
}: {
  items: DemoItem[];
  selectedObjectId: string | null;
  onSelect: SelectionHandler;
  onFocus: () => void;
  inspecting: boolean;
  onMove: (preview: DemoItem[]) => void;
  busy: boolean;
  moving: boolean;
}) {
  const t = useTranslations("studio");
  const locale = useLocale();
  const selected = items.find((o) => o.id === selectedObjectId);
  return (
    <div className="object-picker" role="group" aria-label={t("objects")}>
      <div className="object-choice">
        <Layers size={17} aria-hidden />
        <select
          value={selectedObjectId ?? ""}
          aria-label={t("objects")}
          disabled={moving}
          onChange={(event) => onSelect(event.target.value || null)}
        >
          <option value="">{t("select")}</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {objectLabel(item, locale)}
            </option>
          ))}
        </select>
        {selected && (
          <button
            aria-pressed={inspecting}
            onClick={onFocus}
            aria-label={t("inspect")}
            title={t("inspect")}
          >
            <Scan size={18} />
          </button>
        )}
        {selected && !moving && (
          <button
            aria-label={t("clear")}
            title={t("clear")}
            onClick={() => onSelect(null)}
          >
            <X size={17} />
          </button>
        )}
      </div>
      {selected?.asset === "charpai" && (
        <div className="object-move">
          <output aria-label={t("position")}>
            X {selected.x.toFixed(2)} · Z {selected.z.toFixed(2)} {t("metre")}
          </output>
          <div role="group" aria-label={t("move")}>
            {arrows.map(([direction, Icon]) => {
              const next = nudge(items, selected.id, direction);
              return (
                <button
                  key={direction}
                  disabled={!next || busy}
                  aria-label={t(direction)}
                  title={t(direction)}
                  onClick={() => next && onMove(next)}
                >
                  <Icon size={18} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
