"use client";

import { useRef, useState, type PointerEvent } from "react";
import { isPassage, passageIn, entranceHall } from "../../../lib/placement/passage";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Move,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  floorBoard,
  withinRoom,
  type Shift,
} from "../../../lib/placement/floorBoard";
import { featureFor, featureName } from "../../../lib/placement/homeFeatures";
import { type Side } from "../../../lib/placement/arrangement";
import {
  fits,
  movable,
  sectionItems,
  snap,
  solids,
  type Layout,
} from "../../../lib/placement/room";
import { rooms } from "../../../lib/placement/home";
import { interiors } from "../../../lib/placement/interiors";
import { catalogue } from "../../../lib/catalogue";
import { useApp } from "../../i18n/AppProviders";
import { objectLabel } from "../ObjectPicker";
import { roomText } from "../roomText";
import s from "./arrange.module.css";

type Token = {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  type: "loose" | "piece" | "wing";
  side?: Side;
  rotation?: number;
};
type Drag = {
  id: number;
  token: Token;
  inverse: DOMMatrix;
  dx: number;
  dz: number;
  x: number;
  y: number;
};
type Ghost = { token: Token; x: number; z: number; shift: Shift | null };
type Props = {
  layout: Layout;
  section: number;
  upper: boolean;
  locked: boolean;
  submit: (shift: Shift) => void;
};

