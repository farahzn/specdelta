// © 2027 Farah Zainab
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { build } from "./models";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { products, vocabulary, type Kind, type Product } from "./domain";
export type View = {
  revision?: number;
  layout?: string;
  amount?: number;
  field?: string;
  highlight?: Kind;
  note?: string;
  mode: string;
  part: string;
  hidden: string[];
  solo: boolean;
  explode: boolean;
};
export async function create(
  host: HTMLElement,
  id: string,
  pick: (name: string) => void,
  dataset?: Product,
) {
  const body =
    id === "taycan"
      ? (
          await new GLTFLoader().loadAsync(
            import.meta.env.BASE_URL + "shell.glb",
          )
        ).scene
      : undefined;
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.22;
  controls.maxZoom = 16;
  const light = new T.DirectionalLight(0xfffaff, 1.24);
  light.position.set(-4, 7, 3);
  const rim = new T.DirectionalLight(0xe4efff, 1.27);
  rim.position.set(4, 3, -6);
  const data = dataset ?? products.find((p) => p.id === id);
  const drawing = data?.rows.some(
    (row) =>
      row.geometry === "Drawing" &&
      row.geometryStatus === "Documented dimension",
  );
  function assembly(i: number) {
    const fromFile = dataset && !dataset.url;
    const index = fromFile && dataset.labels.length === 1 ? 0 : i;
    const dimensions: Record<string, number> = {};
    if (fromFile)
      for (const row of dataset.rows) {
        const f = index === 0 ? row.before : row.after;
        if (f?.geometry === "Drawing" && f.value)
          dimensions[f.parameter === "Overall length" ? "length" : "shaft"] =
            f.value;
      }
    const variant =
      fromFile && id === "pump"
        ? Number(dataset.labels[index] === "F 50/200A")
        : index;
    return build(id, body, variant, dimensions);
  }
  const root = assembly(1);
  const originals = drawing ? [...assembly(0).children] : [];
  if (drawing) {
    for (const g of root.children) g.userData.variant = 1;
    for (const g of originals) {
      g.userData.variant = 0;
      root.add(g);
    }
  }
  const pmrem = new T.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const env = pmrem.fromScene(studio, 0.04, 0.1, 100, { size: 64 });
  scene.environment = env.texture;
  scene.environmentIntensity = 0.49;
  studio.dispose();
  pmrem.dispose();
  scene.add(root, light, rim, new T.HemisphereLight(0xffffff, 0x939eb4, 0.78));
  const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh) meshes.push(o);
  });
  meshes.forEach((m) => {
    m.userData.base = m.material.color.clone();
  });
  const axes = document.createElement("div");
  axes.className = "axes";
  host.append(axes);
  const pin = document.createElement("div");
  pin.className = "pin";
  host.append(pin);
  const depth = data?.rows.find((r) => r.geometry === "Frame depth");
  const frame = depth ? root.getObjectByName(depth.component) : undefined;
  // The authored housing is 25 mm deep. Both transforms use its native scale.
  const thin = depth?.before?.geometry ? (depth.before.value ?? 25) : 25;
  const thick = depth?.after?.geometry ? (depth.after.value ?? 25) : thin;
  const overlay = new T.Group();
  if (drawing) {
    for (const g of originals) {
      for (const m of g.children as T.Mesh[]) {
        const edge = new T.LineSegments(
          new T.EdgesGeometry(m.geometry, 26),
          new T.LineBasicMaterial({
            color: 0xe2621e,
            transparent: true,
            depthTest: false,
          }),
        );
        edge.name = g.name;
        edge.scale.copy(g.scale);
        edge.userData.base = m.position.clone().multiply(g.scale);
        edge.quaternion.copy(m.quaternion);
        edge.renderOrder = 5;
        overlay.add(edge);
      }
    }
    root.add(overlay);
  }
  if (frame) {
    for (const m of frame.children as T.Mesh[]) {
      const edge = new T.LineSegments(
        new T.EdgesGeometry(m.geometry, 23),
        new T.LineBasicMaterial({
          color: 0xe2621e,
          transparent: true,
          depthTest: false,
        }),
      );
      edge.renderOrder = 10;
      overlay.add(edge);
    }
    // Witness lines at the two documented back planes. Front face is the common datum.
    const delta = thick / 30 - thin / 30;
    const path = [
      [-0.78, 0.74, -thin / 30],
      [-0.78, 0.74, -thick / 30],
      [-0.78, 0.74, -thick / 30],
      [-0.78, 0.74 + delta * 0.22, -thick / 30 + delta * 0.19],
      [-0.78, 0.74, -thick / 30],
      [-0.78, 0.74 - delta * 0.22, -thick / 30 + delta * 0.19],
      [-0.78, 0.74, -thin / 30],
      [-0.78, 0.81, -thin / 30 - delta * 0.19],
      [-0.78, 0.74, -thin / 30],
      [-0.78, 0.67, -thin / 30 - delta * 0.19],
    ];
    for (const z of [-thin / 30, -thick / 30])
      path.push([-0.78, -2.16, z], [-0.78, 2.16, z]);
    const guide = new T.LineSegments(
      new T.BufferGeometry().setFromPoints(
        path.map((v) => new T.Vector3(v[0], v[1], v[2] / (thin / 25))),
      ),
      new T.LineBasicMaterial({
        color: 0x1558d9,
        transparent: true,
        depthTest: false,
      }),
    );
    guide.renderOrder = 12;
    overlay.add(guide);
    overlay.scale.z = thin / 25;
    root.add(overlay);
  }
  const shade = new T.Mesh(
    new T.PlaneGeometry(6.6, 3.8),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        "varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 p;void main(){float a=pow(abs(p.x),3.)+pow(abs(p.y),3.);gl_FragColor=vec4(.036,.073,.12,.32*exp(-5.*a));}",
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = id === "taycan" ? -0.712 : -0.27;
  scene.add(shade);
  let state: View = {
    mode: "Solid",
    part: "",
    solo: false,
    hidden: [],
    explode: false,
  };
  const split = () => state.layout === "Side by side";
  const version = (i: number) => {
    if (drawing)
      for (const g of root.children)
        if (g !== overlay)
          g.visible =
            g.userData.variant === (i === 0 ? 0 : 1) &&
            (state.solo
              ? g.name === state.part
              : !state.hidden.includes(g.name));
    if (frame) frame.scale.z = (i === 0 ? thin : thick) / 25;
  };
  const draw = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const reveal = state.layout === "Reveal",
      pair = split() || reveal;
    const width = split() ? w / 2 : w;
    const cut = Math.round(w * (split() ? 0.5 : (state.amount ?? 50) / 100));
    overlay.visible =
      state.layout === "Overlay" && (drawing || !!frame?.visible);
    overlay.position.copy(frame?.position ?? new T.Vector3());
    if (overlay.visible)
      for (const edge of overlay.children as T.LineSegments<
        T.BufferGeometry,
        T.LineBasicMaterial
      >[]) {
        if (drawing) {
          const group = originals.find((g) => g.name === edge.name)!;
          edge.visible =
            (!state.part || edge.name === state.part) &&
            !state.hidden.includes(edge.name);
          edge.position.copy(group.position).add(edge.userData.base);
        }
        edge.material.opacity = (state.amount ?? 50) / 100;
      }
    shade.visible =
      !state.solo &&
      !state.explode &&
      state.mode === "Solid" &&
      !state.part &&
      (id === "taycan" || id === "longi") &&
      !state.highlight;
    renderer.setScissorTest(pair);
    for (const i of pair ? [0, 1] : [state.revision ?? 1]) {
      version(i);
      renderer.setViewport(split() ? i * width : 0, 0, width, h);
      if (pair) renderer.setScissor(i ? cut : 0, 0, i ? w - cut : cut, h);
      renderer.render(scene, camera);
    }
    renderer.setScissorTest(false);
    const target = state.part
      ? root.children.find((g) => g.visible && g.name === state.part)
      : undefined;
    pin.hidden = !state.note || !target?.visible || pair;
    if (!pin.hidden && target) {
      const center = new T.Box3()
        .setFromObject(target)
        .getCenter(new T.Vector3())
        .project(camera);
      pin.textContent = state.note!;
      pin.style.left =
        T.MathUtils.clamp(
          ((center.x + 1) * w) / 2,
          112,
          Math.max(112, w - 114),
        ) + "px";
      pin.style.top =
        T.MathUtils.clamp(((1 - center.y) * h) / 2, 96, h - 10) + "px";
    }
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
  // Coalesce resize, controls and fit events. Only explicit captures require synchronous rendering.
  let pending = 0;
  function invalidate() {
    if (!pending)
      pending = requestAnimationFrame(() => {
        pending = 0;
        draw();
      });
  }
  controls.addEventListener("change", invalidate);
  function update(next: View) {
    const resizeNeeded = split() !== (next.layout === "Side by side");
    state = next;
    for (const g of root.children) {
      if (g === overlay) continue;
      g.visible = next.solo
        ? g.name === next.part
        : !next.hidden.includes(g.name);
      g.position.copy(g.userData.offset).multiplyScalar(next.explode ? 1 : 0);
    }
    for (const m of meshes) {
      const name = m.parent!.name,
        selected =
          name === next.part &&
          !["Side by side", "Reveal", "Overlay"].includes(next.layout ?? ""),
        wire = next.mode === "Wireframe";
      const exterior = [
        "Windings",
        "Feet",
        "Volute",
        "Inlet",
        "Discharge",
        "Bracket",
        "Motor",
        "Cooling fan",
        "Terminal box",
        "Body shell",
        "Doors",
        "Cabin",
        "Chassis",
        "Housing",
        "Interface",
        "Mount",
        "Enclosure",
        "Front glass",
        "Rear layer",
        "Encapsulation",
        "Battery enclosure",
        "Rotor",
        "Cells",
        "Junction box",
      ].includes(name);
      const removed = selected && next.highlight === "Removed";
      const changesOnly = next.layout === "Changes only";
      const accent = next.highlight
        ? vocabulary[next.highlight].color
        : "#215be2";
      const ghost =
        !selected &&
        (((drawing && next.part === "Shaft") ||
          !["Side by side", "Reveal", "Overlay"].includes(next.layout ?? "")) &&
        next.part
          ? true
          : next.mode === "X-ray" && exterior);
      const flat = wire || ghost || removed;
      if (!m.userData.original) {
        m.userData.original = m.material;
        m.userData.flat = new T.MeshBasicMaterial({
          side: T.DoubleSide,
          toneMapped: false,
        });
      }
      m.material = flat ? m.userData.flat : m.userData.original;
      const mat = m.material;
      mat.polygonOffset = wire;
      mat.polygonOffsetFactor = 1;
      mat.polygonOffsetUnits = 2;
      mat.opacity = wire
        ? selected
          ? 1
          : exterior
            ? 0.042
            : next.part
              ? 0.09
              : 1
        : ghost
          ? name === "Cells"
            ? 0.19
            : exterior
              ? 0.073
              : 0.195
          : name === "Front glass" && !selected
            ? 0.125
            : 1;
      if (removed) mat.opacity = 0.085;
      if (mat.transparent !== mat.opacity < 1) mat.needsUpdate = true;
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = mat.opacity === 1;
      mat.color.copy(m.userData.base);
      if (wire || selected) mat.color.set(selected ? accent : 0xffffff);
      else if (changesOnly) mat.color.setHex(0x76879b);
      mat.forceSinglePass = true;
      if (!flat) mat.emissive.set(selected ? accent : 0).multiplyScalar(0.22);
      if ((wire || selected) && !m.children.length) {
        const edge = new T.LineSegments(
          new T.EdgesGeometry(m.geometry, 19),
          new T.LineBasicMaterial({ transparent: true, depthWrite: false }),
        );
        edge.renderOrder = 3;
        m.add(edge);
      }
      if (m.children.length) {
        const edge = m.children[0] as T.LineSegments<
          T.BufferGeometry,
          T.LineBasicMaterial
        >;
        edge.visible = wire || selected;
        edge.material.color.set(
          selected ? accent : exterior ? 0x51637a : 0x12283f,
        );
        edge.material.opacity = selected
          ? 0.95
          : next.part
            ? 0.18
            : exterior
              ? 0.6
              : 0.69;
      }
    }
    if (resizeNeeded) resize();
    else invalidate();
  }
  function fit() {
    version(state.revision ?? 1);
    const bounds = new T.Box3();
    root.updateMatrixWorld(true);
    for (const g of root.children)
      if (g.visible && g !== overlay) bounds.expandByObject(g);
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
    camera.zoom =
      (split() ? 0.76 : 0.82) *
      Math.min((2 * camera.right) / size.x, 6 / size.y);
    camera.updateProjectionMatrix();
    invalidate();
  }
  function orient(label: string) {
    const front = id === "taycan" ? [-1, 0, 0] : [0, 0, 1];
    const dir =
      label === "Depth"
        ? drawing
          ? [1, 0.38, 0.53]
          : [1, 0.16, 0.265]
        : label === "Front"
          ? front
          : label === "Side"
            ? id === "taycan"
              ? [0, 0, 1]
              : [1, 0, 0]
            : label === "Top"
              ? [0, 1, 0.0001]
              : drawing
                ? [1.32, 0.62, 1]
                : id === "noctua"
                  ? [0.86, 0.42, 1]
                  : id === "charx"
                    ? [0.57, 0.42, 1]
                    : id === "longi"
                      ? [-0.52, 1.12, 1]
                      : [-0.885, 0.35, 1];
    camera.position.set(dir[0], dir[1], dir[2]);
    controls.target.set(0, 0, 0);
    controls.update();
    fit();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h)
      renderer.setSize(w, h);
    camera.right = (3 * w) / h / (split() ? 2 : 1);
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    fit();
  }
  update(state);
  orient("Isometric");
  resize();
  draw();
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
        (((e.offsetX / canvas.clientWidth) * (split() ? 2 : 1)) % 1) * 2 - 1,
        1 - (e.offsetY / canvas.clientHeight) * 2,
      ),
      camera,
    );
    if (split() || state.layout === "Reveal")
      version(
        e.offsetX / canvas.clientWidth <
          (split() ? 0.5 : (state.amount ?? 50) / 100)
          ? 0
          : 1,
      );
    root.updateMatrixWorld(true);
    const hits = ray.intersectObjects(
      meshes.filter((m) => m.parent!.visible),
      false,
    );
    const hit =
      hits.find(
        (h) => ((h.object as T.Mesh).material as T.Material).opacity >= 0.4,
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
    activeField: () => state.field,
    capture: (mode: string, all = false) => {
      const prev = state;
      const position = camera.position.clone(),
        target = controls.target.clone(),
        zoom = camera.zoom;

      update({
        ...prev,
        mode:
          mode === "Geometry" ? "Solid" : mode === "Current" ? prev.mode : mode,
        layout:
          mode === "Geometry"
            ? "Side by side"
            : mode === "Current"
              ? prev.layout
              : "",
        highlight: all ? undefined : prev.highlight,
        ...(mode === "Geometry"
          ? { hidden: [], solo: false, part: "", explode: false }
          : all
            ? { hidden: [], solo: false, part: "" }
            : mode === "Solid" && prev.part
              ? { hidden: [], solo: true, explode: false }
              : {}),
      });
      if (mode === "Geometry") orient("Depth");
      else if (mode !== "Current" || all) fit();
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
        update(prev);
        camera.position.copy(position);
        controls.target.copy(target);
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        controls.update();
        invalidate();
      }
    },
    destroy() {
      cancelAnimationFrame(pending);
      observer.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.material.dispose();
          o.userData.flat?.dispose();
          o.userData.original?.dispose();
        }
      });
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      axes.remove();
      pin.remove();
    },
  };
}
export type Viewer = Awaited<ReturnType<typeof create>>;
