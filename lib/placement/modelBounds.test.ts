import { readFileSync, readdirSync } from "node:fs";
import { Box3, Matrix4, Quaternion, Vector3 } from "three";
import { expect, it } from "vitest";
import {featureKinds} from "./homeFeatures";
import { catalogue } from "../catalogue";
import { interiors } from "./interiors";
import { householdLabel, householdModel, households } from "./household";
import { markerName } from "./markers";

type Node = {
  name?: string;
  mesh?: number;
  children?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
  matrix?: number[];
};
type Model = {
  buffers: { uri?: string }[];
  images?: { uri?: string }[];
  nodes: Node[];
  meshes: { primitives: { attributes: { POSITION: number } }[] }[];
  accessors: { min: number[]; max: number[] }[];
  scenes: { nodes: number[] }[];
  scene?: number;
};

// Read the exported rest pose without loading textures or requiring WebGL.
function bounds(name: string) {
  const file = readFileSync("public/models/" + name + ".glb");
  expect(file.toString("ascii", 0, 4)).toBe("glTF");
  expect(file.readUInt32LE(4)).toBe(2);
  expect(file.readUInt32LE(8)).toBe(file.length);
  const model: Model = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
  if (name === "rooms/puja") {
    expect(model.nodes.map(n=>n.name)).toEqual(expect.arrayContaining(["Mandir","LeftDiya","RightDiya"]));
  }
  for (const asset of [...model.buffers, ...(model.images ?? [])]) {
    expect(asset.uri, name).toBeUndefined();
  }
  const result = new Box3();
  function visit(index: number, parent: Matrix4) {
    const node = model.nodes[index];
    const local = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation ?? [])),
          new Quaternion(...(node.rotation ?? [])),
          new Vector3(...(node.scale ?? [1, 1, 1])),
        );
    const world = parent.clone().multiply(local);
    if (node.mesh !== undefined) {
      for (const { attributes } of model.meshes[node.mesh].primitives) {
        const { min, max } = model.accessors[attributes.POSITION];
        result.union(new Box3(new Vector3(...min), new Vector3(...max)).applyMatrix4(world));
      }
    }
    node.children?.forEach((child) => visit(child, world));
  }
  model.scenes[model.scene ?? 0].nodes.forEach((root) => visit(root, new Matrix4()));
  expect(result.isEmpty(), name).toBe(false);
  return result;
}

it("maps the two picker languages to grounded, self-contained household models", () => {
  const ids = new Set<string>();
  for (const [, , group] of households) {
    for (const [id, en, hi] of group) {
      expect(ids.has(id), id).toBe(false);
      ids.add(id);
      expect(householdLabel("household:" + id, false)).toBe(en);
      expect(householdLabel("household:" + id, true)).toBe(hi);
      for (const label of [en.toUpperCase(), hi]) {
        expect(householdModel(markerName.parse(label))).toBe(id);
      }
      const box = bounds("household/" + id);
      expect(Math.abs(box.min.y), id).toBeLessThan(0.001);
      expect(box.max.y + 0.109, id).toBeLessThanOrEqual(1);
      for (const axis of ["x", "z"] as const) {
        expect(Math.max(-box.min[axis], box.max[axis]), id).toBeLessThanOrEqual(0.3);
      }
    }
  }
  expect(ids.size).toBeGreaterThanOrEqual(42);
  expect(readdirSync("public/models/household").sort()).toEqual([...ids].map(id => id + ".glb").sort());
  expect(householdModel("../private")).toBeUndefined();
  expect(householdModel("Dadi’s kite")).toBeUndefined();
});

it("ships self-contained models with metre-scale bounds and grounded pivots", () => {
  // Left and right reuse the back wall rotated and scaled by Artifact.
  const { left, right, back: wall, ...props } = catalogue;
  expect(left.size).toEqual(right.size);
  const assets = { wall, ...props, ...interiors };
  expect(readdirSync("public/models").filter((file) => file.endsWith(".glb")).sort())
    .toEqual(Object.keys(assets).map((name) => name + ".glb").sort());
  for (const [name, item] of Object.entries(assets)) {
    const box = bounds(name);
    const ground = name === "floor" ? box.max.y : box.min.y;
    expect(Math.abs(ground), name).toBeLessThan(0.025);
    const dimensions = box.getSize(new Vector3()).toArray();
    // Nominal placement envelopes leave space for handles and curved furniture.
    // Only the neem canopy deliberately exceeds its envelope by over 12 cm.
    dimensions.forEach((size, axis) => {
      const allowance = name === "neem" && axis !== 1 ? 0.35 : 0.12;
      expect(Math.abs(size - item.size[axis]), name + " axis " + axis).toBeLessThan(allowance);
    });
  }
});

it("grounds the private room sets and keeps the animated pump within its original footprint",()=>{
  const models = [...featureKinds, "handpump"];
  expect(readdirSync("public/models/rooms").sort()).toEqual(models.map(k=>k+".glb").sort());
  for (const k of models) {
    const box = bounds("rooms/"+k);
    if (k === "terrace" || k === "clothesline") {
      const deck = k === "terrace";
      expect(box.min.y).toBeCloseTo(deck ? -.155 : .025, 2);
      expect(box.max.y).toBeLessThan(deck ? 1.2 : 2.25);
      expect(box.max.x - box.min.x).toBeCloseTo(deck ? 8.09 : 6.1, 1);
      expect(box.max.z - box.min.z).toBeLessThan(deck ? 6.1 : 1.7);
      continue;
    }
    expect(Math.abs(box.min.y), k).toBeLessThan(.01);
    if (k === "mango") continue;
    if(k==="well"){
      expect(box.max.y).toBeLessThan(2.6);
      expect(box.min.z).toBeGreaterThan(-1.2);
      continue;
    }
    const [w,h,d]= k === "handpump" ? catalogue.pump.size : [3.8,2.65,2.7];
    expect(Math.max(box.max.x,-box.min.x), k).toBeLessThanOrEqual(w/2+.01);
    expect(box.max.y, k).toBeLessThanOrEqual(h);
    expect(-box.min.z, k).toBeLessThanOrEqual(k==="handpump" ? d/2 : .9);
    expect(box.max.z, k).toBeLessThanOrEqual(d/2);
  }
});
