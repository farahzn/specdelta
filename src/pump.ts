// © 2027 Farah Zainab. Millimetres from the suction face, shaft along -Z.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { products } from "./domain";

export function pump(
  root: T.Group,
  variant: number,
  dimensions?: Record<string, number>,
) {
  const rows = products.find((p) => p.id === "pump")!.rows;
  const mm = (key: string) => {
    if (dimensions?.[key]) return dimensions[key];
    const row = rows.find((r) => r.id === "pump-" + key)!;
    return (variant ? row.after : row.before)!.value!;
  };
  const length = mm("length"),
    h = mm("height"),
    rise = mm("rise"),
    shaft = mm("shaft") / 2;
  const blue = 0x16478e,
    lip = 0x2563ad,
    dark = 0x0b2549,
    steel = 0xa9bbc8,
    iron = 0x414e5a,
    bronze = 0xd59140,
    copper = 0xc65b25;
  const tau = Math.PI * 2;
  let g: T.Group;
  function part(name: string, z: number, y = 0, x = 0) {
    g = new T.Group();
    g.name = name;
    g.scale.setScalar(0.008);
    g.userData.offset = new T.Vector3(x, y, z).multiplyScalar(0.008);
    root.add(g);
  }
  function surface(geo: T.BufferGeometry, c: number, z: number, x = 0, y = 0) {
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: c,
        side: T.DoubleSide,
        roughness: c === steel ? 0.24 : 0.36,
        metalness: [steel, copper, bronze, iron].includes(c) ? 0.7 : 0.27,
      }),
    );
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  function box(
    c: number,
    w: number,
    h: number,
    d: number,
    z: number,
    x = 0,
    y = 0,
    r = 1,
  ) {
    return surface(new RoundedBoxGeometry(w, h, d, 1, r), c, z, x, y);
  }
  function cylinder(
    c: number,
    r: number,
    d: number,
    z: number,
    x = 0,
    y = 0,
    n = 64,
  ) {
    const m = surface(new T.CylinderGeometry(r, r, d, n), c, z, x, y);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function ring(c: number, r: number, bore: number, d: number, z: number) {
    const b = Math.min(2, d / 4, (r - bore) / 4);
    const profile = [
      [bore, -d / 2],
      [r - b, -d / 2],
      [r, -d / 2 + b],
      [r, d / 2 - b],
      [r - b, d / 2],
      [bore, d / 2],
      [bore, -d / 2],
    ];
    const geo = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      80,
    );
    return surface(geo.rotateX(Math.PI / 2), c, z);
  }
  function around(
    n: number,
    r: number,
    fn: (x: number, y: number, a: number) => void,
  ) {
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + 0.5)) / n;
      fn(r * Math.cos(a), r * Math.sin(a), a);
    }
  }
  function flange(out: boolean) {
    const R = (out ? mm("od") : mm("suction")) / 2,
      K = out ? mm("pcd") / 2 : 72.5,
      bore = out ? (variant ? 25 : 20) : 32.5;
    const start = g.children.length;
    const shape = new T.Shape();
    shape.absarc(0, 0, R - 1, 0, tau, false);
    function hole(x: number, y: number, r: number) {
      const p = new T.Path();
      p.absarc(x, y, r, 0, tau, true);
      shape.holes.push(p);
    }
    hole(0, 0, bore + 1);
    around(4, K, (x, y) => hole(x, y, 10));
    surface(
      new T.ExtrudeGeometry(shape, {
        depth: 15,
        curveSegments: 36,
        bevelSegments: 2,
        bevelThickness: 1,
        bevelSize: 1,
      }),
      blue,
      -18,
    );
    ring(steel, K - 12, bore, 2, -1);
    for (let i = 0; i < 4; i++)
      ring(iron, bore + 4 + i * 3, bore + 3.45 + i * 3, 0.2, -0.12);
    const d = out ? rise - 85 : 47;
    ring(blue, bore + 11, bore, d, -18 - d / 2);
    ring(lip, bore + 15, bore + 8, 8, -22);
    if (out)
      for (const m of g.children.slice(start)) {
        m.rotateX(-Math.PI / 2);
        m.position.set(0, rise + m.position.z, -80);
      }
  }
  part("Inlet", 252);
  flange(false);
  part("Discharge", 95, 145);
  flange(true);
  part("Volute", 148);
  // Revolved casing lips and hollow interior leave the impeller accessible.
  ring(blue, 116, 94, 58, -80);
  ring(lip, 121, 96, 10, -104);
  ring(blue, 111, 33, 12, -52);
  ring(lip, 78, 33, 8, -44);
  ring(blue, 55, 33, 14, -37);
  around(10, 109, (x, y, a) => {
    cylinder(blue, 12, 65, -80, x, y, 24);
    cylinder(steel, 8, 7, -44, x, y, 6);
    box(blue, 46, 5, 9, -45, x * 0.78, y * 0.78, 2).rotation.z = a;
  });
  const plug = cylinder(bronze, 10, 14, -80, 66, 103, 6);
  plug.rotation.x = 0;
  part("Impeller", 50, 0, 68);
  const metal = variant ? iron : steel;
  ring(metal, 88, shaft, 6, -93);
  ring(metal, 88, 34, 4, -66);
  ring(metal, 35, 29, 14, -59);
  around(7, 0, (_, __, a) => {
    const path = new T.Shape();
    path.moveTo(26, 0);
    path.quadraticCurveTo(58, 3, 68, 51);
    path.lineTo(65, 53);
    path.quadraticCurveTo(54, 8, 26, 4);
    path.closePath();
    surface(
      new T.ExtrudeGeometry(path, {
        depth: 22,
        bevelSize: 0.6,
        bevelThickness: 0.6,
      }),
      metal,
      -90,
    ).rotation.z = a;
  });
  cylinder(steel, 19, 30, -79);
  cylinder(iron, 13, 10, -59, 0, 0, 6);
  part("Bracket", -40);
  ring(blue, 116, shaft + 14, 16, -119);
  ring(dark, 101, shaft + 12, 6, -130);
  ring(blue, 84, 58, 43, -151);
  ring(lip, 100, 51, 9, -171);
  around(8, 78, (x, y, a) => {
    box(blue, 55, 7, 43, -151, x, y).rotation.z = a;
    cylinder(steel, 7, 6, -129, x * 1.3, y * 1.3, 6);
  });
  part("Shaft", 0, 0, 256);
  cylinder(steel, shaft, length - 119, -(length + 1) / 2);
  part("Seal", 15, 154);
  ring(iron, shaft + 12, shaft, 8, -104);
  ring(steel, shaft + 10, shaft, 6, -112);
  const points = Array.from(
    { length: 129 },
    (_, i) =>
      new T.Vector3(
        (shaft + 6) * Math.sin(i * 0.39),
        (shaft + 6) * Math.cos(i * 0.39),
        -117 - i * 0.19,
      ),
  );
  surface(
    new T.TubeGeometry(new T.CatmullRomCurve3(points), 128, 1.65, 8),
    steel,
    0,
  );
  ring(bronze, shaft + 10, shaft, 5, -143);
  part("Bearings", 0, -170);
  for (const z of [-160, 86 - length]) {
    ring(iron, 46, 38, 19, z);
    ring(steel, 23, shaft, 19, z);
    around(11, 30, (x, y) =>
      surface(new T.SphereGeometry(7.5, 16, 12), steel, z, x, y),
    );
  }
  part("Feet", 130, -95);
  for (const s of [-1, 1]) {
    const x = (s * mm("pitch")) / 2;
    box(blue, 53, 12, 100, -80, x, -h + 6, 3);
    box(blue, 14, h - 47, 77, -80, x * 0.86, -(h + 47) / 2, 3).rotation.z =
      s * 0.21;
    for (const z of [-45, -115]) {
      cylinder(iron, 7, 2, z, x, -h + 12).rotation.x = 0;
    }
  }
  const end = length - 72,
    d = end - 176,
    z = -176 - d / 2;
  part("Motor", -135);
  ring(blue, 94, 85, d, z);
  for (const pos of [-182, -end + 7]) ring(lip, 103, 82, 12, pos);
  around(46, 102, (x, y, a) => {
    box(blue, 19, 4, d - 24, z, x, y, 1.5).rotation.z = a;
  });
  ring(blue, 95, shaft, 10, -end);
  box(steel, 3, 45, 103, z, 113, 0);
  for (let i = 0; i < 7; i++)
    box(iron, 1, 1.7, i ? 72 : 91, z, 115, 15 - i * 5);
  part("Windings", -64, 225);
  ring(iron, 84, 61, d - 20, z);
  around(26, 70, (x, y, a) => {
    box(copper, 15, 12, d - 2, z, x, y, 5).rotation.z = a;
  });
  part("Rotor core", -110, -195);
  ring(iron, 58, shaft, d - 20, z);
  around(27, 57, (x, y, a) => {
    box(bronze, 3, 4, d - 28, z, x, y).rotation.z = a;
  });
  for (const pos of [z + d / 2 - 12, z - d / 2 + 12])
    ring(steel, 60, shaft, 8, pos);
  part("Terminal box", -90, 274);
  box(blue, 121, 55, 129, z, 0, 122, 6);
  box(lip, 127, 11, 135, z, 0, 153, 4);
  for (const s of [-1, 1]) {
    cylinder(steel, 16, 21, z + s * 32, 69, 123, 6).rotation.y = Math.PI / 2;
    cylinder(iron, 10, 2, z + s * 32, 80, 123).rotation.y = Math.PI / 2;
    for (const t of [-1, 1])
      cylinder(steel, 4, 4, z + s * 56, t * 53, 160, 6).rotation.x = 0;
  }
  part("Cooling fan", -248);
  ring(dark, 96, 91, 68, 36 - length);
  around(13, 49, (x, y, a) => {
    box(iron, 75, 5, 32, 39 - length, x, y).rotation.z = a + 0.2;
  });
  for (let r = 9; r <= 90; r += 9) ring(blue, r, r - 3, 4, 2 - length);
  around(8, 46, (x, y, a) => {
    box(blue, 93, 4, 4, 2 - length, x, y).rotation.z = a;
  });
}
