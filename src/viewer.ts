// © 2027 Farah Zainab
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { build } from "./models";
export type View = {
  mode: string;
  part: string;
  hidden: string[];
  solo: boolean;
  explode: boolean;
};
export function create(
  host: HTMLElement,
  id: string,
  pick: (name: string) => void,
) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.22;
  controls.maxZoom = 16;
  const light = new T.DirectionalLight(0xfffaff, 1.52);
  light.position.set(-4, 7, 3);
  const rim = new T.DirectionalLight(0xe4efff, 1.27);
  rim.position.set(4, 3, -6);
  const root = build(id);
  scene.add(root, light, rim, new T.HemisphereLight(0xffffff, 0x939eb4, 1.3));
  const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh) meshes.push(o);
  });
  const ink = new T.LineBasicMaterial({ color: 0x263953 });
  const accent = new T.LineBasicMaterial({ color: 0x174ce7 });
  meshes.forEach((m) => {
    m.userData.base = m.material.color.clone();
  });
  const axes = document.createElement("div");
  axes.className = "axes";
  host.append(axes);
  const draw = () => {
    renderer.render(scene, camera);
    axes.replaceChildren(
      ...["X", "Y", "Z"].map((name, i) => {
        const v = new T.Vector3()
          .setComponent(i, 1)
          .applyQuaternion(camera.quaternion.clone().invert());
        const tag = document.createElement("span");
        tag.textContent = name;
        tag.style.transform =
          "translate(" + v.x * 23 + "px," + -v.y * 23 + "px)";
        return tag;
      }),
    );
  };
  controls.addEventListener("change", draw);
  let state: View = {
    mode: "Solid",
    part: "",
    solo: false,
    hidden: [],
    explode: false,
  };
  function update(next: View) {
    state = next;
    for (const g of root.children) {
      g.visible = next.solo
        ? g.name === next.part
        : !next.hidden.includes(g.name);
      g.position.copy(g.userData.offset).multiplyScalar(next.explode ? 1 : 0);
    }
    for (const m of meshes) {
      const name = m.parent!.name,
        selected = name === next.part,
        wire = next.mode === "Wireframe";
      const exterior = [
        "Body shell",
        "Cabin",
        "Chassis",
        "Housing",
        "Interface",
        "Mount",
        "Enclosure",
        "Front glass",
        "Rear layer",
        "Encapsulation",
      ].includes(name);
      const faded =
        !selected &&
        ((next.mode === "X-ray" && exterior) || (next.part && exterior));
      const mat = m.material;
      mat.polygonOffset = wire;
      mat.polygonOffsetFactor = 1;
      mat.polygonOffsetUnits = 2;
      mat.opacity = faded
        ? 0.109
        : name === "Front glass" && !selected && !wire
          ? 0.14
          : 1;
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = !mat.transparent;
      mat.color.copy(m.userData.base);
      if (wire || selected)
        mat.color.setHex(selected ? (wire ? 0xb7d2ff : 0x3267ff) : 0xffffff);
      mat.emissive.setHex(
        wire ? (selected ? 0x38547a : 0x969696) : selected ? 0x082a93 : 0,
      );
      if (wire && !m.children.length)
        m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry, 27), ink));
      if (m.children.length) {
        const edges = m.children[0] as T.LineSegments;
        edges.visible = wire && !faded;
        edges.material = selected ? accent : ink;
      }
    }
    draw();
  }
  function fit() {
    const bounds = new T.Box3();
    root.updateMatrixWorld(true);
    for (const g of root.children) if (g.visible) bounds.expandByObject(g);
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new T.Vector3()),
      dir = camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(dir, 14);
    camera.zoom = 1;
    controls.update();
    camera.updateMatrixWorld();
    const view = new T.Box3();
    for (const m of meshes)
      if (m.parent!.visible) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        view.union(
          m.geometry
            .boundingBox!.clone()
            .applyMatrix4(
              new T.Matrix4().multiplyMatrices(
                camera.matrixWorldInverse,
                m.matrixWorld,
              ),
            ),
        );
      }
    const size = view.getSize(new T.Vector3());
    camera.zoom = 0.82 * Math.min((2 * camera.right) / size.x, 6 / size.y);
    camera.updateProjectionMatrix();
    draw();
  }
  function orient(label: string) {
    const front = id === "taycan" ? [-1, 0, 0] : [0, 0, 1];
    const dir =
      label === "Front"
        ? front
        : label === "Side"
          ? id === "taycan"
            ? [0, 0, 1]
            : [1, 0, 0]
          : label === "Top"
            ? [0, 1, 0.0001]
            : id === "charx"
              ? [0.57, 0.42, 1]
              : id === "longi"
                ? [-0.52, 1.12, 1]
                : [-0.79, 0.425, 1];
    camera.position.set(dir[0], dir[1], dir[2]);
    controls.target.set(0, 0, 0);
    controls.update();
    fit();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.right = (3 * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    fit();
  }
  update(state);
  orient("Isometric");
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  let down = [0, 0];
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
  };
  canvas.onpointerup = (e) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (e.offsetX / canvas.clientWidth) * 2 - 1,
        1 - (e.offsetY / canvas.clientHeight) * 2,
      ),
      camera,
    );
    const hits = ray.intersectObjects(
      meshes.filter((m) => m.parent!.visible),
      false,
    );
    const hit =
      hits.find(
        (h) => ((h.object as T.Mesh).material as T.Material).opacity === 1,
      ) ?? hits[0];
    if (hit) pick(hit.object.parent!.name);
  };
  return {
    update,
    fit,
    orient,
    zoom: (scale: number) => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * scale, 0.22, 16);
      camera.updateProjectionMatrix();
      draw();
    },
    capture: (sketch = false, all = false) => {
      const prev = state;
      const position = camera.position.clone(),
        target = controls.target.clone(),
        zoom = camera.zoom;
      if (sketch || all)
        update({
          ...prev,
          mode: sketch ? "Wireframe" : prev.mode,
          ...(all ? { hidden: [], solo: false, part: "" } : {}),
        });
      if (all && (prev.solo || prev.hidden.length)) fit();
      const ratio = renderer.getPixelRatio();
      try {
        renderer.setPixelRatio(
          Math.max(
            ratio,
            Math.min(
              3,
              1800 / Math.max(canvas.clientHeight, canvas.clientWidth),
            ),
          ),
        );
        draw();
        return canvas.toDataURL();
      } finally {
        renderer.setPixelRatio(ratio);
        camera.position.copy(position);
        controls.target.copy(target);
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        controls.update();
        update(prev);
      }
    },
    destroy() {
      observer.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      ink.dispose();
      accent.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
    },
  };
}
export type Viewer = ReturnType<typeof create>;
