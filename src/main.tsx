// © 2027 Farah Zainab
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  Box,
  Boxes,
  ChevronDown,
  CircleHelp,
  Download,
  Eye,
  EyeOff,
  FileText,
  Focus,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  PanelLeft,
  PanelRight,
  Plus,
  RotateCcw,
  Scan,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  products,
  format,
  restore,
  storageKey,
  type Product,
  type Project,
} from "./domain";
import { read, report, type DocumentResult } from "./documents";
import type { Viewer } from "./viewer";
const path = import.meta.env.BASE_URL;
const initial = (p: Product): Project => ({
  id: p.id,
  part: "",
  mode: "Solid",
  revision: 2,
});
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function App() {
  const [project, set] = useState<Project>();
  const [error, warn] = useState("");
  const [saved, save] = useState<Project[]>(() => {
    try {
      return restore(localStorage);
    } catch {
      return [];
    }
  });
  const [help, about] = useState(false),
    [exporting, configure] = useState(false);
  const [files, list] = useState<DocumentResult[]>([]),
    [doc, source] = useState<DocumentResult>();
  const [drag, over] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    viewer = useRef<Viewer | null>(null);
  function store(next: Project[]) {
    save(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      warn("Local storage unavailable. Changes last only this session.");
    }
  }
  useEffect(() => {
    if (project) store([project, ...saved.filter((s) => s.id !== project.id)]);
  }, [project]);
  function add(items: FileList | null) {
    for (const f of Array.from(items ?? [])) {
      const key = crypto.randomUUID();
      list((old) => [
        ...old,
        { key, name: f.name, size: f.size, message: "Opening file…" },
      ]);
      read(f, (change) =>
        list((old) =>
          old.map((r) => (r.key === key ? { ...r, ...change } : r)),
        ),
      );
    }
  }
  function open(v?: Project, d?: DocumentResult) {
    source(d);
    list([]);
    set(v);
    window.scrollTo(0, 0);
  }
  const p = products.find((x) => x.id === project?.id);
  const context = doc
    ? "Upload · " + doc.name + " · revision unknown"
    : "Example · " + p?.relationship;
  return (
    <>
      <header>
        <button className="brand" onClick={() => open()}>
          <img src={path + "delta.svg"} />
          specdelta<span>.</span>
        </button>
        {p && (
          <>
            <b className="project">{p.name}</b>
            <small className="context">{context}</small>
          </>
        )}
        <div className="grow" />
        {p ? (
          <>
            <button aria-label="New project" onClick={() => open()}>
              <Plus />
              <span>New project</span>
            </button>
            <button
              className="primary"
              aria-label="Export report"
              onClick={() => configure(true)}
            >
              <Download />
              <span>Export report</span>
            </button>
          </>
        ) : (
          <small className="privacy">
            <ShieldCheck />
            Local processing
          </small>
        )}
        <button aria-label="About" onClick={() => about(true)}>
          <CircleHelp />
          {!p && "About"}
        </button>
      </header>
      {error && <div role="alert">{error}</div>}
      {project && p ? (
        <Workspace {...{ project, p, set, viewer, doc }} />
      ) : (
        <main>
          <h1>
            See what changed<span>.</span>
          </h1>
          <p>Upload a technical specification or explore an example in 3D.</p>
          <section
            className={"drop " + (drag ? "drag" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              over(true);
            }}
            onDragLeave={() => over(false)}
            onDrop={(e) => {
              e.preventDefault();
              over(false);
              add(e.dataTransfer.files);
            }}
          >
            <Upload />
            <strong>Drop specification PDFs here</strong>
            <small>One or more files · Processed on this device</small>
            <input
              hidden
              ref={input}
              type="file"
              accept=".pdf"
              multiple
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
            <button className="primary" onClick={() => input.current?.click()}>
              Browse files
            </button>
          </section>
          <div aria-live="polite">
            {files.map((f) => (
              <article key={f.key}>
                <button
                  className="close"
                  aria-label="Remove file"
                  onClick={() => list(files.filter((v) => v !== f))}
                >
                  <X />
                </button>
                <b>
                  <FileText /> {f.name} · {f.size.toLocaleString()} bytes
                </b>
                <p>{f.message}</p>
                {f.result?.proof && (
                  <small>
                    Extracted text · {f.result.proof} · Revision unknown
                  </small>
                )}
                {f.result?.matches.map((m) => (
                  <button key={m.id} onClick={() => open(initial(m), f)}>
                    Confirm {m.name} reference <ArrowUpRight />
                  </button>
                ))}
              </article>
            ))}
          </div>
          <h2>Example projects</h2>
          <div className="examples">
            {products.slice(0, 3).map((m) => (
              <button key={m.id} onClick={() => open(initial(m))}>
                <div className="thumb">
                  <label>{m.category}</label>
                  <img alt="" src={path + m.id + ".webp"} />
                </div>
                <div className="caption">
                  <ArrowUpRight />
                  <strong>{m.name}</strong>
                  <small>{m.subtitle}</small>
                </div>
              </button>
            ))}
          </div>
          {saved.length > 0 && (
            <>
              <h2>Recent projects</h2>
              <small>
                Only display settings are saved on this device. PDFs and
                extracted text are discarded when you leave a project.
              </small>
              {saved.map((v) => (
                <div className="recent" key={v.id}>
                  <button onClick={() => open(v)}>
                    {products.find((m) => m.id === v.id)?.name} ·{" "}
                    {v.part || v.mode}
                  </button>
                  <button
                    aria-label="Delete project"
                    onClick={() => store(saved.filter((s) => s.id !== v.id))}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </>
          )}
        </main>
      )}
      {help && (
        <Modal close={() => about(false)}>
          <h2>specdelta. / 0.2.0-alpha</h2>
          <p>
            Explore technical changes visually. Drag to orbit, right-drag to pan
            and scroll to zoom. Select a part in the model or structure.
          </p>
          <p>
            PDF text matching runs locally. No OCR. Each file opens separately.
            Check the evidence on each field. Model dimensions are indicative
            and geometry is illustrative. Independently verify all engineering
            decisions.
          </p>
          <p>
            One display preset per product is saved locally. Delete it under
            Recent projects. Documents are never saved by this app.
          </p>
          © 2027 Farah Zainab ·{" "}
          <a href="https://github.com/farahzn/specdelta/blob/main/LICENSE">
            Source-Available License
          </a>
        </Modal>
      )}
      {exporting && p && project && (
        <Modal close={() => configure(false)}>
          <h2>Export report</h2>
          <p>
            {p.name} · {project.part || "Overview"}
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                views = data.getAll("views").map(String),
                part = data.has("part") ? project.part : "";
              try {
                if (!viewer.current) throw Error();
                await report(
                  p,
                  part,
                  context,
                  (views.length ? views : ["Current"]).map((mode) => ({
                    mode,
                    image: viewer.current!.capture(mode, !part),
                  })),
                  data.has("compare"),
                  data.has("sources"),
                );
                configure(false);
              } catch {
                alert("Capture unavailable. Check WebGL and retry.");
              }
            }}
          >
            {project.part && (
              <label>
                <input name="part" type="checkbox" defaultChecked /> Limit data
                to {project.part}
              </label>
            )}
            {["Solid", "Wireframe", "X-ray", "Current"].map((mode) => (
              <label key={mode}>
                <input
                  name="views"
                  type="checkbox"
                  value={mode}
                  defaultChecked={mode !== "Current"}
                />{" "}
                {mode === "Current" ? "Current layout and mode" : mode}
              </label>
            ))}
            <label>
              <input name="compare" type="checkbox" defaultChecked /> Include
              comparison (otherwise second dataset)
            </label>
            <label>
              <input name="sources" type="checkbox" defaultChecked /> Include
              evidence register
            </label>
            <button className="primary">Download PDF</button>
          </form>
        </Modal>
      )}
    </>
  );
}
function Workspace({
  project,
  p,
  set,
  viewer,
  doc,
}: {
  project: Project;
  p: Product;
  set: (v: Project) => void;
  viewer: { current: Viewer | null };
  doc?: DocumentResult;
}) {
  const { mode, revision, part } = project;
  const [hidden, hide] = useState<string[]>([]),
    [solo, isolate] = useState(false),
    [explode, spread] = useState(false);
  const [left, L] = useState(innerWidth > 1000),
    [right, R] = useState(innerWidth > 760),
    [full, F] = useState(false),
    [failed, fail] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const choose = (name: string) => {
    if (innerWidth <= 1000) R(true);
    set({ ...project, part: name });
    hide(hidden.filter((x) => x !== name));
    isolate(false);
    if (innerWidth <= 1000) L(false);
  };
  const pick = useRef(choose);
  pick.current = choose;
  const [comparison, layoutTo] = useState("Model"),
    [amount, slide] = useState(50);
  const [ready, loaded] = useState(false),
    [selectedField, selectField] = useState("");
  const layout = revision === 2 ? comparison : "Model";
  const changes = p.rows.filter((r) => r.change.startsWith("Changed"));
  const targets = Array.from(new Set(changes.map((r) => r.component)));
  const metric =
    changes.find(
      (r) => r.id === selectedField && (!part || r.component === part),
    ) ??
    changes.find((r) => r.component === part) ??
    (!part ? changes[0] : undefined);
  const pair = layout === "Side by side" || layout === "Reveal";
  const note =
    metric && revision === 2 && part
      ? metric.component +
        " · " +
        metric.parameter +
        "\n" +
        format(metric.before) +
        " → " +
        format(metric.after) +
        "\n" +
        metric.change.replace("Changed · ", "") +
        " · " +
        (metric.source?.title.split(" · ")[0] ?? "")
      : "";
  const view = {
    mode,
    part,
    hidden,
    solo,
    explode,
    revision,
    layout,
    amount,
    note,
    changed: layout === "Changes only" ? targets : [],
  };
  const current = useRef(view);
  current.current = view;
  useEffect(() => {
    let active = true;
    import("./viewer")
      .then(async ({ create }) => {
        if (!active) return;
        const v = await create(host.current!, p.id, (n) => pick.current(n));
        if (!active) {
          v.destroy();
          return;
        }
        viewer.current = v;
        v.update(current.current);
        loaded(true);
      })
      .catch(() => fail(true));
    return () => {
      active = false;
      viewer.current?.destroy();
      viewer.current = null;
    };
  }, [p]);
  useEffect(() => {
    viewer.current?.update(current.current);
  }, [mode, part, hidden, solo, explode, revision, layout, amount, note]);
  useEffect(() => {
    viewer.current?.fit();
  }, [explode, solo]);
  const tool = (
    title: string,
    icon: ReactNode,
    action: () => void,
    on = false,
  ) => (
    <button
      key={title}
      aria-label={title}
      title={title}
      className={on ? "active" : ""}
      onClick={action}
    >
      {icon}
    </button>
  );
  const rows = p.rows.filter((r) => !part || r.component === part);
  return (
    <div className="workspace">
      {left && !full && (
        <aside>
          <h3>Product structure</h3>
          <button className={!part ? "active" : ""} onClick={() => choose("")}>
            <Boxes />
            Overview
          </button>
          {Array.from(new Set(Object.values(p.parts).map((c) => c.parent))).map(
            (parent) => (
              <details open key={parent}>
                <summary>{parent}</summary>
                {Object.keys(p.parts)
                  .filter((k) => p.parts[k].parent === parent)
                  .map((k) => (
                    <div
                      key={k}
                      className={"node " + (part === k ? "active" : "")}
                    >
                      <button onClick={() => choose(k)}>
                        {k}
                        {p.rows.some(
                          (r) =>
                            r.component === k && r.change.startsWith("Changed"),
                        ) && <span title="Provisional difference">Δ</span>}
                      </button>
                      {tool(
                        "Toggle " + k,
                        hidden.includes(k) || (solo && part !== k) ? (
                          <EyeOff />
                        ) : (
                          <Eye />
                        ),
                        () => {
                          isolate(false);
                          hide(
                            hidden.includes(k)
                              ? hidden.filter((x) => x !== k)
                              : [...hidden, k],
                          );
                        },
                      )}
                    </div>
                  ))}
              </details>
            ),
          )}
          <button
            onClick={() => {
              hide([]);
              isolate(false);
              spread(false);
              set({ ...project, part: "" });
              viewer.current?.orient("Isometric");
            }}
          >
            <RotateCcw />
            Restore assembly
          </button>
        </aside>
      )}
      <section className="stage">
        <div className="bar">
          {!full &&
            tool(
              "Product structure",
              <PanelLeft />,
              () => {
                L(!left);
                if (innerWidth <= 1000) R(false);
              },
              left,
            )}
          <div className="segment">
            {["Wireframe", "Solid", "X-ray"].map((m) => (
              <button
                key={m}
                className={mode === m ? "active" : ""}
                onClick={() => set({ ...project, mode: m })}
              >
                {m}
              </button>
            ))}
          </div>
          {!full &&
            tool(
              "Inspector",
              <PanelRight />,
              () => {
                R(!right);
                if (innerWidth <= 1000) L(false);
              },
              right,
            )}
        </div>
        <div className="scene" ref={host} />
        {!ready && !failed && (
          <div className="waiting" role="status">
            Preparing {p.name}…
          </div>
        )}
        {pair && (
          <div className="halves">
            {p.labels.map((label, i) => (
              <div key={label}>
                {label}
                <b>
                  {metric?.parameter}{" "}
                  {metric && format(i ? metric.after : metric.before)}
                </b>
              </div>
            ))}
          </div>
        )}
        {pair && (
          <div
            className="rule"
            style={{ left: (layout === "Reveal" ? amount : 50) + "%" }}
          />
        )}
        {layout === "Reveal" && (
          <input
            className="reveal"
            type="range"
            min="0"
            max="100"
            aria-label="Reveal divider"
            value={amount}
            onChange={(e) => slide(+e.target.value)}
          />
        )}
        {layout === "Overlay" && (
          <label className="opacity">
            15 → 25 mm · +10 mm{" "}
            <input
              type="range"
              aria-label="Overlay opacity"
              value={amount}
              onChange={(e) => slide(+e.target.value)}
            />
          </label>
        )}
        {failed && (
          <p role="alert">
            WebGL unavailable. Enable hardware acceleration or use the structure
            to inspect data.
          </p>
        )}
        <div className="tools">
          {tool("Reset view", <RotateCcw />, () =>
            viewer.current?.orient("Isometric"),
          )}
          {tool("Fit", <Scan />, () => viewer.current?.fit())}
          {tool("Zoom in", <Plus />, () => viewer.current?.zoom(1.25))}
          {tool("Zoom out", <Minus />, () => viewer.current?.zoom(0.8))}
          {tool("Exploded view", <Layers />, () => spread(!explode), explode)}
          {part && tool("Isolate", <Focus />, () => isolate(!solo), solo)}
          {tool("Expand", full ? <Minimize2 /> : <Maximize2 />, () => F(!full))}
        </div>
        <div className="lower">
          <b>{part || p.name}</b>
          <small>Illustrative geometry</small>
          <label>
            <Box /> View <ChevronDown />
            <select
              aria-label="Camera"
              value=""
              onChange={(e) => viewer.current?.orient(e.target.value)}
            >
              <option disabled value="">
                View
              </option>
              {["Front", "Side", "Top", "Isometric"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <footer>
          {revision === 2 ? (
            <div className="segment layouts">
              {[
                "Model",
                "Side by side",
                "Overlay",
                "Reveal",
                "Changes only",
              ].map((name) => (
                <button
                  key={name}
                  disabled={name === "Overlay" && p.id !== "noctua"}
                  title={
                    name === "Overlay" && p.id !== "noctua"
                      ? "No verified geometry change"
                      : name
                  }
                  className={comparison === name ? "active" : ""}
                  onClick={() => {
                    layoutTo(name);
                    slide(50);
                    if (name === "Changes only" || name === "Overlay") {
                      choose("");
                      hide([]);
                      spread(false);
                    }
                    if (name === "Overlay") viewer.current?.orient("Side");
                    else if (layout === "Overlay")
                      viewer.current?.orient("Isometric");
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <small>{p.relationship}</small>
          )}
          <div className="segment">
            {[...p.labels, "Compare"].map((m, i) => (
              <button
                key={m}
                className={revision === i ? "active" : ""}
                onClick={() => {
                  set({ ...project, revision: i });
                  if (i !== 2) layoutTo("Model");
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </footer>
      </section>
      {right && !full && (
        <aside className="inspector">
          <h3>Inspector</h3>
          <h2>{part || p.name}</h2>
          <p>{part ? p.parts[part].purpose : p.subtitle}</p>
          {part && (
            <button className="outline" onClick={() => isolate(!solo)}>
              <Focus />
              {solo ? "Show assembly" : "Isolate component"}
            </button>
          )}
          {doc && (
            <details open>
              <summary>Uploaded document</summary>
              {doc.name}
              <p>{doc.result?.proof} · Revision unknown</p>
              <small>Extracted snippets · unvalidated</small>
              {doc.snippets?.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </details>
          )}
          {revision === 2 && (
            <>
              <h3>
                {changes.length} differences · {targets.length} assemblies
              </h3>
              <div className="jump">
                {targets.map((k) => (
                  <button
                    key={k}
                    className={part === k ? "active" : ""}
                    onClick={() => {
                      selectField("");
                      choose(k);
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <small>
                {p.id === "noctua"
                  ? "Frame depth is scaled. Motor and rotor differences are ratings only."
                  : p.id === "charx"
                    ? "Legacy reference · depth unverified"
                    : "Specification changes only. Shared geometry, overlay unavailable."}
              </small>
            </>
          )}
          <h3>Specifications</h3>
          {rows.map((r) => (
            <button
              className="spec"
              key={r.id}
              onClick={() => {
                selectField(r.id);
                choose(r.component);
              }}
            >
              <b>{r.parameter}</b>
              <small>
                {r.component} · {r.conditions}
              </small>
              <div>
                {[r.before, r.after].map((f, i) =>
                  revision === 2 || revision === i ? (
                    <div key={i}>
                      <small>{p.labels[i]}</small>
                      <code>{format(f)}</code>
                      {f && (
                        <small>
                          {f.status === "Verified reference"
                            ? "Verified"
                            : f.status}
                        </small>
                      )}
                    </div>
                  ) : null,
                )}
              </div>
              {revision === 2 && (
                <small
                  className={r.change.startsWith("Changed") ? "delta" : ""}
                >
                  {r.change}
                </small>
              )}
            </button>
          ))}
          {!rows.length && <p>No reference values available.</p>}
          <h3>Evidence</h3>
          <p>{p.conditions}</p>
          <small>
            Reference data · Geometry illustrative. A match does not establish a
            document revision.
          </small>
          {p.references.map((ref) => (
            <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer">
              {ref.title}
              <ArrowUpRight />
            </a>
          ))}
          <a href={p.url} target="_blank" rel="noreferrer">
            Research register <ArrowUpRight />
          </a>
        </aside>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
