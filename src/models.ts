import { pump } from "./pump";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
// © 2027 Farah Zainab. Schematic geometry in arbitrary scene units.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
type Point = [number, number, number];
const black = 0x172333,
  steel = 0x8191a4,
  white = 0xcbd6e5,
  blue = 0x2858ba,
  copper = 0xde7739;
export function build(
  id: string,
  body?: T.Group,
  variant = 1,
  dimensions?: Record<string, number>,
) {
  const root = new T.Group();
  let group: T.Group;
  function part(name: string, ...offset: Point) {
    group =
      (root.children.find((g) => g.name === name) as T.Group) ?? new T.Group();
    group.name = name;
    group.userData.offset = new T.Vector3(...offset);
    root.add(group);
  }
  function add(geo: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        roughness: color === 0x7897ad ? 0.255 : color === black ? 0.47 : 0.38,
        metalness: color === steel || color === 0x7897ad ? 0.6 : 0.16,
      }),
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    return add(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  function disk(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
  ) {
    const m = add(new T.CylinderGeometry(r, r, d, 48), c, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function line(c: number, r: number, ...pts: Point[]) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
        Math.max(10, pts.length),
        r,
        6,
        false,
      ),
      c,
    );
  }
  if (id === "pump") pump(root, variant, dimensions);
  else if (id === "taycan") {
    part("Chassis", 0, -0.25, 0);
    for (const s of [-1, 1]) {
      line(
        steel,
        0.052,
        [-2.2, 0.36, s * 0.63],
        [-1.53, 0.39, s * 0.58],
        [-1.05, 0.29, s * 0.85],
        [0.98, 0.29, s * 0.85],
        [1.54, 0.4, s * 0.6],
        [2.16, 0.38, s * 0.68],
      );
      for (const x of [-1.12, 0, 1.12])
        box(black, x, 0.23, 0, 0.09, 0.08, 1.73, 0.02);
    }
    part("Battery enclosure", 0, -1.34, 0);
    box(steel, 0, 0.285, 0, 2.13, 0.062, 1.63, 0.028);
    for (const s of [-1, 1]) {
      box(steel, 0, 0.34, s * 0.807, 2.1, 0.135, 0.033);
      box(steel, s * 1.04, 0.34, 0, 0.036, 0.13, 1.62);
      for (let j = -6; j <= 6; j++)
        box(black, j * 0.15, 0.415, s * 0.807, 0.028, 0.012, 0.026);
    }
    part("Battery", 0, -0.87, 0);
    for (let i = -5; i <= 5; i++)
      for (const s of [-1, 1]) {
        box(blue, i * 0.183, 0.37, s * 0.403, 0.175, 0.107, 0.736, 0.016);
        for (const k of [-1, 1])
          box(
            steel,
            i * 0.183,
            0.426,
            s * 0.403 + k * 0.216,
            0.17,
            0.008,
            0.024,
          );
        box(copper, i * 0.183, 0.426, s * 0.079, 0.08, 0.008, 0.035);
      }
    part("HV harness", 0, -0.46, 0);
    for (const s of [-1, 1])
      line(
        copper,
        0.017,
        [-1.52, 0.72, s * 0.15],
        [-1.19, 0.67, s * 0.17],
        [-1, 0.445, s * 0.028],
        [1, 0.445, s * 0.028],
        [1.21, 0.66, s * 0.19],
        [1.52, 0.7, s * 0.17],
      );
    part("Power electronics", 0, 1.05, 0);
    for (const x of [-1.52, 1.52]) {
      box(steel, x, 0.721, 0, 0.42, 0.14, 0.56, 0.035);
      for (let i = -6; i <= 6; i++)
        box(black, x + i * 0.028, 0.8, 0, 0.012, 0.026, 0.49);
      for (const s of [-1, 1]) disk(copper, x, 0.724, s * 0.296, 0.049, 0.048);
    }
    part("Seats", 0, 1.42, 0);
    for (const s of [-1, 1])
      for (const x of [-0.24, 0.655]) {
        const z = s * 0.416;
        box(0x415369, x, 0.539, z, 0.465, 0.128, 0.455, 0.059);
        box(0x394659, x + 0.234, 0.79, z, 0.134, 0.56, 0.43, 0.067).rotation.z =
          -0.242;
        box(black, x + 0.297, 1.117, z, 0.14, 0.178, 0.255, 0.065).rotation.z =
          -0.2;
        for (const k of [-1, 1]) {
          box(black, x, 0.595, z + k * 0.196, 0.462, 0.137, 0.09, 0.044);
          box(
            black,
            x + 0.174,
            0.806,
            z + k * 0.192,
            0.162,
            0.477,
            0.086,
            0.04,
          ).rotation.z = -0.225;
        }
        for (let j = 0; j < 5; j++)
          box(
            steel,
            x + 0.111 + j * 0.019,
            0.665 + j * 0.075,
            z,
            0.012,
            0.008,
            0.28,
          );
      }
    part("Dashboard", -0.45, 0.85, 0);
    box(black, -0.765, 0.844, 0, 0.337, 0.15, 1.57, 0.07);
    box(0x456682, -0.589, 0.854, -0.15, 0.036, 0.136, 1.08, 0.015).rotation.z =
      0.22;
    box(black, 0.12, 0.622, 0, 1.37, 0.17, 0.231, 0.06);
    part("Steering", 0, 0.89, 0.34);
    add(
      new T.TorusGeometry(0.15, 0.018, 8, 44),
      black,
      -0.492,
      0.865,
      0.416,
    ).rotation.y = Math.PI / 2;
    box(steel, -0.492, 0.865, 0.416, 0.043, 0.033, 0.29);
    box(black, -0.51, 0.865, 0.416, 0.083, 0.086, 0.095, 0.03);
    line(
      steel,
      0.029,
      [-0.5, 0.87, 0.416],
      [-0.81, 0.69, 0.416],
      [-1.41, 0.4, 0.32],
    );
    for (const x of [-1.52, 1.52]) {
      part(
        x < 0 ? "Front suspension" : "Rear suspension",
        Math.sign(x) * 0.66,
        0.35,
        0,
      );
      for (const s of [-1, 1]) {
        line(
          steel,
          0.026,
          [x - 0.221, 0.302, s * 0.398],
          [x, 0.32, s * 0.843],
          [x + 0.221, 0.302, s * 0.398],
        );
        line(black, 0.04, [x, 0.36, s * 0.782], [x, 0.77, s * 0.66]);
        line(
          0xe69331,
          0.011,
          ...Array.from({ length: 90 }, (_, j): Point => [
            x + 0.065 * Math.cos(j * 0.43),
            0.454 + j * 0.0035,
            s * (0.756 - j * 0.001 + 0.065 * Math.sin(j * 0.43)),
          ]),
        );
      }
    }
    part("Brakes", 0, -0.55, 0);
    for (const x of [-1.52, 1.52])
      for (const s of [-1, 1]) {
        disk(steel, x, 0.398, s * 0.986, 0.236, 0.024);
        disk(black, x, 0.398, s * 1.002, 0.092, 0.03);
        for (let i = 0; i < 36; i++) {
          const a = (i * Math.PI) / 18,
            r = i % 2 ? 0.185 : 0.206;
          box(
            black,
            x + Math.cos(a) * r,
            0.398 + Math.sin(a) * r,
            s * 1.001,
            0.012,
            0.012,
            0.006,
          );
        }
        box(0xe64524, x + 0.174, 0.398, s * 1.01, 0.087, 0.236, 0.046, 0.023);
      }
    part("Axles", 0, 0, 0);
    for (const x of [-1.52, 1.52]) disk(steel, x, 0.395, 0, 0.06, 1.9);
    part("Electric drive", 0, 0.38, 0);
    for (const x of [-1.52, 1.52]) {
      disk(steel, x, 0.42, 0, 0.25, 0.84);
      for (let j = -4; j <= 4; j++)
        disk(j === 0 ? copper : black, x, 0.42, j * 0.085, 0.264, 0.018);
      box(white, x, 0.68, 0, 0.41, 0.13, 0.55, 0.04);
    }
    part("Thermal system", -0.65, 0, 0);
    box(black, -2.14, 0.46, 0, 0.11, 0.45, 1.34);
    for (let j = -12; j <= 12; j++)
      box(steel, -2.2, 0.46, j * 0.05, 0.025, 0.42, 0.012);
    for (const s of [-1, 1])
      line(
        0x169fa8,
        0.025,
        [-2.15, 0.62, s * 0.58],
        [-1.5, 0.76, s * 0.62],
        [-1, 0.54, s * 0.78],
        [1, 0.54, s * 0.78],
        [1.5, 0.65, s * 0.56],
      );
    part("Wheels", 0, -0.1, 0);
    for (const x of [-1.52, 1.52])
      for (const s of [-1, 1]) {
        const z = s * 0.905;
        add(new T.TorusGeometry(0.317, 0.085, 14, 56), 0x11151c, x, 0.398, z);
        disk(black, x, 0.398, s * 0.832, 0.309, 0.021);
        for (const k of [-2, -1, 0, 1, 2])
          add(
            new T.TorusGeometry(0.394, 0.006, 5, 52),
            black,
            x,
            0.398,
            z + k * 0.016,
          );
        for (let i = 0; i < 5; i++)
          disk(
            steel,
            x + 0.042 * Math.cos(i * 1.257),
            0.398 + 0.042 * Math.sin(i * 1.257),
            s * 1.073,
            0.008,
            0.009,
          );
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          box(
            i % 2 ? steel : white,
            x + 0.155 * Math.cos(a),
            0.398 + 0.155 * Math.sin(a),
            s * 1.04,
            0.275,
            0.032,
            0.024,
          ).rotation.z = a + (i % 2 ? 0.29 : -0.29);
        }
        add(new T.TorusGeometry(0.29, 0.012, 6, 48), white, x, 0.398, s * 1.04);
        disk(black, x, 0.398, s * 1.055, 0.065, 0.03);
      }
    function loft(rows: Point[][], color: number) {
      const g = new T.BufferGeometry(),
        indices: number[] = [],
        n = rows[0].length;
      rows.forEach((row, i) =>
        row.forEach((_, j) => {
          if (i && j) {
            const k = i * n + j;
            indices.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
          }
        }),
      );
      g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      add(g, color);
    }
    const paint = 0x7897ad;
    if (!body) throw Error("Missing shell");
    for (const doors of [false, true]) {
      part(doors ? "Doors" : "Body shell", 0, doors ? 0.73 : 1.16, 0);
      body.traverse((m) => {
        if (m instanceof T.Mesh && m.name.startsWith("Door") === doors) {
          add(m.geometry, paint);
          m.material.dispose();
        }
      });
      if (doors)
        for (const s of [-1, 1])
          for (const x of [-0.005, 0.888])
            box(
              black,
              x,
              0.845,
              s * (x > 0.5 ? 0.952 : 0.931),
              0.139,
              0.018,
              0.024,
              0.009,
            );
    }
    part("Body shell", 0, 1.16, 0);
    box(black, -2.502, 0.328, 0, 0.078, 0.195, 1.07, 0.03);
    for (const s of [-1, 1]) {
      line(
        black,
        0.024,
        [-2.534, 0.24, 0.46 * s],
        [-2.474, 0.261, 0.62 * s],
        [-2.408, 0.365, 0.735 * s],
      );
      line(
        black,
        0.016,
        [-2.53, 0.429, 0.484 * s],
        [-2.466, 0.411, 0.61 * s],
        [-2.415, 0.519, 0.73 * s],
      );
    }
    for (let i = -2; i <= 2; i++)
      box(steel, -2.547, 0.315 + 0.026 * i, 0, 0.008, 0.005, 1.015);
    box(black, -2.493, 0.19, 0, 0.127, 0.04, 1.372, 0.02);
    for (const s of [-1, 1]) {
      box(
        black,
        -2.408,
        0.382,
        s * 0.684,
        0.096,
        0.283,
        0.218,
        0.046,
      ).rotation.y = -s * 0.32;
      line(
        black,
        0.023,
        [-1.114, 0.196, s * 0.944],
        [0, 0.188, s * 0.933],
        [1.104, 0.198, s * 0.948],
      );
      line(
        black,
        0.005,
        [-2.317, 0.72, s * 0.478],
        [-2, 0.79, s * 0.608],
        [-1.52, 0.839, s * 0.671],
        [-1, 0.935, s * 0.735],
      );
      line(
        paint,
        0.023,
        [-1.96, 0.28, s * 0.99],
        ...Array.from({ length: 33 }, (_, i): Point => [
          -1.52 - 0.435 * Math.cos((i * Math.PI) / 32),
          0.39 + 0.435 * Math.sin((i * Math.PI) / 32),
          s * (1.015 - 0.027 * Math.cos((i * Math.PI) / 32) ** 2),
        ]),
        [-1.084, 0.26, s * 0.975],
      );
      box(black, 2.403, 0.29, s * 0.524, 0.099, 0.149, 0.397, 0.036);
    }
    part("Lighting", -0.18, 1.56, 0);
    box(0xd21a31, 2.455, 0.727, 0, 0.022, 0.042, 0.41, 0.01);
    for (const s of [-1, 1]) {
      const lamp = add(
        new T.SphereGeometry(1, 36, 16),
        0x111f2a,
        -2.245,
        0.77,
        s * 0.695,
      );
      lamp.scale.set(0.196, 0.045, 0.147);
      lamp.rotation.z = 0.36;
      for (const x of [-2.349, -2.24])
        for (const z of [0.644, 0.758])
          box(
            0xe1fcff,
            x,
            0.814 + (x + 2.245) * 0.36,
            s * z,
            0.028,
            0.014,
            0.078,
            0.006,
          ).rotation.z = 0.36;
      line(
        0xd21a31,
        0.021,
        [2.455, 0.727, s * 0.19],
        [2.421, 0.727, s * 0.434],
        [2.36, 0.757, s * 0.72],
        [2.208, 0.798, s * 0.941],
      );
    }
    part("Mirrors", 0, 1.4, 0);
    for (const s of [-1, 1]) {
      line(black, 0.019, [-0.69, 0.963, s * 0.87], [-0.64, 1.038, s * 1.038]);
      add(
        new T.SphereGeometry(1, 24, 12),
        paint,
        -0.646,
        1.052,
        s * 1.053,
      ).scale.set(0.108, 0.053, 0.136);
      box(black, -0.589, 1.049, s * 1.054, 0.05, 0.077, 0.199, 0.025);
    }
    part("Cabin", 0, 1.95, 0);
    const roof = new T.CatmullRomCurve3(
      [
        [-1.11, 0.932, 0.84],
        [-0.36, 1.344, 0.73],
        [0.15, 1.424, 0.71],
        [0.79, 1.367, 0.72],
        [1.81, 1, 0.85],
      ].map((p) => new T.Vector3(...p)),
    ).getPoints(48);
    loft(
      roof.map(({ x, y, z }) => [
        [x, 0.925, -0.919],
        [x, y, -z],
        [x, y + 0.038, 0],
        [x, y, z],
        [x, 0.925, 0.919],
      ]),
      0x213449,
    );
    for (const s of [-1, 1]) {
      line(paint, 0.027, ...roof.map(({ x, y, z }): Point => [x, y, s * z]));
      line(black, 0.042, [0.12, 0.93, s * 0.91], [0.135, 1.41, s * 0.722]);
      line(paint, 0.051, [1.16, 0.95, s * 0.89], [0.85, 1.34, s * 0.726]);
    }
    loft(
      roof.slice(18, 30).map(({ x, y, z }) => [
        [x, y + 0.01, -z],
        [x, y + 0.048, 0],
        [x, y + 0.01, z],
      ]),
      paint,
    );
    root.position.y = -0.7;
  } else if (id === "noctua") {
    const ivory = 0xe6c6a4,
      brown = 0x66382e;
    part("Housing", 0, 0, -1);
    // Mounting face at z=0. One model unit is 30 mm.
    const flange = new T.Shape();
    flange.moveTo(-1.78, -2);
    flange.lineTo(1.78, -2);
    flange.quadraticCurveTo(2, -2, 2, -1.78);
    flange.lineTo(2, 1.78);
    flange.quadraticCurveTo(2, 2, 1.78, 2);
    flange.lineTo(-1.78, 2);
    flange.quadraticCurveTo(-2, 2, -2, 1.78);
    flange.lineTo(-2, -1.78);
    flange.quadraticCurveTo(-2, -2, -1.78, -2);
    function bore(shape: T.Shape, x: number, y: number, r: number) {
      const hole = new T.Path();
      hole.absarc(x, y, r, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    bore(flange, 0, 0, 1.908);
    for (const x of [-1.75, 1.75])
      for (const y of [-1.75, 1.75]) bore(flange, x, y, 0.113);
    for (const z of [-25 / 30 + 0.017, -0.055])
      add(
        new T.ExtrudeGeometry(flange, {
          depth: 0.038,
          curveSegments: 48,
          bevelSegments: 3,
          bevelThickness: 0.017,
          bevelSize: 0.017,
        }),
        ivory,
        0,
        0,
        z,
      );
    const ring = new T.Shape();
    ring.absarc(0, 0, 1.978, 0, Math.PI * 2, false);
    bore(ring, 0, 0, 1.903);
    add(
      new T.ExtrudeGeometry(ring, {
        depth: 0.77,
        curveSegments: 60,
        bevelEnabled: false,
      }),
      ivory,
      0,
      0,
      -0.8,
    );
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const pillar = new T.Shape();
        pillar.absarc(x * 1.75, y * 1.75, 0.187, 0, Math.PI * 2, false);
        bore(pillar, x * 1.75, y * 1.75, 0.11);
        add(
          new T.ExtrudeGeometry(pillar, { depth: 0.71, bevelEnabled: false }),
          ivory,
          0,
          0,
          -0.75,
        );
        box(ivory, x * 1.532, y * 1.532, -0.41, 0.63, 0.064, 0.677).rotation.z =
          (x * y * Math.PI) / 4;
      }
    part("Mounts", 0, 0, 0.4);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const pad = new T.Shape();
        pad.moveTo(1.27, 1.981);
        pad.lineTo(1.96, 1.981);
        pad.lineTo(1.96, 1.25);
        pad.lineTo(1.71, 1.35);
        pad.lineTo(1.33, 1.72);
        bore(pad, 1.75, 1.75, 0.111);
        add(
          new T.ExtrudeGeometry(pad, {
            depth: 0.052,
            bevelThickness: 0.016,
            bevelSize: 0.016,
          }),
          brown,
          0,
          0,
          -0.02,
        ).scale.set(x, y, 1);
      }
    part("Stator arms", 0, 0, -1.51);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.63;
      box(
        ivory,
        1.22 * Math.cos(a),
        1.22 * Math.sin(a),
        -0.446,
        1.52,
        0.144,
        0.082,
        0.035,
      ).rotation.z = a + 0.145;
    }
    disk(ivory, 0, 0, -0.45, 0.703, 0.08);
    part("Rotor", 0, 0, 1.31);
    for (let i = 0; i < 9; i++) {
      const verts: number[] = [],
        tri: number[] = [];
      for (let j = 0; j <= 24; j++)
        for (let k = 0; k <= 14; k++) {
          const t = j / 24,
            u = k / 14,
            r = 0.59 + t * 1.28 - 0.076 * u ** 5;
          const a =
            (i * 2 * Math.PI) / 9 +
            0.48 * t * t +
            (0.76 - 0.27 * t) * (u - 0.5);
          verts.push(
            r * Math.cos(a),
            r * Math.sin(a),
            -0.214 +
              (u - 0.5) * (0.315 - 0.09 * t) +
              0.07 * Math.sin(u * Math.PI),
          );
          const b = j * 15 + k;
          if (k && j) tri.push(b - 16, b - 15, b, b - 16, b, b - 1);
        }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      g.setIndex(tri);
      g.computeVertexNormals();
      add(g, brown);
    }
    disk(brown, 0, 0, -0.083, 0.69, 0.147);
    for (let j = 0; j < 6; j++)
      add(
        new T.TorusGeometry(0.41 + 0.045 * j, 0.007, 5, 64),
        0x935748,
        0,
        0,
        -0.005,
      );
    disk(0x441e19, 0, 0, -0.005, 0.331, 0.014);
    part("Motor", 0, 0, 0.65);
    disk(black, 0, 0, -0.382, 0.618, 0.061);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(
        steel,
        0.409 * Math.cos(a),
        0.409 * Math.sin(a),
        -0.264,
        0.368,
        0.123,
        0.16,
      ).rotation.z = a;
      for (let j = 0; j < 6; j++) {
        const r = 0.295 + 0.04 * j;
        add(
          new T.TorusGeometry(0.116, 0.018, 6, 16),
          copper,
          r * Math.cos(a),
          r * Math.sin(a),
          -0.262,
        ).rotation.set(0, Math.PI / 2, a, "ZXY");
      }
    }
    part("Bearing", 0, 0, 0.28);
    disk(steel, 0, 0, -0.235, 0.208, 0.38);
    disk(black, 0, 0, -0.17, 0.105, 0.347);
    part("Wiring", 0, 0, -0.65);
    for (let i = 0; i < 4; i++)
      line(
        [black, blue, 0xf5bd33, 0x297451][i],
        0.017,
        [0.31, -0.34, -0.46],
        [1.55, -1.15, -0.48],
        [1.912, -1.2, -0.55],
        [2.25, -1.44 + i * 0.04, -0.35],
        [2.21, -0.19 + i * 0.04, -0.17],
      );
    box(black, 2.185, 0.043, -0.165, 0.226, 0.389, 0.166, 0.024);
  } else if (id === "charx") {
    part("Enclosure", 0, 0, -1.7);
    box(steel, 0, 0, -1.48, 2.85, 3.04, 0.13, 0.06);
    for (const s of [-1, 1]) box(steel, s * 1.4, 0, -0.97, 0.08, 3, 1);
    part("Mount", 0, 0, -0.65);
    box(black, 0, 0, 0, 2.52, 2.52, 0.3, 0.15);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        disk(steel, x, y, 0.16, 0.126, 0.05);
        disk(black, x, y, 0.19, 0.055, 0.024);
      }
    part("Housing", 0, 0, 0.3);
    disk(0x303d49, 0, 0, 0.41, 1.04, 0.62);
    for (let i = 0; i < 4; i++)
      disk(black, 0, 0, 0.22 + i * 0.14, 1.086, 0.053);
    part("Interface", 0, 0, 1.14);
    disk(black, 0, 0, 0.8, 1.095, 0.24);
    disk(0x485666, 0, 0, 0.944, 0.904, 0.07);
    add(new T.TorusGeometry(0.979, 0.044, 10, 64), 0x16b9ad, 0, 0, 0.93);
    box(black, 0, 0.804, 1, 0.84, 0.16, 0.08, 0.04);
    part("Contacts", 0, 0, 1.7);
    for (const [x, y] of [
      [-0.23, 0.48],
      [0.23, 0.48],
      [-0.49, 0.04],
      [0, 0.04],
      [0.49, 0.04],
      [-0.27, -0.434],
      [0.27, -0.434],
    ]) {
      const r = y > 0.4 ? 0.115 : 0.185;
      disk(black, x, y, 1, r, 0.1);
      disk(0xc69b58, x, y, 0.19, r * 0.67, 1.75);
      disk(black, x, y, 1.07, r * 0.47, 0.02);
    }
    part("Actuator", 0, 0.85, 0);
    box(black, 0, 1.17, -0.41, 1.3, 0.535, 0.9, 0.09);
    box(0x14ac98, 0.25, 1.44, -0.41, 0.4, 0.05, 0.54);
    part("Rear assembly", 0, 0, -0.94);
    disk(0x334557, 0, 0, -0.49, 0.91, 0.72);
    for (let i = -2; i <= 2; i++) disk(copper, i * 0.295, 0, -1, 0.094, 0.36);
  } else {
    part("Frame", 0, -0.1, 0);
    for (const s of [-1, 1]) {
      box(steel, 0, 0, s * 1.22, 4.92, 0.1, 0.046);
      box(steel, s * 2.44, 0, 0, 0.045, 0.1, 2.44);
    }
    part("Rear layer", 0, -0.62, 0);
    box(white, 0, -0.04, 0, 4.85, 0.024, 2.41);
    part("Encapsulation", 0, -0.29, 0);
    box(steel, 0, -0.018, 0, 4.83, 0.014, 2.4);
    part("Cells", 0, 0.31, 0);
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 6; j++) {
        const x = (i - 11.5) * 0.2,
          z = (j - 2.5) * 0.398;
        box(
          (i + j) % 3 ? 0x0d2243 : 0x102748,
          x,
          0.005,
          z,
          0.197,
          0.018,
          0.394,
          0.007,
        );
      }
    part("Interconnects", 0, 0.12, 0);
    for (let j = 0; j < 6; j++)
      for (const s of [-1, 1]) {
        box(
          copper,
          0,
          -0.006,
          (j - 2.5) * 0.398 + s * 0.103,
          4.76,
          0.003,
          0.009,
        );
        box(steel, s * 2.39, -0.006, (j - 2.5) * 0.398, 0.012, 0.004, 0.217);
      }
    part("Frame", 0, -0.1, 0);
    for (const s of [-1, 1]) {
      box(black, 0, 0.052, s * 1.197, 4.85, 0.012, 0.014);
      box(steel, 0, -0.056, s * 1.173, 4.88, 0.013, 0.124);
      for (const x of [-2.32, 2.32])
        box(black, x, -0.064, s * 1.16, 0.037, 0.005, 0.033);
    }
    part("Front glass", 0, 0.95, 0);
    box(0x5482ad, 0, 0.032, 0, 4.84, 0.022, 2.4);
    part("Junction box", 0, -1, 0);
    for (const z of [-0.72, 0, 0.72]) {
      box(black, 0, -0.115, z, 0.231, 0.12, 0.362, 0.024);
      box(0x344354, 0, -0.177, z, 0.213, 0.018, 0.341, 0.009);
      for (const s of [-1, 1])
        box(steel, s * 0.079, -0.188, z, 0.027, 0.01, 0.025);
    }
    part("Bypass circuits", 0, -1.17, 0);
    for (const z of [-0.72, 0, 0.72]) {
      for (const s of [-1, 1]) {
        box(copper, 0, -0.106, z + s * 0.096, 0.162, 0.024, 0.094);
        disk(steel, 0, -0.106, z + s * 0.048, 0.019, 0.106);
      }
      disk(black, 0, -0.106, z, 0.044, 0.094);
      disk(steel, 0, -0.106, z + 0.025, 0.046, 0.017);
    }
    part("Cables", 0, -1.37, 0);
    for (const s of [-1, 1]) {
      line(
        black,
        0.019,
        [0, -0.121, s * 0.72],
        [s * 0.52, -0.213, s * 0.87],
        [s * 1.14, -0.143, s * 0.37],
        [s * 1.36, -0.134, s * 0.37],
      );
      for (let j = 0; j < 8; j++)
        disk(
          j === 7 ? steel : black,
          s * (1.36 + j * 0.032),
          -0.134,
          s * 0.37,
          j % 2 ? 0.048 : 0.056,
          0.034,
        ).rotation.y = Math.PI / 2;
    }
  }
  // Batch by surface within a part, preserving component-level picking.
  for (const g of root.children) {
    const batches = new Map<
      number,
      T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]
    >();
    for (const m of g.children as T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >[]) {
      const key = m.material.color.getHex();
      const batch = batches.get(key) ?? [];
      batch.push(m);
      batches.set(key, batch);
    }
    for (const batch of batches.values()) {
      if (batch.length < 2) continue;
      const geo = mergeGeometries(
        batch.map((m) => {
          m.updateMatrix();
          const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
          geo.deleteAttribute("uv");
          geo.deleteAttribute("tangent");
          return geo.applyMatrix4(m.matrix);
        }),
      );
      g.add(new T.Mesh(geo, batch[0].material));
      for (const m of batch) {
        g.remove(m);
        m.geometry.dispose();
        if (m !== batch[0]) m.material.dispose();
      }
    }
  }
  return root;
}
