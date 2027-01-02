// © 2027 Farah Zainab. Geometry only. No material, image or URI loading.
import { Box3, Matrix4, Quaternion, Vector3 } from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import type { Part, Model } from "./imports";
const parts: Part[] = [],
  max = 400000;
let count = 0;
function check(
  value: unknown,
  message = "Malformed or unsupported model. Use static triangle geometry.",
): asserts value {
  if (!value) throw Error(message);
}
function append(name: string, points: Float32Array) {
  if (!points.length) return;
  count += points.length / 9;
  check(
    Number.isInteger(count) && count <= max && parts.length < 1500,
    "Limit exceeded (400k triangles or 1,500 meshes).",
  );
  check(points.every((v) => Number.isFinite(v) && Math.abs(v) < 1e10));
  parts.push({
    name: String(name || "Mesh " + (parts.length + 1)).slice(0, 160),
    points,
  });
}
const decode = (b: ArrayBuffer) =>
  new TextDecoder("utf-8", { fatal: true }).decode(b);
function obj(bytes: ArrayBuffer) {
  const vertices: number[] = [],
    faces: number[] = [];
  let name = "",
    triangles = 0;
  function flush() {
    append(name, new Float32Array(faces));
    faces.length = 0;
  }
  const text = decode(bytes);
  for (const [raw] of text.matchAll(/[^\n]+/g)) {
    check(raw.length < 65536);
    const line = raw.split("#", 1)[0].trim();
    if (!line) continue;
    const [op, ...values] = line.split(/\s+/);
    if (op === "v") {
      check(values.length >= 3 && vertices.length < 3000000);
      vertices.push(...values.slice(0, 3).map(Number));
    } else if (op === "f") {
      check(values.length >= 3 && values.length <= 1024);
      const offsets = values.map((token) => {
        const n = Number(token.split("/")[0]),
          i = n > 0 ? 3 * (n - 1) : vertices.length + 3 * n;
        check(Number.isInteger(n) && i >= 0 && i < vertices.length);
        return i;
      });
      for (let j = 2; j < offsets.length; j++) {
        check(++triangles <= max, "Too many faces. Limit 400k triangles.");
        for (const i of [offsets[0], offsets[j - 1], offsets[j]])
          faces.push(vertices[i], vertices[i + 1], vertices[i + 2]);
      }
    } else if (op === "o" || op === "g") {
      flush();
      name = values.join(" ");
    } else check(["mtllib", "usemtl", "vn", "vt", "s"].includes(op));
  }
  flush();
}
function glb(bytes: ArrayBuffer) {
  const data = new DataView(bytes),
    u = (i: number) => data.getUint32(i, true);
  check(
    u(0) === 0x46546c67 &&
      u(4) === 2 &&
      u(8) === bytes.byteLength &&
      u(16) === 0x4e4f534a,
  );
  const bin = 20 + u(12),
    start = bin + 8;
  check(
    bin < 4000000 &&
      u(bin + 4) === 0x004e4942 &&
      start + u(bin) === bytes.byteLength,
  );
  const g = JSON.parse(decode(bytes.slice(20, bin)));
  check(
    g.asset.version === "2.0" &&
      g.buffers.length === 1 &&
      !g.buffers[0].uri &&
      !g.images?.some((i: { uri?: string }) => i.uri) &&
      !g.animations?.length &&
      !g.skins?.length &&
      !g.extensionsRequired?.length,
    "Use a self-contained static GLB without compression, animation or external resources.",
  );
  function accessor(id: number, position: boolean) {
    const a = g.accessors[id],
      v = g.bufferViews[a.bufferView],
      type = a.componentType;
    check(
      v.buffer === 0 &&
        !a.sparse &&
        !a.normalized &&
        !v.extensions &&
        Number.isInteger(a.count) &&
        a.count > 0 &&
        a.count <= max * 3,
    );
    check(
      position
        ? a.type === "VEC3" && type === 5126
        : a.type === "SCALAR" && [5121, 5123, 5125].includes(type),
    );
    const size = type === 5121 ? 1 : type === 5123 ? 2 : 4,
      len = position ? 12 : size,
      stride = v.byteStride ?? len,
      offset = a.byteOffset ?? 0,
      base = v.byteOffset ?? 0;
    check(
      [stride, offset, base, v.byteLength].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      ) &&
        stride >= len &&
        offset + (a.count - 1) * stride + len <= v.byteLength &&
        base + v.byteLength <= g.buffers[0].byteLength &&
        g.buffers[0].byteLength <= u(bin),
    );
    return {
      count: a.count,
      get(i: number, k = 0) {
        check(i < a.count);
        const p = start + base + offset + i * stride + k * 4;
        return position
          ? data.getFloat32(p, true)
          : size === 4
            ? u(p)
            : size === 2
              ? data.getUint16(p, true)
              : data.getUint8(p);
      },
    };
  }
  const visited = new Set<number>();
  function visit(id: number, parent: Matrix4, path: string, depth: number) {
    check(depth < 64 && !visited.has(id) && visited.size < 4000);
    visited.add(id);
    const n = g.nodes[id],
      matrix = new Matrix4();
    check(!n.extensions?.EXT_mesh_gpu_instancing);
    if (n.matrix) matrix.fromArray(n.matrix);
    else
      matrix.compose(
        new Vector3().fromArray(n.translation ?? [0, 0, 0]),
        new Quaternion().fromArray(n.rotation ?? [0, 0, 0, 1]),
        new Vector3().fromArray(n.scale ?? [1, 1, 1]),
      );
    matrix.premultiply(parent);
    const name = (path + (n.name || "Node " + id)).slice(0, 140);
    if (n.mesh != null) {
      const m = g.meshes[n.mesh];
      for (const primitive of m.primitives) {
        check(
          (primitive.mode ?? 4) === 4 &&
            !primitive.targets &&
            !primitive.extensions?.KHR_draco_mesh_compression,
        );
        const pos = accessor(primitive.attributes.POSITION, true),
          ix =
            primitive.indices != null
              ? accessor(primitive.indices, false)
              : null,
          length = ix?.count ?? pos.count;
        check(length % 3 === 0 && count + length / 3 <= max);
        const points = new Float32Array(length * 3),
          v = new Vector3();
        for (let j = 0; j < length; j++) {
          const i = ix ? ix.get(j) : j;
          v.set(pos.get(i), pos.get(i, 1), pos.get(i, 2))
            .applyMatrix4(matrix)
            .toArray(points, j * 3);
        }
        append(
          name + (m.name && n.name !== m.name ? " / " + m.name : ""),
          points,
        );
      }
    }
    for (const child of n.children ?? [])
      visit(child, matrix, name + " / ", depth + 1);
  }
  for (const id of g.scenes[g.scene ?? 0].nodes)
    visit(id, new Matrix4(), "", 0);
}
self.onmessage = ({ data: { ext, bytes } }) => {
  try {
    postMessage({ stage: "Decoding " + ext.toUpperCase() + " surfaces…" });
    if (ext === "obj") obj(bytes);
    else if (ext === "glb") glb(bytes);
    else {
      const binary =
        bytes.byteLength >= 84 &&
        84 + 50 * new DataView(bytes).getUint32(80, true) === bytes.byteLength;
      if (binary)
        check(
          bytes.byteLength <= 84 + 50 * max,
          "Too many STL triangles (400k limit).",
        );
      else {
        const text = decode(bytes);
        check(
          /^\s*solid\b/i.test(text) &&
            /endsolid[^\n]*\s*$/i.test(text) &&
            /endfacet/i.test(text),
        );
      }
      const geom = new STLLoader().parse(bytes);
      append("STL surface", new Float32Array(geom.attributes.position.array));
    }
    check(count, "No triangle surfaces found.");
    postMessage({ stage: "Checking model bounds…" });
    const bounds = new Box3(),
      v = new Vector3();
    for (const { points } of parts)
      for (let i = 0; i < points.length; i += 3)
        bounds.expandByPoint(v.fromArray(points, i));
    const size = bounds.getSize(v).toArray();
    check(size.filter((n) => n > 0).length >= 2);
    const model: Model = {
      format: ext.toUpperCase(),
      parts,
      triangles: count,
      size,
    };
    self.postMessage(
      { model },
      { transfer: parts.map((p) => p.points.buffer) },
    );
  } catch (e) {
    postMessage({
      error:
        e instanceof Error && e.constructor === Error
          ? e.message
          : "Invalid geometry or unsupported file structure.",
    });
  }
};
