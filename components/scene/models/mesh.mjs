// Build-time geometry tools. The browser only downloads finished GLBs.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { writeFileSync, mkdirSync } from "node:fs";

let seed = 43287;
export function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const vec = (a) => new T.Vector3(...a);
export const tau = 2 * Math.PI;
export const mat = (name, color, rough = 0.75, metal = 0, map = null) => ({
  name,
  color,
  rough,
  metal,
  map,
});
const parts = new Map();
// Articulated pieces retain a local pivot when material batches are combined.
let joint = null;
export function articulate(name, origin, draw) {
  joint = { name, origin, finishes: new Map() };
  draw();
  joint = null;
}
export function put(material, geo, pos = [0, 0, 0], rotation = [0, 0, 0]) {
  if (!geo.index) geo = mergeVertices(geo);
  geo.applyQuaternion(
    rotation.isQuaternion
      ? rotation
      : new T.Quaternion().setFromEuler(new T.Euler(...rotation)),
  );
  geo.translate(...pos);
  if (joint) {
    if (!joint.finishes.has(material))
      joint.finishes.set(material, { ...material, joint });
    material = joint.finishes.get(material);
    geo.translate(...joint.origin.map((x) => -x));
  }
  if (!parts.has(material)) parts.set(material, []);
  parts.get(material).push(geo);
}
export function box(m, p, s, r = 0, rot) {
  put(
    m,
    r ? new RoundedBoxGeometry(...s, 1, r) : new T.BoxGeometry(...s),
    p,
    rot,
  );
}
export function rod(m, a, b, r, end = r, n = 12) {
  const delta = vec(b).sub(vec(a));
  const q = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    delta.clone().normalize(),
  );
  put(
    m,
    new T.CylinderGeometry(end, r, delta.length(), n),
    vec(a).lerp(vec(b), 0.5).toArray(),
    q,
  );
}
export function turn(m, p, profile, n = 24, rot) {
  put(
    m,
    new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      n,
    ),
    p,
    rot,
  );
}
export function ring(m, p, r, t, rot = [Math.PI / 2, 0, 0], n = 28) {
  put(m, new T.TorusGeometry(r, t, 6, n), p, rot);
}
export function bend(m, points, r, steps = 20, sides = 8) {
  put(
    m,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(vec)),
      steps,
      r,
      sides,
      false,
    ),
  );
}
export function ball(m, p, s, rot) {
  put(m, new T.SphereGeometry(1, 12, 8).scale(...s), p, rot);
}

// One indexed primitive per finish, baked in metres around a ground-level pivot.
// Embed the original texture bytes directly so each file works offline.
export function emit(name) {
  const gltf = {
    asset: { version: "2.0", generator: "Kissa courtyard workshop" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0 }],
    meshes: [{ name, primitives: [] }],
    materials: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  const chunks = [];
  let length = 0,
    faces = 0;
  function view(bytes, target) {
    const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    chunks.push(data, Buffer.alloc(-data.length & 3));
    const index =
      gltf.bufferViews.push({
        buffer: 0,
        target,
        byteOffset: length,
        byteLength: data.length,
      }) - 1;
    length += (data.length + 3) & ~3;
    return index;
  }
  function accessor(array, type, count, extra = {}) {
    const componentType =
      array instanceof Uint16Array
        ? 5123
        : array instanceof Uint32Array
          ? 5125
          : 5126;
    return (
      gltf.accessors.push({
        bufferView: view(array, type === "SCALAR" ? 34963 : 34962),
        componentType,
        type,
        count,
        ...extra,
      }) - 1
    );
  }
  const maps = new Map();
  function texture(data) {
    if (!maps.has(data)) {
      gltf.images ??= [];
      gltf.textures ??= [];
      const source =
        gltf.images.push({
          bufferView: view(data),
          mimeType: data[0] === 137 ? "image/png" : "image/jpeg",
        }) - 1;
      maps.set(data, gltf.textures.push({ source }) - 1);
    }
    return { index: maps.get(data) };
  }
  for (const [m, list] of parts) {
    const g = mergeGeometries(list);
    // Remove collapsed triangles at bevels before generating tangent frames.
    const indices = [];
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i],
        b = idx[i + 1],
        c = idx[i + 2];
      if (a !== b && a !== c && b !== c) indices.push(a, b, c);
    }
    g.setIndex(indices);
    g.computeBoundingBox();
    const { position, normal, uv } = g.attributes;
    const attributes = {
      POSITION: accessor(position.array, "VEC3", position.count, {
        min: g.boundingBox.min.toArray(),
        max: g.boundingBox.max.toArray(),
      }),
      NORMAL: accessor(normal.array, "VEC3", normal.count),
    };
    const pbr = {
      baseColorFactor: [...new T.Color(m.color).toArray(), 1],
      roughnessFactor: m.rough,
      metallicFactor: m.metal,
    };
    const desc = { name: m.name, pbrMetallicRoughness: pbr };
    if (m.map) {
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      attributes.TEXCOORD_0 = accessor(uv.array, "VEC2", uv.count);
      pbr.baseColorTexture = texture(m.map.color);
      if (m.map.normal) {
        desc.normalTexture = texture(m.map.normal);
        g.computeTangents();
        const t = g.attributes.tangent;
        // Poles on turned pieces have a zero-area UV triangle.
        for (let i = 0; i < t.count; i++) {
          if (Math.hypot(t.getX(i), t.getY(i), t.getZ(i)) > 0.99) continue;
          const n = new T.Vector3().fromBufferAttribute(normal, i);
          const axis =
            Math.abs(n.x) > 0.9
              ? new T.Vector3(0, 1, 0)
              : new T.Vector3(1, 0, 0);
          axis.cross(n).normalize();
          t.setXYZW(i, axis.x, axis.y, axis.z, 1);
        }
        attributes.TANGENT = accessor(t.array, "VEC4", t.count);
      }
      if (m.map.mask)
        Object.assign(desc, {
          alphaMode: "MASK",
          alphaCutoff: 0.42,
          doubleSided: true,
        });
    }
    faces += g.index.count / 3;
    let mesh = 0;
    if (m.joint) {
      const part = m.joint;
      if (part.mesh === undefined) {
        part.mesh = gltf.meshes.push({ name: part.name, primitives: [] }) - 1;
        const id =
          gltf.nodes.push({
            name: part.name,
            translation: part.origin,
            mesh: part.mesh,
          }) - 1;
        (gltf.nodes[0].children ??= []).push(id);
      }
      mesh = part.mesh;
    }
    gltf.meshes[mesh].primitives.push({
      attributes,
      material: gltf.materials.push(desc) - 1,
      indices: accessor(g.index.array, "SCALAR", g.index.count),
    });
  }
  parts.clear();
  gltf.buffers.push({ byteLength: length });
  const json = Buffer.from(JSON.stringify(gltf));
  const padded = Buffer.concat([json, Buffer.alloc(-json.length & 3, 32)]);
  const words = (...values) => Buffer.from(new Uint32Array(values).buffer);
  const file = Buffer.concat([
    words(
      0x46546c67,
      2,
      28 + padded.length + length,
      padded.length,
      0x4e4f534a,
    ),
    padded,
    words(length, 0x004e4942),
    ...chunks,
  ]);
  mkdirSync("public/models", { recursive: true });
  writeFileSync("public/models/" + name + ".glb", file);
  console.log(name, faces, "triangles", Math.round(file.length / 1024), "KiB");
}
