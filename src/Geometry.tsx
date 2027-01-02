// © 2027 Farah Zainab
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Asset } from "./imports";
import type { Save } from "./Drawing";

const views = {
  Isometric: [1, -1, 1.35],
  Front: [0, 0, 1],
  Back: [0, 0, -1],
  Top: [0, 1, 0],
  Bottom: [0, -1, 0],
  Right: [1, 0, 0],
  Left: [-1, 0, 0],
};
type Direction = keyof typeof views;
export type Pose = { direction: T.Vector3; up: T.Vector3 };
export type CameraLink = { receive?: (p: Pose) => void };
type Config = {
  mode: string;
  hidden: number[];
  selected: number;
  solo: boolean;
};
type API = {
  render: (state: Config) => void;
  fit: (dir?: Direction) => void;
  zoom: (amount: number) => void;
  snapshot: () => string;
};

function mount(
  host: HTMLElement,
  asset: Asset,
  link: CameraLink,
  emit: (p: Pose) => void,
  pick: (i: number) => void,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  const canvas = renderer.domElement;
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1);
  scene.background = new T.Color("#eff3f9");
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.12;
  controls.maxZoom = 80;
  const diffuse = new T.HemisphereLight(0xffffff, 0x8995ac, 1.8);
  const light = new T.DirectionalLight(0xffffff, 2.4);
  light.position.set(2, 4, 5);
  camera.add(light);
  scene.add(camera, diffuse);
  const materials = [
    0x6287ae, 0x215be2, 0x354c68, 0x96a8bb, 0x536e87, 0xabbccc,
  ].map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        roughness: 0.48,
        metalness: 0.18,
        flatShading: true,
      }),
  );
  const bounds = new T.Box3();
  const meshes = asset.model.parts.map(({ points, name }, i) => {
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.BufferAttribute(points, 3));
    geom.computeBoundingBox();
    bounds.union(geom.boundingBox!);
    const mesh = new T.Mesh(geom, materials[0]);
    // Display colors separate imported surfaces. They do not describe materials.
    mesh.userData.shade =
      i === 0
        ? 0
        : 2 +
          (Array.from(name).reduce(
            (h, c) => (h * 31 + c.charCodeAt(0)) >>> 0,
            0,
          ) %
            4);
    mesh.name = name;
    mesh.userData.i = i;
    scene.add(mesh);
    return mesh;
  });
  const center = bounds.getCenter(new T.Vector3()),
    radius = bounds.getSize(new T.Vector3()).length() / 2;
  camera.near = radius * 0.001;
  camera.far = radius * 20;
  const draw = () => renderer.render(scene, camera);
  function resize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(
      Math.min(2, devicePixelRatio, 2200 / Math.max(w, h)),
    );
    renderer.setSize(w, h);
    camera.right = radius * 1.08 * Math.max(1, w / h);
    camera.left = -camera.right;
    camera.top = radius * 1.08 * Math.max(1, h / w);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    draw();
  }
  let receiving = false;
  function orient({ direction, up }: Pose) {
    camera.up.copy(up);
    camera.position
      .copy(controls.target)
      .addScaledVector(direction, 4 * radius);
    camera.lookAt(controls.target);
    controls.update();
    draw();
  }
  let isolated = -1;
  function fit(dir?: Direction) {
    const direction = dir
      ? new T.Vector3(...views[dir]).normalize()
      : camera.position.clone().sub(controls.target).normalize();
    const box = meshes[isolated]?.geometry.boundingBox;
    const diameter = box?.getSize(new T.Vector3()).length();
    controls.target.copy(box ? box.getCenter(new T.Vector3()) : center);
    camera.zoom = diameter ? Math.min(80, (2 * radius) / diameter) : 1;
    camera.updateProjectionMatrix();
    orient({ direction, up: dir ? new T.Vector3(0, 1, 0) : camera.up.clone() });
  }
  controls.addEventListener("change", () => {
    draw();
    if (!receiving)
      emit({
        direction: camera.position.clone().sub(controls.target).normalize(),
        up: camera.up.clone(),
      });
  });
  link.receive = (p) => {
    receiving = true;
    try {
      orient(p);
    } finally {
      receiving = false;
    }
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(host);
  fit("Isometric");
  resize();
  let start = [0, 0];
  canvas.onpointerdown = (e) => {
    start = [e.clientX, e.clientY];
  };
  canvas.onclick = (e) => {
    if (Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 4) return;
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) * 2) / r.width - 1,
        1 - ((e.clientY - r.top) * 2) / r.height,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      meshes.filter((m) => m.visible),
      false,
    )[0];
    if (hit) pick(hit.object.userData.i);
  };
  return {
    render({ mode, hidden, selected, solo }: Config) {
      for (const mat of materials) {
        mat.wireframe = mode === "Wireframe";
        mat.transparent = mode === "X-ray";
        mat.opacity = mat.transparent ? 0.29 : 1;
        mat.depthWrite = !mat.transparent;
        mat.needsUpdate = true;
      }
      meshes.forEach((m, i) => {
        m.visible = solo ? selected === i : !hidden.includes(i);
        m.material = materials[selected === i ? 1 : m.userData.shade];
      });
      const next = solo ? selected : -1;
      if (next !== isolated) {
        isolated = next;
        fit();
      } else draw();
    },
    fit,
    zoom(amount: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * amount, 0.12, 80);
      camera.updateProjectionMatrix();
      draw();
    },
    snapshot() {
      draw();
      return canvas.toDataURL("image/jpeg", 0.94);
    },
    dispose() {
      watcher.disconnect();
      delete link.receive;
      controls.dispose();
      for (const m of meshes) m.geometry.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
export default function Geometry({
  asset,
  config,
  link,
  emit,
  pick,
  save,
  label,
  legend,
  extent,
}: {
  asset: Asset;
  config: Config;
  link: CameraLink;
  emit: (p: Pose) => void;
  pick: (i: number) => void;
  save: (s: Save) => void;
  label: string;
  legend: string[];
  extent?: number[];
}) {
  const host = useRef<HTMLDivElement>(null),
    api = useRef<API | null>(null),
    [failed, fail] = useState(false);
  useEffect(() => {
    try {
      const active = mount(host.current!, asset, link, emit, pick);
      api.current = active;
      fail(false);
      return () => {
        save(() => undefined);
        active.dispose();
        api.current = null;
      };
    } catch {
      fail(true);
    }
  }, [asset]);
  useEffect(() => {
    api.current?.render(config);
    save((include) =>
      api.current
        ? {
            label: label + " / " + asset.file + " / " + config.mode,
            image: api.current.snapshot(),
            legend: include
              ? legend
              : legend.filter((s) => !s.startsWith("User link")),
            imported: true,
            extent,
          }
        : undefined,
    );
  });
  return (
    <div className="geometry">
      <b>
        {label} · {asset.file}
      </b>
      <div ref={host} className="meshHost">
        {failed && (
          <p role="alert">
            WebGL 2 unavailable. Check hardware acceleration or try a smaller
            model.
          </p>
        )}
      </div>
      <div className="paperTools">
        <button
          aria-label={"Zoom out " + label}
          onClick={() => api.current?.zoom(0.8)}
        >
          −
        </button>
        <button onClick={() => api.current?.fit()}>Fit</button>
        <button
          aria-label={"Zoom in " + label}
          onClick={() => api.current?.zoom(1.25)}
        >
          +
        </button>
        <select
          aria-label={"View " + label}
          value=""
          onChange={(e) => api.current?.fit(e.target.value as Direction)}
        >
          <option disabled value="">
            View
          </option>
          {Object.keys(views).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button onClick={() => api.current?.fit("Isometric")}>Reset</button>
      </div>
    </div>
  );
}
