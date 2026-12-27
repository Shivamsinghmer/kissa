import { useRef, type PointerEvent } from "react";
import {
  isOpening,
  isKitchen,
  movable,
  solids,
  snap,
  type Layout,
  type Edit,
} from "../../../lib/placement/room";
import type { DemoItem } from "../../../lib/placement/markers";
import { useApp } from "../../i18n/AppProviders";
import { roomText } from "../roomText";
import { objectLabel } from "../ObjectPicker";

type Drag = {
  item: DemoItem;
  dx: number;
  dz: number;
  pointer: number;
  inverse: DOMMatrix;
};
function position(e: PointerEvent<SVGSVGElement>, inverse: DOMMatrix) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
}

export function Plan({
  items,
  selected,
  select,
  move,
}: {
  items: Layout;
  selected: string | null;
  select: (id: string) => void;
  move: (edit: Edit) => void;
}) {
  const drag = useRef<Drag | null>(null);
  const objects = solids(items),
    floor = objects.find((o) => o.asset === "floor")!;
  const [w, , d] = floor.size;
  const unit = Math.max(1.35, w / 7, d / 6);
  const { lang } = useApp();
  return (
    <svg
      aria-label={roomText(lang, "Floor plan", "नक्शा")}
      viewBox={[-w / 2 - 0.75, -d / 2 - 0.75, w + 1.5, d + 1.5].join(" ")}
      onPointerDown={(e) => {
        if (!e.isPrimary) return;
        const target = (e.target as Element).closest("[data-item]");
        const item = objects.find(
          (o) => o.id === target?.getAttribute("data-item"),
        );
        if (!item) return;
        select(item.id);
        if (!movable(item)) return;
        // On phones the review sheet changes height during a drag. Hold
        // the original scale and origin until this pointer is released.
        const inverse = e.currentTarget.getScreenCTM()!.inverse();
        const p = position(e, inverse);
        drag.current = {
          inverse,
          item,
          dx: p.x - item.x,
          dz: p.y - item.z,
          pointer: e.pointerId,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const start = drag.current;
        if (!start || start.pointer !== e.pointerId) return;
        const p = position(e, start.inverse);
        move({
          type: "move",
          id: start.item.id,
          x: snap(p.x - start.dx),
          z: snap(p.y - start.dz),
          rotation: start.item.rotation,
        });
      }}
      onLostPointerCapture={() => (drag.current = null)}
    >
      <defs>
        <pattern
          id="grid"
          width=".25"
          height=".25"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 .25V0H.25"
            fill="none"
            stroke="#c09969"
            strokeWidth=".009"
          />
        </pattern>
      </defs>
      {objects.map((o) => {
        const [width, , depth] = o.asset === "neem" ? [0.75, 0, 0.75] : o.size;
        const fill =
          o.asset === "floor"
            ? "url(#grid)"
            : movable(o)
              ? "#edcfa8"
              : "#835338";
        return (
          <g
            key={o.id}
            data-item={o.id}
            transform={"translate(" + o.x + " " + o.z + ")"}
            style={{ cursor: movable(o) ? "grab" : "pointer" }}
          >
            <rect
              x={-width / 2}
              y={-depth / 2}
              width={width}
              height={depth}
              rx=".05"
              transform={"rotate(" + (-o.rotation * 180) / Math.PI + ")"}
              fill={fill}
              stroke={selected === o.id ? "#b54424" : "#916747"}
              strokeWidth={selected === o.id ? 0.065 : 0.022}
            />
            {movable(o) && (
              <text
                y={0.07 * unit}
                fontSize={0.2 * unit}
                textAnchor="middle"
                fill="#483222"
                stroke="#fff6e6"
                strokeWidth=".07"
                paintOrder="stroke"
              >
                {objectLabel(o, lang, objects)}
              </text>
            )}
          </g>
        );
      })}
      {items.filter(isOpening).map((o) => (
        <g
          key={o.id}
          data-item={o.wallId}
          transform={"translate(" + o.x + " " + o.z + ")"}
        >
          <rect
            x={-o.size[0] / 2}
            y="-.11"
            width={o.size[0]}
            height=".22"
            transform={"rotate(" + (o.rotation ? 90 : 0) + ")"}
            fill={o.asset === "window" ? "#5d98b0" : "#f8ebd5"}
          />
          {isKitchen(o) && (
            <text y="-.16" textAnchor="middle" fontSize=".23" fill="#19534a">
              {roomText(lang, "Kitchen", "रसोई")}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
