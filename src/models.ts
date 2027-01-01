// © 2027 Farah Zainab. Schematic geometry in arbitrary scene units.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
type Point = [number, number, number];
const black = 0x172333,
  steel = 0x8191a4,
  white = 0xcbd6e5,
  blue = 0x2858ba,
  copper = 0xde7739;
export function build(id: string) {
  const root = new T.Group();
  let group: T.Group;
  function part(name: string, ...offset: Point) {
    group = new T.Group();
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
        roughness: 0.59,
        metalness: 0.18,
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
  if (id === "taycan") {
    part("Chassis", 0, -0.35, 0);
    box(steel, 0, 0.24, 0, 4, 0.13, 1.42, 0.06);
    part("Battery", 0, -1, 0);
    box(black, 0, 0.35, 0, 2.14, 0.2, 1.75, 0.05);
    for (let i = -5; i <= 5; i++)
      for (const s of [-1, 1])
        box(blue, i * 0.19, 0.46, s * 0.41, 0.175, 0.1, 0.79, 0.02);
    line(copper, 0.026, [-1.42, 0.5, 0], [0, 0.52, 0], [1.45, 0.5, 0]);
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
        disk(black, x, 0.398, z, 0.32, 0.195);
        disk(steel, x, 0.398, s * 1.004, 0.244, 0.01);
        box(0xe44726, x + 0.17, 0.398, s * 1.017, 0.08, 0.23, 0.034, 0.02);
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
          ).rotation.z = a + 0.18;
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
    part("Body shell", 0, 1.1, 0);
    const curve = new T.CatmullRomCurve3(
      [
        [-2.48, 0.57, 0.65],
        [-2.38, 0.71, 0.88],
        [-2, 0.84, 0.99],
        [-1.52, 0.9, 1.01],
        [-0.91, 0.934, 0.96],
        [0.35, 0.96, 0.96],
        [1.51, 1.01, 1.025],
        [2.25, 0.95, 0.98],
        [2.46, 0.86, 0.81],
      ].map((p) => new T.Vector3(...p)),
    );
    const rows = curve.getPoints(146).map(({ x, y, z }): Point[] => {
      const dx = Math.abs(Math.abs(x) - 1.52),
        low = dx < 0.435 ? 0.398 + Math.sqrt(0.435 ** 2 - dx ** 2) : 0.195;
      const side = (s: number): Point[] => [
        [x, low, z * s * 0.94],
        [x, low + 0.03, z * s],
        [x, y - 0.08, z * s],
        [x, y, z * s * 0.92],
        [x, y + 0.016, z * s * 0.78],
      ];
      return [...side(-1), [x, y - 0.018, 0], ...side(1).reverse()];
    });
    loft(rows, white);
    for (const row of [rows[0], rows.at(-1)!])
      loft([row, row.map(([x]) => [x, 0.34, 0])], white);
    box(black, -2.49, 0.33, 0, 0.05, 0.19, 1.28, 0.025);
    box(black, -2.46, 0.195, 0, 0.12, 0.05, 1.53, 0.022);
    box(0xbe192b, 2.47, 0.72, 0, 0.038, 0.06, 1.65, 0.018);
    for (const s of [-1, 1]) {
      line(
        steel,
        0.006,
        [-2.4, 0.703, s * 0.505],
        [-2, 0.858, s * 0.555],
        [-1.52, 0.917, s * 0.638],
        [-1.04, 0.946, s * 0.76],
      );
      line(
        steel,
        0.006,
        [-0.76, 0.94, s * 0.894],
        [-0.884, 0.832, s * 0.97],
        [-0.927, 0.54, s * 0.968],
        [-0.89, 0.275, s * 0.964],
      );
      box(black, 0, 0.19, s * 0.952, 2.17, 0.085, 0.09, 0.04);
      const lamp = box(
        black,
        -2.31,
        0.739,
        s * 0.703,
        0.34,
        0.068,
        0.283,
        0.033,
      );
      lamp.rotation.z = 0.42;
      for (const x of [-2.4, -2.29])
        for (const z of [0.643, 0.763])
          box(
            0xc3eeff,
            x,
            0.79 + (x + 2.31) * 0.44,
            s * z,
            0.034,
            0.023,
            0.09,
            0.01,
          ).rotation.z = 0.42;
      box(black, -2.42, 0.42, s * 0.755, 0.134, 0.24, 0.17, 0.056);
      box(black, -0.695, 1.052, s * 1.013, 0.185, 0.092, 0.213, 0.045);
      for (const x of [-0.04, 0.93])
        box(steel, x, 0.856, s * 0.994, 0.144, 0.022, 0.02);
      line(
        steel,
        0.006,
        [0.11, 0.94, s * 0.917],
        [0.11, 0.85, s * 0.975],
        [0.09, 0.29, s * 0.965],
      );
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
      line(white, 0.027, ...roof.map(({ x, y, z }): Point => [x, y, s * z]));
      line(black, 0.042, [0.12, 0.93, s * 0.91], [0.135, 1.41, s * 0.722]);
      line(white, 0.051, [1.16, 0.95, s * 0.89], [0.85, 1.34, s * 0.726]);
    }
    loft(
      roof.slice(17, 32).map(({ x, y, z }) => [
        [x, y + 0.01, -z],
        [x, y + 0.048, 0],
        [x, y + 0.01, z],
      ]),
      white,
    );
    root.position.y = -0.7;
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
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const x = (i - 5.5) * 0.4,
          z = (j - 5.5) * 0.199;
        box(
          (i + j) % 3 ? 0x152d55 : 0x193360,
          x,
          0.005,
          z,
          0.392,
          0.018,
          0.194,
          0.008,
        );
      }
    for (let i = 0; i < 48; i++)
      box(0x55749e, (i - 23.5) * 0.1, 0.017, 0, 0.004, 0.003, 2.38);
    part("Front glass", 0, 0.95, 0);
    box(0x8bc4f3, 0, 0.032, 0, 4.84, 0.022, 2.4);
    part("Junction box", 0, -1, 0);
    box(black, 0, -0.12, 0, 0.58, 0.16, 0.36, 0.04);
    part("Cables", 0, -1.37, 0);
    for (const s of [-1, 1])
      line(
        black,
        0.026,
        [0, -0.13, 0],
        [s * 0.64, -0.22, 0.31],
        [s * 1.2, -0.18, 0],
        [s * 1.52, -0.17, -0.27],
      );
  }
  return root;
}
