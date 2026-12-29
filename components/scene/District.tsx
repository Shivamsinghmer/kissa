import { useMemo, useEffect } from "react";
import * as T from "three";
import { stairPoint, outerZ } from "../../lib/placement/walkLevels";
import {
  type Home,
  houseWalls,
  rise,
  centers,
  wings,
  rooms,
} from "../../lib/placement/home";

const colors = { ochre: "#f0bb76", rose: "#dc8669", blue: "#7ebfc4" };
const wood = "#753b25",
  brick = "#a3412c",
  trim = "#fff0c5",
  teal = "#18635f",
  glass = "#244044",
  gold = "#ffb621";
type Kind = "cube" | "leaf" | "pole" | "roof";
type Shape = [T.Matrix4, T.Color];
// Static scenery is batched by geometry, including all trim and railings.
function landscape(base: Home, map: boolean, storeys: Home[], current: number, hasRoof: boolean) {
  const top = storeys.length - 1 + Number(hasRoof);
  const tower = storeys.length>1;
  let home = base,
    elevation = 0;
  const groups: Record<Kind, Shape[]> = {
    cube: [],
    leaf: [],
    pole: [],
    roof: [],
  };
  const city = home.setting === "city",
    paint = colors[home.finish];
  function shape(
    kind: Kind,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ"));
    groups[kind].push([
      new T.Matrix4().compose(
        new T.Vector3(x, y + elevation, z),
        q,
        new T.Vector3(w, h, d),
      ),
      new T.Color(color),
    ]);
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    shape("cube", c, x, y, z, w, h, d, rz, ry, rx);
  }
  function pole(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    shape("pole", c, x, y, z, r, h, r);
  }
  const lane = city ? "#66686c" : "#dcad73";
  box(city ? "#bca888" : "#a2ac5c", 0, -0.19, 0, 170, 0.32, 170);
  box(lane, 0, -0.052, 8, 90, 0.1, 7.2);
  for (const z of [3.74, 12.04])
    box(city ? "#c5b69f" : "#dabb8c", 0, -0.034, z, 78, 0.06, 1.56);
  for (const x of [-11, 11]) box(lane, x, -0.051, -6, 5, 0.09, 22);
  box(lane, 0, -0.051, -10, 24, 0.09, 5);
  if (city)
    for (let i = -12; i <= 12; i++)
      box("#f9e8ba", i * 3, 0.002, 8, 1.6, 0.008, 0.12);
  else
    for (let i = -45; i <= 45; i++)
      box(i % 2 ? "#748f3e" : "#8e9c34", i * 1.2, -0.045, -29, 1, 0.12, 15);
  // Kerbs, street trees, and the flower cart on the west side of the lane.
  for (let i = -36; i < 37; i++) {
    box(
      city && i % 2 ? "#4f5254" : city ? "#ecd895" : "#ca9964",
      i,
      0.038,
      11.62,
      0.97,
      0.093,
      0.16,
    );
    if (Math.abs(i) > 1 && Math.abs(i) !== 11)
      box(
        city && i % 2 ? "#655d53" : "#deb782",
        i,
        0.03,
        4.26,
        0.97,
        0.075,
        0.17,
      );
  }
  for (const x of [-6.7, 6.7]) {
    if (home.upper && x > 0) continue;
    for (const side of [-1, 1]) {
      pole(brick, x + side * 0.34, 0.24, 3.49, 0.236, 0.48);
      pole(wood, x + side * 0.34, 0.47, 3.49, 0.248, 0.08);
      for (let j = 0; j < 7; j++)
        shape(
          "leaf",
          j % 2 ? "#55743d" : "#739237",
          x + side * 0.34 + 0.15 * Math.sin(j * 2),
          0.67 + 0.066 * j,
          3.49 + 0.15 * Math.cos(j * 2),
          0.14,
          0.28,
          0.15,
          Math.sin(j * 2) * 0.75,
        );
    }
  }
  for (const x of [-8.2, 17.5]) {
    box(teal, x, 0.67, 5.05, 2.33, 0.29, 1.09);
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        pole(wood, x + i * 1.04, 1.58, 5.05 + j * 0.43, 0.035, 1.84);
        shape(
          "pole",
          "#373435",
          x + i * 0.78,
          0.34,
          5.05 + j * 0.527,
          0.352,
          0.096,
          0.352,
          0,
          0,
          Math.PI / 2,
        );
        shape(
          "pole",
          "#d89f44",
          x + i * 0.78,
          0.34,
          5.05 + j * 0.588,
          0.237,
          0.02,
          0.237,
          0,
          0,
          Math.PI / 2,
        );
      }
    }
    for (let i = -6; i <= 6; i++) {
      box(
        i % 2 ? brick : "#f9d593",
        x + i * 0.205,
        2.37,
        5.05,
        0.206,
        0.084,
        1.45,
        0,
        0,
        -0.12,
      );
      for (let j = 0; j < 4; j++) {
        shape(
          "leaf",
          i < 0 ? gold : "#d13e21",
          x + i * 0.166,
          0.884 + Math.sin(i * 4) * 0.024,
          4.72 + j * 0.21,
          0.122,
          0.11,
          0.12,
        );
      }
    }
  }
  function tree(x: number, z: number, i: number) {
    const h = 3.56 + Math.cos(i * 45) * 0.38;
    pole("#664329", x, h / 2, z, 0.18, h);
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4;
      shape(
        "leaf",
        ["#516e39", "#71913b", "#95a94c", "#5d8140"][(i + j) % 4],
        x + Math.cos(a),
        h + 0.39 * (j % 4),
        z + Math.sin(a),
        1.25,
        1.18,
        1.25,
      );
    }
  }
  function windowAt(x: number, y: number, z: number, dir: number) {
    box(wood, x, y, z, 1.24, 1.53, 0.139);
    box(glass, x, y, z + dir * 0.074, 1.02, 1.28, 0.055);
    for (const offset of [-0.42, 0, 0.42])
      box(trim, x + offset, y, z + dir * 0.112, 0.047, 1.33, 0.044);
    for (const rise of [-0.36, 0, 0.36])
      box(teal, x, y + rise, z + dir * 0.132, 1.1, 0.035, 0.034);
    box(trim, x, y + 0.83, z + dir * 0.15, 1.57, 0.107, 0.55);
    box(trim, x, y - 0.776, z + dir * 0.04, 1.34, 0.095, 0.31);
  }
  function house(x: number, z: number, dir: number, i: number) {
    const floors = city ? 3 + ((i * 7) % 5) : 1 + (i % 4 === 1 ? 1 : 0);
    const c = [
      "#dfa163",
      "#7eaca6",
      "#d9775b",
      "#efd7a5",
      "#c6928b",
      "#e4b956",
    ][i % 6];
    const h = floors * 3.2;
    box(c, x, h / 2, z - dir * 2.81, 6.9, h, 5.62);
    box(brick, x, 0.25, z, 6.91, 0.5, 0.1);
    for (let j = 0; j < floors; j++) {
      const y = j * 3.2;
      for (const k of [-2.15, 2.15]) windowAt(x + k, y + 1.6, z, dir);
      box(trim, x, y + 3.13, z, 7.14, 0.18, 0.4);
      box(wood, x, y + 1.18, z, 0.99, 2.36, 0.14);
      for (const s of [-0.21, 0.21])
        box(teal, x + s, y + 1.18, z + dir * 0.09, 0.39, 2.18, 0.09);
      if (j > 0) {
        box(trim, x, y + 0.03, z + dir * 0.54, 3.8, 0.18, 1.22);
        box(teal, x, y + 1.05, z + dir * 1.11, 3.8, 0.074, 0.067);
        for (let r = -8; r <= 8; r++)
          box(teal, x + r * 0.22, y + 0.55, z + dir * 1.11, 0.046, 1, 0.043);
      }
    }
    if (!city) {
      for (const side of [-1, 1]) {
        box(
          brick,
          x + side * 1.84,
          h + 0.56,
          z - dir * 2.77,
          3.93,
          0.16,
          6.56,
          -0.324 * side,
        );
        for (let k = 0; k < 14; k++)
          box(
            "#cd6437",
            x + side * 1.84,
            h + 0.65,
            z - dir * 2.77 + (0.25 + k * 0.46 - 3.2),
            3.96,
            0.055,
            0.08,
            -0.324 * side,
          );
      }
    } else {
      pole("#3d4041", x + 1.85, h + 0.88, z - dir, 0.77, 1.76);
      for (let k = 0; k < 4; k++)
        pole("#282c2e", x + 1.85, h + 0.32 + k * 0.4, z - dir, 0.8, 0.08);
    }
    if (dir === -1 && Math.abs(x) < 25) {
      for (let k = -5; k <= 5; k++)
        box(
          k % 2 ? trim : i % 2 ? brick : teal,
          x + k * 0.53,
          2.55,
          z - 0.68,
          0.54,
          0.11,
          1.59,
          0,
          0,
          -0.29,
        );
      box(wood, x, 0.435, z - 0.69, 4.9, 0.87, 0.72);
      for (let k = -7; k <= 7; k++)
        shape(
          "leaf",
          k % 3 ? gold : "#c8421e",
          x + k * 0.29,
          0.96,
          z - 0.71,
          0.184,
          0.15,
          0.19,
        );
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 7.65;
    house(x, 13.7, -1, i);
    if (Math.abs(x) > 13) house(x, 2.7, 1, i + 3);
    house(x, -13.46, 1, i + 5);
    if (!city || i % 2 === 0) tree(x + 3.56, 12.77, i);
    if (Math.abs(x) > 13) tree(x - 3.4, 3.21, i + 1);
  }
  for (const x of home.upper
    ? [-9.1, 9.1, -7.1, 7.1]
    : [-8.35, 8.35, -5.8, 6.8])
    tree(x, -5, Math.abs(Math.floor(x)));
  for (const x of [-5.64, 5.64]) {
    if (home[x < 0 ? "left" : "right"] === "none" && !home.upper) {
      tree(x, 0, 1);
      box("#789842", x, -0.03, 0, 3, 0.1, 6);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 8 + 3.4;
    if (home.upper && (i === 0 || i === -1)) continue;
    pole("#615b51", x, 2.98, 4.05, 0.075, 5.96);
    box(wood, x, 5.63, 4.05, 0.19, 0.12, 1.25);
    for (const z of [3.64, 4.47])
      for (let j = 0; j < 10; j++) {
        const a = 5.7 - 0.69 * Math.sin((j * Math.PI) / 10),
          b = 5.7 - 0.69 * Math.sin(((j + 1) * Math.PI) / 10);
        box(
          "#292520",
          x + j * 0.8 + 0.4,
          (a + b) / 2,
          z,
          0.86,
          0.023,
          0.023,
          Math.atan2(b - a, 0.8),
        );
      }
  }
  if (home.upper) {
    // Keep the copper line above the flight and clear of the landing.
    if (!map && !tower)
      for (const z of [3.64, 4.47])
        box("#292520", 3.4, 5.7, z, 16, 0.023, 0.023);
    if(tower && !map){
      // Terminate both street wires on insulated hooks outside the wall.
      for (const z of [3.64,4.47]) {
        pole("#624b37",-4.6,2.89,z,.055,5.78);
        pole(trim,-4.6,5.68,z,.085,.19);
      }
      // Aligned floor plates and shaded returns support unoccupied upper wings.
      for(const x of [-3.93,-1.14,1.14]){
        box(trim,x,1.49,3.95,.25,2.98,.25);
        box(brick,x,.24,3.95,.38,.48,.38);
      }
      box(trim,-.99,3.05,3.55,6.21,.25,1.18);
    }
    // The flight starts on the lane and arrives at the gallery.
    for (let n = 0; n < 17; n++) {
      const x = 7.875 - n * 0.25,
        h = ((n + 1) * rise) / 17;
      box(paint, x, h / 2, 3.8, 0.251, h, 1.18);
      box(brick, x, h, 3.8, 0.27, 0.045, 1.23);
      if (n % 2 === 0) box(teal, x, h + 0.46, 4.39, 0.058, 0.91, 0.058);
    }
    box(
      wood,
      5.88,
      rise * 0.53 + 0.91,
      4.39,
      5.34,
      0.08,
      0.09,
      -Math.atan(rise / 4.25),
    );
    for (const x of [-3.8, 3.8]) box(teal, x, rise / 2, 0.74, 0.14, rise, 0.14);
  }
  // Only build geometry within the camera's visible range on tall homes.
  const first = Math.max(0,current-20);
  const last = Math.min(top,current+20);
  for (let i=first;i<=last;i++) {
    if (map && i!==current) continue;
    elevation = i * rise;
    const high = i > 0;
    if (!map && tower && i<top) {
      // A screened stair tower on the east side leaves the verandah clear.
      // The lane flight enters from the right. Higher flights turn at half height.
      for(const x of [2.15,7.64]){
        box(paint,x,1.6,5.81,.32,rise,.34);
        box(trim,x,1.61,6,.12,rise,.055);
        box(brick,x,.16,5.82,.4,.32,.42);
      }
      box(paint,4.9,.38,5.81,5.35,.76,.2);
      box(trim,4.9,.8,5.82,5.5,.12,.31);
      box(paint,4.9,3.01,5.81,5.6,.62,.24);
      box(trim,4.9,3.14,5.86,5.9,.18,.56);
      box(brick,4.9,3.26,5.87,5.92,.08,.59);
      // Recessed terracotta jaali, with a deep reveal between the pilasters.
      for(const x of [3.16,4.9,6.64]) {
        box(wood,x,1.79,5.67,1.65,1.9,.08);
        for(let row=0;row<9;row++){
          box("#c47446",x,.91+row*.218,5.75,1.61,.075,.18);
          for(let col=-3;col<=3;col++) {
            box(row%2?"#af5736":"#ca6942",x+col*.221+(row%2 ? .045 : -.045),1.015+row*.218,5.75,.07,.155,.16);
          }
        }
        box(trim,x,2.8,5.91,1.64,.09,.54);
      }
      for(const x of [4.03,5.77]) box(paint,x,1.78,5.8,.16,1.94,.27);
      if(i>0){
        box(paint,7.6,1.6,4.47,.2,rise,2.62);
        box(paint,2.16,1.6,4.47,.2,rise,2.62);
        box(paint,5.78,1.6,3.07,3.77,rise,.14);
        box(trim,3,-.09,5.07,1.8,.18,1.4);
        box(trim,6.9,rise/2-.09,4.46,1.21,.18,2.6);
        for(const out of [false,true]){
          const z=out?outerZ:3.8;
          for(let j=0;j<10;j++){
            const x=3.88+(j+.5)*.245, y=(out?20-j:j+1)*rise/20;
            box("#b39270",x,y-.115,z,.247,.23,1.23);
            box(trim,x,y,z,.263,.035,1.24);
            box(teal,x,y+.43,4.43,.036,.86,.036);
          }
          box(wood,5.1,(out ? .75 : .25)*rise+.92,4.43,2.98,.07,.08,Math.atan((out?-1:1)*rise/4.9));
        }
      } else {
        box(paint,2.16,1.65,4.47,.2,rise,2.6);
        box(brick,4.9,.16,5.95,5.8,.32,.14);
      }
    }
    if(!map && tower && i===top) {
      box(paint,2.19,-1.66,4.94,.19,3.32,1.65);
      box(trim,4.86,-.11,4.5,5.88,.22,2.95);
      box(paint,4.86,.32,5.84,5.76,.64,.2);
      box(trim,4.86,.67,5.84,5.9,.09,.31);
    }
    if(i===storeys.length) {
      const x=stairPoint(i).x;
      box(trim,x,-.1,3.6,1.64,.2,1.63);
      box(teal,x,.46,4.39,1.6,.92,.09);
      continue;
    }
    home = high ? storeys[i] : base;
    const cut = map;
    if (high) {
      if (!map) {
        // Open ground-floor wings need columns under an occupied floor.
        for (const side of wings) {
          if (storeys[i-1][side] !== "none" || !storeys.slice(i).some(level=>level[side]!=="none")) continue;
          const [x, z] = centers[side];
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              box(
                teal,
                x + a * (side === "back" ? 3.8 : 1.8),
                -rise / 2,
                z + b * (side === "back" ? 1.8 : 2.8),
                0.18,
                rise,
                0.18,
              );
        }
      }
      const rail = (x: number, z: number, length: number, alongZ = false) => {
        const h = cut ? 0.27 : 0.92;
        box(
          teal,
          x,
          h,
          z,
          alongZ ? 0.08 : length,
          0.095,
          alongZ ? length : 0.08,
        );
        for (let i = 0; i <= Math.ceil(length / 0.36); i++) {
          const u = length * (i / Math.ceil(length / 0.36) - 0.5);
          box(
            wood,
            x + (alongZ ? 0 : u),
            h / 2,
            z + (alongZ ? u : 0),
            0.045,
            h,
            0.045,
          );
        }
      };
      box(trim, 0, -0.095, 0.35, 8, 0.19, 2.3);
      box(trim, -0.39, -0.095, -1.9, 1.9, 0.19, 2.2);
      box(trim, 3, -0.095, 2.97, 1.8, 0.19, 2.94);
      if (tower && !map) {
        // Continuous shaded balconies, framed windows and timber shutters.
        box(trim,-.98,-.105,2.77,6.22,.21,2.61);
        box(brick,-.98,-.19,4.06,6.27,.12,.15);
        box(paint,-.98,1.57,2.15,6.06,3.14,.2);
        box(paint,2.13,1.56,3.19,.19,3.13,2.1);
        box(trim,3.03,-.09,2.95,2.04,.18,3.2);
        box(paint,3.96,1.57,2.17,.18,3.15,2.2);
        box(paint,-2.67,1.57,-.77,2.66,3.14,.17);
        box(paint,2.28,1.57,-.77,3.44,3.14,.17);
        box(paint,-3.98,1.58,2.64,.17,3.16,2.86);
        box(paint,-1,3.13,2.1,6.39,.22,4.15);
        box(trim,-1,3.22,4.14,6.45,.14,.3);
        for(const x of [-3.93,-1.04,2.04]){
          box(paint,x,1.58,3.94,.23,3.16,.23);
          for(const y of [.15,2.92])box(trim,x,y,3.94,.34,.3,.34);
          for(const sign of [-1,1])box(wood,x+sign*.23,2.84,3.93,.7,.09,.15,sign*.76);
        }
        for(const x of [-2.46,.46]) {
          windowAt(x,1.55,2.27,1);
          for(const sign of [-1,1]){
            const sx=x+sign*.89;
            box(teal,sx,1.55,2.305,.47,1.58,.095);
            for(let j=-5;j<6;j++)box("#50796b",sx,1.55+j*.12,2.379,.37,.054,.05);
          }
          rail(x,4.04,2.78);
          box(paint,x,.18,4.02,2.74,.36,.14);
          box(trim,x,.37,4.02,2.78,.07,.18);
          const pot=x+(i%2 ? .82 : -.82);
          pole(brick,pot,.33,3.69,.19,.48);
          pole("#d9895b",pot,.57,3.69,.226,.09);
          for(let j=0;j<12;j++)shape("leaf",j%2?"#72983f":"#395e38",pot+Math.sin(j*2.4)*.23,.8+j*.034,3.7+Math.cos(j*2.4)*.19,.1,.27,.11,Math.sin(j)*.94);
        }
        // The open end is the real entrance from the stairs to the gallery.
        box(paint,3.01,2.77,2.15,1.92,.79,.2);
        box(wood,3.01,2.34,2.15,1.96,.11,.26);
        if(i===storeys.length-1){
          box(paint,0,3.58,3.97,8,.6,.16);
          box(trim,0,3.91,3.98,8.22,.09,.29);
          for (const x of [-3.92,-1,2.05,3.91]){
            box(paint,x,3.65,3.99,.26,.76,.26);
            box(trim,x,4.05,3.99,.38,.095,.38);
          }
          for(let j=-7;j<=7;j++){
            box(brick,j*.49,3.61,4.065,.24,.24,.032,Math.PI/4);
            box(trim,j*.49,3.61,4.085,.125,.125,.024,Math.PI/4);
          }
        }
      } else {
        rail(-0.95, 1.47, 6.1);
        rail(2.13, 2.96, 2.96, true);
        rail(3, 4.4, 1.8);
        rail(3.85, 2.33, 1.68, true);
      }
      rail(-2.67, -0.77, 2.66);
      rail(2.28, -0.77, 3.44);
      rail(-1.31, -1.9, 2.2, true);
      rail(0.53, -1.9, 2.2, true);
      if (home.left === "none") rail(-3.97, 0.35, 2.3, true);
      if (home.right === "none") rail(3.97, 0.35, 2.3, true);
      if (home.back === "none") rail(-0.39, -2.96, 1.9);
    }
    // Family compound. Openings, visible wall segments and collision all use one plan.
    for (const [x, z, w, d] of houseWalls(home)) {
      if (high && z === 3 && w === 2.9) continue;
      // A closed upstairs wing terminates in a gallery railing.
      if (high && ((d === 6 && Math.abs(x) === 4) || (z === -3 && w === 8)))
        continue;
      const h = cut ? 0.58 : 3.15;
      // A real opening above the rear room sill looks onto the courtyard.
      if (high && !cut && z === -3 && x === -2.7) {
        box(paint, x, 0.48, z, w, 0.96, d);
        box(paint, x, 2.78, z, w, 0.74, d);
        for (const a of [-3.82, -1.58]) box(paint, a, 1.69, z, 0.36, 1.46, d);
        for (const y of [0.98, 2.41]) box(wood, x, y, z, 2.08, 0.08, 0.24);
        for (const a of [-3.65, -2.7, -1.75])
          box(teal, a, 1.68, z, 0.052, 1.47, 0.2);
        continue;
      }
      box(paint, x, h / 2, z, w, h, d);
      box(brick, x, 0.19, z, w + 0.03, 0.38, d + 0.03);
      box(trim, x, 0.42, z, w + 0.035, 0.043, d + 0.035);
      box(brick, x, h, z, w + 0.1, 0.14, d + 0.1);
    }
    for (const side of [-1, 1]) {
      if(tower && !map && home[side<0?"left":"right"]==="none" &&
        storeys.some(h=>h[side<0?"left":"right"]!=="none")){
        const x=side*6;
        box(paint,x,1.57,2.45,4,3.15,.2);
        box(paint,side*7.98,1.57,-.2,.22,3.15,5.5);
        box(trim,x,3.13,0,4.25,.18,6.32);
        box(brick,x,3.25,0,4.4,.1,6.41);
        windowAt(x,1.54,2.57,1);
      }
      if (high && !map && home[side < 0 ? "left" : "right"] !== "none")
        windowAt(side * 6, 1.54, 3.09, 1);
      if (!high && !map) {
        windowAt(side * 2.65, 1.54, 3.09, 1);
        windowAt(side * 2.65, 1.54, 2.91, -1);
        if (home[side < 0 ? "left" : "right"] !== "none")
          windowAt(side * 6, 1.54, 3.09, 1);
        for (const dz of [-1.36, 1.36])
          box(
            wood,
            side * 1.35,
            1.38,
            3 + dz * 0.07,
            0.52,
            2.76,
            0.13,
            0,
            side * 1.25,
          );
        for (const x of [1.16, 3.93]) {
          pole(teal, x * side, 1.48, 3.31, 0.14, 2.96);
          for (const y of [0.16, 2.77])
            pole(trim, x * side, y, 3.31, 0.215, 0.32);
        }
      }
    }
    if (!high && !map) {
      box(wood, 0, 2.85, 3, 2.35, 0.64, 0.24);
      box(
        trim,
        home.upper ? -1 : 0,
        3.05,
        3.23,
        home.upper ? 6 : 8.43,
        0.18,
        1.32,
      );
      box(
        brick,
        home.upper ? -1 : 0,
        3.26,
        3.35,
        home.upper ? 6 : 8.6,
        0.17,
        1.51,
        0,
        0,
        0.2,
      );
      for (let i = -12; i <= 12; i++)
        shape(
          "leaf",
          i % 3 ? "#ff9617" : gold,
          i * 0.088,
          2.56 - 0.19 * Math.abs(Math.cos(i * 0.263)),
          3.19,
          0.061,
          0.068,
          0.07,
        );
    }
    for (const side of wings) {
      const type = home[side];
      if (type === "none") continue;
      const [x, z] = centers[side];
      const back = side === "back";
      const w = back ? 8 : 4,
        d = back ? 4 : 6,
        far = z - d / 2;
      box("#d19e69", x, -0.048, z, w, 0.1, d);
      if (!map) {
        box(trim, x, 3.12, z, w + 0.3, 0.17, d + 0.3);
        box(brick, x, 3.24, z, w + 0.44, 0.12, d + 0.44);
        if (back) box(paint, -0.45, 2.77, -3, 2, 0.76, 0.18);
        else box(paint, Math.sign(x) * 4, 2.77, 0, 0.18, 0.76, 2);
        windowAt(x, 1.73, far + 0.09, 1);
        pole(wood, x, 2.77, z, 0.038, 0.54);
        for (let i = 0; i < 3; i++)
          box(
            "#584038",
            x + 0.46 * Math.sin(i * 2.094),
            2.48,
            z + 0.46 * Math.cos(i * 2.094),
            0.165,
            0.047,
            0.91,
            0,
            i * 2.094,
          );
      }
      const rug =
        type === "kitchen"
          ? "#247c70"
          : type === "bedroom"
            ? "#26415b"
            : "#af4931";
      box(rug, x, 0.009, z + 0.37, 2.8, 0.012, 1.85);
      for (const dz of [-0.79, 0.79]) {
        box(trim, x, 0.016, z + 0.37 + dz, 2.74, 0.002, 0.046);
        for (let j = -6; j <= 6; j++)
          box(
            gold,
            x + j * 0.197,
            0.016,
            z + 0.37 + dz * 0.824,
            0.083,
            0.002,
            0.083,
            0,
            Math.PI / 4,
          );
      }
    }
  }
  elevation = 0;
  if (!city) {
    for (let i = 0; i < 20; i++)
      shape(
        "leaf",
        i % 2 ? "#98a951" : "#78984d",
        -32 + Math.sin(i) * 8,
        0,
        -16 + i * 2.35,
        7,
        4 + (i % 4),
        5,
      );
  }
  for (let i = 1; i < 130; i++) {
    const x = Math.sin(i * 32.76) * 24,
      z = (i % 2 ? 4.6 : 11.32) + 0.49 * Math.sin(i * 16.96);
    shape(
      "leaf",
      i % 2 ? "#b28229" : "#977741",
      x,
      0.01,
      z,
      0.052,
      0.008,
      0.019,
      0,
      i * 0.56,
    );
  }
  return groups;
}
const primitives = {
  cube: () => new T.BoxGeometry(),
  pole: () => new T.CylinderGeometry(1, 1, 1, 12),
  leaf: () => new T.IcosahedronGeometry(1, 1),
  roof: () => new T.ConeGeometry(1, 1, 1, 4),
};
function Batch({ kind, shapes }: { kind: Kind; shapes: Shape[] }) {
  const batch = useMemo(() => {
    const pixels = new Uint8Array(128 * 128 * 4);
    let seed = 42;
    for (let i = 0; i < pixels.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const k = 227 + (seed >>> 28) * 1.8;
      pixels.set([k, k, k, 255], i);
    }
    const map = new T.DataTexture(pixels, 128, 128);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipMapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    const material = new T.MeshStandardMaterial({ roughness: 0.85, map });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\n vMapUv *= max(vec2(1.), vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz))*.45);",
      );
    };
    const mesh = new T.InstancedMesh(
      primitives[kind](),
      material,
      shapes.length,
    );
    shapes.forEach(([transform, color], i) => {
      mesh.setMatrixAt(i, transform);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }, [shapes, kind]);
  useEffect(
    () => () => {
      batch.geometry.dispose();
      batch.material.map?.dispose();
      batch.material.dispose();
      batch.dispose();
    },
    [batch],
  );
  return <primitive object={batch} raycast={() => {}} />;
}
function Sign({
  label,
  pos,
  yaw = 0,
  w = 1.76,
}: {
  label: string;
  pos: [number, number, number];
  yaw?: number;
  w?: number;
}) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#154843";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#eebb64";
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, 498, 114);
    ctx.fillStyle = "#fff1cf";
    ctx.font = "bold 58px Georgia, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 256, 67, 470);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }, [label]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={pos} rotation-y={yaw}>
      <planeGeometry args={[w, w / 4]} />
      <meshBasicMaterial map={map} />
    </mesh>
  );
}
export function District({
  home,
  roomName,
  storeys, current, hasRoof,
  upstairs,
  map,
  hi,
}: {
  home: Home;
  roomName?:(side: (typeof wings)[number])=>string;
  storeys: Home[];
  current: number;
  hasRoof: boolean;
  upstairs: boolean;
  map: boolean;
  hi: boolean;
}) {
  const layout = useMemo(
    () => landscape(home, map, storeys, current, hasRoof),
    [home, map, storeys, current, hasRoof],
  );
  return (
    <>
      {!map && (
        <mesh position-y={current*rise}>
          <sphereGeometry args={[90, 32, 16]} />
          <shaderMaterial
            side={T.BackSide}
            depthWrite={false}
            vertexShader="varying vec3 ray;void main(){ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
            fragmentShader={
              "varying vec3 ray; void main(){vec3 v=normalize(ray);vec3 sky=mix(vec3(.98,.82,.63),vec3(.21,.6,.89),smoothstep(-.04,.52,v.y));float sun=pow(max(0.,dot(v,normalize(vec3(-1.,.52,.13)))),36.);gl_FragColor=vec4(sky+sun*vec3(.62,.41,.2),1.);\n#include <colorspace_fragment>\n}"
            }
          />
        </mesh>
      )}
      {(Object.keys(layout) as Kind[]).map((k) =>
        layout[k].length ? <Batch key={k} kind={k} shapes={layout[k]} /> : null,
      )}
      {!map && (
        <>
          <Sign label={hi ? "अपना घर" : "Apna Ghar"} pos={[0, 2.84, 3.14]} />
          <group position-y={current*rise}>
            {wings.map((side) =>
              (upstairs && home.upper ? home.upper : home)[side] ===
              "none" ? null : (
                <Sign
                  key={side}
                  label={
                    roomName?.(side) ?? rooms[(upstairs && home.upper ? home.upper : home)[side]][
                      hi ? 1 : 0
                    ]
                  }
                  pos={
                    side === "back"
                      ? [-0.45, 2.75, -2.88]
                      : [side === "left" ? -3.89 : 3.89, 2.75, 0]
                  }
                  yaw={
                    side === "back"
                      ? 0
                      : side === "left"
                        ? Math.PI / 2
                        : -Math.PI / 2
                  }
                />
              ),
            )}
          </group>
          {[
            "चाय • Chai",
            "फल • Fruit",
            "फूल • Flowers",
            "मिठाई • Sweets",
            "किराना • Store",
          ].map((text, i) => (
            <Sign
              key={text}
              label={text}
              pos={[(i - 2) * 7.65, 3.13, 13.45]}
              yaw={Math.PI}
              w={3}
            />
          ))}
        </>
      )}
    </>
  );
}
