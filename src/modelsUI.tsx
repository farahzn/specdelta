// © 2027 Farah Zainab
import { lazy, Suspense, useRef, useState } from "react";
import { extent, units, differences, lengthText, type Unit } from "./imports";
import type { CameraLink } from "./Geometry";
import { format } from "./domain";
import type { RecordSet } from "./intelligence";
import type { Save } from "./Drawing";
const Geometry = lazy(() => import("./Geometry"));
const empty = () => ({ selected: -1, solo: false, hidden: [] as number[] });
export function useModels(doc: RecordSet[], capture: { current: Save[] }) {
  const [references, associate] = useState<Record<string, string>>({});
  const [chosen, select] = useState([0, 0]),
    [unit, setUnit] = useState<Record<string, Unit>>({}),
    [mode, setMode] = useState("Solid"),
    [config, setConfig] = useState([empty(), empty()]),
    [sync, link] = useState(false),
    [guide, show] = useState(true);
  const links = useRef<CameraLink[]>([{}, {}]),
    synced = useRef(false);
  const assets = doc.map((r, i) => r.bundle?.models[chosen[i]]);
  const count = assets.filter(Boolean).length;
  const [visible, toggle] = useState(!!count);
  const sizes = assets.map(
    (a) => a && extent(a, a.model.format === "GLB" ? "m" : unit[a.url]),
  );
  const delta = differences(sizes[0], sizes[1]);
  function change(i: number, patch: Partial<ReturnType<typeof empty>>) {
    setConfig((old) => old.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  }
  function status(i: number) {
    const a = assets[i]!,
      size = sizes[i];
    return [
      (a.model.format === "GLB"
        ? "GLB metres"
        : size
          ? "User-confirmed " + unit[a.url]
          : "Unknown physical scale") +
        " · " +
        a.model.triangles.toLocaleString() +
        " triangles",
      "XYZ bounds / " +
        (size ?? a.model.size).map(lengthText).join(" × ") +
        (size ? " mm" : " raw units"),
    ];
  }
  const warnings = assets.map((a, i) => {
    const size = sizes[i];
    if (!size || !a) return [];
    return doc[i].fields
      .filter(
        (f) =>
          !f.conflict &&
          f.source?.method !== "Local OCR" &&
          f.kind === "Geometric" &&
          /^(overall )?(width|height|depth|length)$/i.test(f.parameter) &&
          f.unit === "mm" &&
          f.value != null &&
          size.every(
            (v) => Math.abs(v - f.value!) > Math.max(0.1, f.value! * 0.001),
          ),
      )
      .map(
        (f) =>
          f.parameter +
          " " +
          f.value +
          " mm differs from all box axes. Check orientation and scope.",
      );
  });
  const tree = assets.map((a, i) => {
    if (!a) return null;
    const { selected, hidden, solo } = config[i];
    return (
      <section key={i} className="meshTree">
        <h3>
          {doc[i].model} · {a.model.parts.length} meshes
        </h3>
        {doc[i].bundle!.models.length > 1 && (
          <select
            aria-label="Active model"
            value={chosen[i]}
            onChange={(e) => {
              select(chosen.map((v, j) => (i === j ? +e.target.value : v)));
              change(i, empty());
            }}
          >
            {doc[i].bundle!.models.map((m, k) => (
              <option key={k} value={k}>
                {m.file}
              </option>
            ))}
          </select>
        )}
        {a.model.parts.length > 1 && (
          <div className="paperTools">
            <button
              disabled={selected < 0}
              aria-pressed={solo}
              onClick={() => change(i, { solo: !solo })}
            >
              {solo ? "Exit isolation" : "Isolate"}
            </button>
            <button onClick={() => change(i, empty())}>Show all</button>
          </div>
        )}
        <div className="parts">
          {a.model.parts.map((part, k) => (
            <div key={k}>
              {a.model.parts.length > 1 && (
                <input
                  type="checkbox"
                  aria-label={"Show mesh " + (k + 1)}
                  checked={solo ? selected === k : !hidden.includes(k)}
                  onChange={() =>
                    change(i, {
                      solo: false,
                      hidden: hidden.includes(k)
                        ? hidden.filter((x) => x !== k)
                        : [...hidden, k],
                    })
                  }
                />
              )}
              <button
                className={selected === k ? "active" : ""}
                onClick={() => change(i, { selected: k })}
              >
                {k + 1} · {part.name}
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  });
  const inspector = (
    <>
      {assets.map(
        (a, i) =>
          a && (
            <section className="bounds" key={i}>
              <h3>{doc[i].model} · Imported geometry</h3>
              <b>{a.file}</b>
              {a.model.format !== "GLB" && (
                <label>
                  Units{" "}
                  <select
                    aria-label={"Units " + a.file}
                    value={unit[a.url] || ""}
                    onChange={(e) =>
                      setUnit({ ...unit, [a.url]: e.target.value as Unit })
                    }
                  >
                    <option value="">Unconfirmed</option>
                    {Object.keys(units).map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
              )}
              {status(i).map((s) => (
                <small key={s}>{s}</small>
              ))}
              {config[i].selected >= 0 && (
                <p>
                  Selected · {a.model.parts[config[i].selected].name} ·{" "}
                  {a.model.parts[config[i].selected].points.length / 9}{" "}
                  triangles
                </p>
              )}
              {config[i].selected >= 0 && doc[i].fields.length > 0 && (
                <label>
                  User link
                  <select
                    aria-label={"User link " + a.file}
                    value={references[a.url + "#" + config[i].selected] ?? ""}
                    onChange={(e) =>
                      associate({
                        ...references,
                        [a.url + "#" + config[i].selected]: e.target.value,
                      })
                    }
                  >
                    <option value="">No linked reading</option>
                    {doc[i].fields
                      .filter(
                        (f) => !f.conflict && f.source?.method !== "Local OCR",
                      )
                      .map((f) => (
                        <option key={f.id}>
                          {f.parameter} · {format(f)} · {f.conditions} ·{" "}
                          {f.source?.page}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {warnings[i].map((w) => (
                <p key={w} className="review">
                  {w}
                </p>
              ))}
            </section>
          ),
      )}
      {count === 2 && (
        <>
          <h3>Model bounds · B minus A</h3>
          {delta.length ? (
            delta.map((s) => <p key={s}>{s}</p>)
          ) : (
            <small>Confirm both units to compare sizes.</small>
          )}
        </>
      )}
    </>
  );
  const canvas = (
    <>
      <div className="paperTools">
        {["Solid", "Wireframe", "X-ray"].map((m) => (
          <button
            key={m}
            className={mode === m ? "active" : ""}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
        {count === 2 && (
          <label>
            <input
              type="checkbox"
              checked={sync}
              onChange={(e) => {
                synced.current = e.target.checked;
                link(e.target.checked);
              }}
            />{" "}
            Sync orientation
          </label>
        )}
      </div>
      <div className="papers">
        <Suspense fallback={<p>Preparing geometry…</p>}>
          {assets.map(
            (a, i) =>
              a && (
                <Geometry
                  key={a.url}
                  asset={a}
                  label={doc[i].model}
                  config={{ ...config[i], mode }}
                  link={links.current[i]}
                  emit={(pose) => {
                    if (synced.current) links.current[1 - i].receive?.(pose);
                  }}
                  pick={(selected) => change(i, { selected })}
                  save={(fn) => (capture.current[i] = fn)}
                  extent={sizes[i]}
                  legend={[
                    ...status(i),
                    ...warnings[i],
                    ...a.model.parts.flatMap((part, k) => {
                      const ref = references[a.url + "#" + k];
                      return ref
                        ? [
                            "User link / " +
                              (k + 1) +
                              " " +
                              part.name +
                              " / " +
                              ref,
                          ]
                        : [];
                    }),
                    ...(config[i].solo || config[i].hidden.length
                      ? ["Partial view / bounds include hidden meshes"]
                      : []),
                  ]}
                />
              ),
          )}
        </Suspense>
      </div>
      <small>
        Drag to orbit · Right-drag to pan · Wheel to zoom · Full-model bounds in
        file axes. Display colors only.{" "}
        {count === 2 &&
          "Independent fit. Orientation sync does not establish alignment or equal scale."}
      </small>
      {guide && (
        <small>
          {!doc.some((r) => r.fields.length)
            ? "Add a specification to inspect ratings."
            : count === 1
              ? "Add another configuration to compare bounds."
              : "Verify orientation before comparing axes."}
          <button aria-label="Dismiss tip" onClick={() => show(false)}>
            ×
          </button>
        </small>
      )}
    </>
  );
  return { tree, canvas, inspector, count, visible, toggle };
}