export function ArrangePlan({ layout, section, upper, locked, submit }: Props) {
  const { lang } = useApp();
  const hi = lang === "hi";
  const t = (en: string, hindi: string) => roomText(lang, en, hindi);
  const drag = useRef<Drag | null>(null);
  const [ghost, paint] = useState<Ghost | null>(null);
  const [picked, pick] = useState<string>();
  const [blocked, block] = useState(false);
  const [zoom, enlarge] = useState<Side | "yard">();
  const board = floorBoard(layout, section, upper);
  if (!board) return null;
  const items = sectionItems(layout, section);
  const passage = !upper && passageIn(items);
  const objects = solids(items);
  const { width: w, depth: d } = board;
  const wings: Token[] = board.rooms.map((r) => ({
    ...r,
    type: "wing",
    id: "wing-" + r.side,
    name: [r.feature
      ? featureName({ ...r.feature, upper: false }, hi)
      : r.occupied
        ? t(rooms[r.kind][0], rooms[r.kind][1])
        : t("Empty", "खाली"),
        ...Array.from(board.inside.values()).filter(v=>v.side===r.side && v.upper===upper).map(v=>v.item.label)
      ].join(" · "),
  }));
  const pieces: Token[] = board.pieces.map((p) => {
    const labels =
      p.asset in interiors
        ? interiors[p.asset as keyof typeof interiors].label
        : null;
    const obj =
      p.asset === "matka" || p.asset === "radio" ? catalogue[p.asset] : null;
    return {
      ...p,
      side: p.room.side,
      id: p.key,
      type: "piece",
      name: labels
        ? t(labels[0], labels[1])
        : obj
          ? t(obj.en, obj.hi)
          : p.asset,
    };
  });
  if (!upper)
    for (const o of objects) {
      if (!movable(o) || board.inside.has(o.id) || (o.asset === "marker" && (featureFor(o.label) || isPassage(o.label))))
        continue;
      const size = o.asset === "neem" ? [0.62, 1, 0.62] : o.size;
      pieces.push({
        type: "loose",
        id: o.id,
        name: objectLabel(o, lang, objects),
        x: o.x,
        z: o.z,
        w: size[0],
        d: size[2],
        rotation: o.rotation,
      });
    }
  const selected = [...pieces, ...wings].find((p) => p.id === picked);
  const focus =
    zoom === "yard" ? { x: 0, z: 0, w, d } : wings.find((r) => r.side === zoom);
  const bounds = focus
    ? [
        focus.x - focus.w / 2 - 0.4,
        focus.z - focus.d / 2 - 0.4,
        focus.w + 0.8,
        focus.d + 0.8,
      ]
    : [-w / 2 - 4.45, -d / 2 - 5.32, w + 8.9, d + 5.85];
  function target(token: Token, x: number, z: number): Ghost {
    x = snap(x);
    z = snap(z);
    let shift: Shift | null = null;
    if (token.type === "wing") {
      const to = wings.find(
        (r) =>
          Math.abs(r.x - x) <= r.w / 2 &&
          z >= r.z - r.d / 2 - 1.15 &&
          z <= r.z + r.d / 2,
      );
      if (to && to.side !== token.side)
        shift = { type: "wing", from: token.side!, to: to.side! };
    } else if (token.type === "piece") {
      if (withinRoom(board!, token.id, x, z))
        shift = { type: "piece", key: token.id, x, z };
    } else {
      if (fits(items.map((o) => (o.id === token.id ? { ...o, x, z } : o))))
        shift = {
          type: "loose",
          id: token.id,
          x,
          z,
          rotation: token.rotation ?? 0,
        };
    }
    return { token, x, z, shift };
  }
  function finish(g: Ghost) {
    if (locked) return;
    if (!g.shift) {
      block(true);
      return;
    }
    block(false);
    if (g.shift.type === "wing") pick("wing-" + g.shift.to);
    if (g.shift.type === "wing" || g.x !== g.token.x || g.z !== g.token.z)
      submit(g.shift);
  }
  function update(e: PointerEvent<SVGSVGElement>) {
    const start = drag.current;
    if (
      !start ||
      start.id !== e.pointerId ||
      locked ||
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4
    )
      return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(start.inverse);
    return target(start.token, p.x - start.dx, p.y - start.dz);
  }
  function cancel() {
    drag.current = null;
    paint(null);
  }
  const hint = locked
    ? t("Review the layout", "नक्शा देखें")
    : blocked || (ghost && !ghost.shift)
      ? t(
          "Not enough space. Try another spot.",
          "यहाँ जगह नहीं है। दूसरी जगह चुनें।",
        )
      : ghost
        ? t("Release to preview", "झलक के लिए छोड़ें")
        : selected?.type === "wing"
          ? t(
              "Drop on another room or an empty space",
              "दूसरे कमरे या खाली जगह पर छोड़ें",
            )
          : t("Drag a piece or a room name", "सामान या कमरे का नाम खींचें");
  return (
    <div className={s.board}>
      <svg
        aria-label={t("Floor plan", "नक्शा")}
        viewBox={bounds.join(" ")}
        onPointerDown={(e) => {
          if (locked || !e.isPrimary || e.button !== 0) return;
          const id = (e.target as Element)
            .closest("[data-item]")
            ?.getAttribute("data-item");
          const token = [...pieces, ...wings].find((p) => p.id === id);
          block(false);
          if (!token || (!token.side && token.type === "wing")) return;
          const inverse = e.currentTarget.getScreenCTM()?.inverse();
          if (!inverse) return;
          pick(token.id);
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
          drag.current = {
            id: e.pointerId,
            token,
            inverse,
            dx: token.type === "wing" ? 0 : p.x - token.x,
            dz: token.type === "wing" ? 0 : p.y - token.z,
            x: e.clientX,
            y: e.clientY,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.pointerId === drag.current?.id) paint(update(e));
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== drag.current?.id) return;
          const g = update(e);
          cancel();
          if (g) finish(g);
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <defs>
          <pattern
            id="plan-grid"
            width=".5"
            height=".5"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 .5V0H.5"
              fill="none"
              stroke="#dccaae"
              strokeWidth=".025"
            />
          </pattern>
        </defs>
        <rect
          x={-w / 2}
          y={-d / 2}
          width={w}
          height={d}
          fill="#fffaee"
          stroke="#785340"
          strokeWidth=".08"
        />
        <rect
          x={-w / 2}
          y={-d / 2}
          width={w}
          height={d}
          fill="url(#plan-grid)"
        />
        {passage && <g textAnchor="middle" fontSize=".46" fontWeight="600" fill="#24483e" pointerEvents="none">
          <rect x={-w/2+.09} y={-d/2+.09} width={w-.18} height={d-.18} fill="#f1edd8"/>
          {passage===entranceHall && <>
            <rect x={-w/2+.09} y={0} width={w-.18} height={d/2-.09} fill="#f0c5a6"/>
            <text y={d/4+.12} fill="#71321c">{t("Entrance hall","प्रवेश हॉल")}</text>
          </>}
          <text y={-d/4+.12}>{t("Open space","खाली जगह")}</text>
          <path d="M0 .58V-.58M-.22 -.36L0 -.58L.22 -.36" fill="none" stroke="#246450" strokeWidth=".055"/>
        </g>}
        {wings.map((r, i) => {
          const active = board.rooms[i].occupied;
          const over =
            ghost?.shift?.type === "wing" && ghost.shift.to === r.side;
          return (
            <g key={r.id} transform={`translate(${r.x} ${r.z})`}>
              <rect
                x={-r.w / 2}
                y={-r.d / 2}
                width={r.w}
                height={r.d}
                rx=".12"
                fill={over ? "#b6dcc5" : active ? "#fff8e7" : "#f4e7cf"}
                stroke={over ? "#126857" : active ? "#704830" : "#b49776"}
                strokeWidth=".09"
                strokeDasharray={active ? undefined : ".2 .13"}
              />
              <rect
                x={-r.w / 2}
                y={-r.d / 2}
                width={r.w}
                height={r.d}
                fill="url(#plan-grid)"
              />
              <g
                data-item={active && !locked ? r.id : undefined}
                transform={`translate(0 ${-r.d / 2 - 0.63})`}
              >
                <rect
                  x="-1.63"
                  y="-.43"
                  width="3.26"
                  height=".86"
                  rx=".32"
                  fill={
                    picked === r.id ? "#ac3b15" : active ? "#25493f" : "#ead9be"
                  }
                />
                <text
                  y=".12"
                  fontSize=".36"
                  fill={active ? "white" : "#866846"}
                >
                  {r.name}
                </text>
              </g>
            </g>
          );
        })}
        {pieces.map((p) => {
          const active = ghost?.token.id === p.id;
          const x = active ? ghost.x : p.x,
            z = active ? ghost.z : p.z;
          return (
            <g
              key={p.id}
              data-item={locked ? undefined : p.id}
              data-piece={p.name}
              transform={`translate(${x} ${z})`}
            >
              <rect
                x={-p.w / 2}
                y={-p.d / 2}
                width={p.w}
                height={p.d}
                rx=".07"
                transform={`rotate(${(-(p.rotation ?? 0) * 180) / Math.PI})`}
                fill={
                  active
                    ? ghost.shift
                      ? "#addac2"
                      : "#ef9b80"
                    : picked === p.id
                      ? "#ffd087"
                      : "#f1d2a6"
                }
                stroke={
                  active && !ghost.shift
                    ? "#a22e11"
                    : picked === p.id
                      ? "#126857"
                      : "#98613e"
                }
                strokeWidth={picked === p.id ? ".08" : ".036"}
              />
              <text
                fontSize=".27"
                y=".09"
                fill="#472d20"
                stroke="#fff2d9"
                strokeWidth=".05"
                paintOrder="stroke"
                textLength={
                  p.name.length * 0.15 > p.w - 0.06
                    ? Math.max(0.43, p.w - 0.06)
                    : undefined
                }
                lengthAdjust="spacingAndGlyphs"
              >
                {p.name}
              </text>
            </g>
          );
        })}
        {ghost?.token.type === "wing" && (
          <g
            pointerEvents="none"
            transform={`translate(${ghost.x} ${ghost.z})`}
          >
            <rect
              x="-1.74"
              y="-.46"
              width="3.48"
              height=".92"
              rx=".35"
              fill={ghost.shift ? "#156552" : "#a43814"}
            />
            <text fontSize=".35" y=".12" fill="white">
              {ghost.token.name}
            </text>
          </g>
        )}
      </svg>
      <div className={s.info} data-error={blocked || (!!ghost && !ghost.shift)}>
        <Move size={15} />
        <span role="status">{hint}</span>
      </div>
      {!locked && (
        <div className={s.tools}>
          <select
            aria-label={t("Move a room or object", "कमरा या सामान खिसकाएँ")}
            value={picked ?? ""}
            onChange={(e) => {
              pick(e.target.value);
              block(false);
              enlarge(undefined);
            }}
          >
            <option value="">
              {t("Choose what to move", "क्या खिसकाएँ?")}
            </option>
            {[
              ...wings.filter((_, i) => board.rooms[i].occupied),
              ...pieces,
            ].map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.side
                  ? " · " +
                    t(
                      p.side === "back"
                        ? "Back"
                        : p.side === "left"
                          ? "Left"
                          : "Right",
                      p.side === "back"
                        ? "पीछे"
                        : p.side === "left"
                          ? "बाएँ"
                          : "दाएँ",
                    )
                  : ""}
              </option>
            ))}
          </select>
          {selected && selected.type !== "wing" && (
            <>
              <button
                aria-label={
                  zoom ? t("Zoom out", "छोटा करें") : t("Zoom in", "बड़ा करें")
                }
                onClick={() =>
                  enlarge(zoom ? undefined : (selected.side ?? "yard"))
                }
              >
                {zoom ? <ZoomOut /> : <ZoomIn />}
              </button>
              {(
                [
                  [ArrowLeft, -1, 0, "Left", "बाएँ"],
                  [ArrowUp, 0, -1, "Up", "ऊपर"],
                  [ArrowDown, 0, 1, "Down", "नीचे"],
                  [ArrowRight, 1, 0, "Right", "दाएँ"],
                ] as const
              ).map(([Icon, dx, dz, en, hn]) => (
                <button
                  key={en}
                  aria-label={t(en, hn) + " 25 cm"}
                  onClick={() =>
                    finish(
                      target(
                        selected,
                        selected.x + dx * 0.25,
                        selected.z + dz * 0.25,
                      ),
                    )
                  }
                >
                  <Icon />
                </button>
              ))}
            </>
          )}
          {selected?.type === "wing" &&
            wings
              .filter((r) => r.id !== selected.id)
              .map((r) => (
                <button
                  key={r.id}
                  onClick={() => finish(target(selected, r.x, r.z))}
                >
                  {r.side === "left"
                    ? t("Left", "बाएँ")
                    : r.side === "right"
                      ? t("Right", "दाएँ")
                      : t("Back", "पीछे")}
                </button>
              ))}
        </div>
      )}
    </div>
  );
}
