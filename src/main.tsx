// © 2027 Farah Zainab
import { SheetView, type Save } from "./Drawing";
import { home, type Book } from "./visual";
import type { Field } from "./domain";
import { consolidate } from "./open";
import { Trace } from "./pdf";
import { renderSheet } from "./pages";
import { useMemo, useEffect, useRef, useState, type ReactNode } from "react";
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
  PanelLeft,
  PanelRight,
  Minus,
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
  vocabulary,
  format,
  restore,
  storageKey,
  type Product,
  type Project,
} from "./domain";
import { read, report, type DocumentResult } from "./documents";
import { compatible, uploaded, type RecordSet } from "./intelligence";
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
    [selection, select] = useState<{
      records: RecordSet[];
      product: Product;
    }>();
  const records = useMemo(
    () => consolidate(files.flatMap((f) => f.records ?? [])),
    [files],
  );
  const book = useRef<Book>(new Map());
  const capture = useRef<Save[]>([]);
  const [native, toggleNative] = useState(false);
  const [adding, extend] = useState(false);

  const doc = selection?.records;
  function analyzeSelection(a: RecordSet, b?: RecordSet) {
    capture.current = [];
    toggleNative(false);
    let product;
    try {
      product = uploaded(a, b);
    } catch (e) {
      const trace = new Trace();
      trace.stage = "workspace";
      trace.opened = true;
      warn(trace.issue(e));
      return;
    }
    select({ records: b ? [a, b] : [a], product });
    set({ ...initial(product), revision: b ? 2 : 0 });
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!adding || files.some((f) => !f.done) || !doc) return;
    extend(false);
    const current = records.find(
      (r) =>
        r.url === doc[0].url &&
        r.model === doc[0].model &&
        r.phase === doc[0].phase,
    );
    if (current)
      analyzeSelection(
        current,
        records.find(
          (b) =>
            b.url === doc[1]?.url &&
            b.model === doc[1]?.model &&
            compatible(current, b),
        ) ?? records.find((b) => compatible(current, b)),
      );
    warn(
      files
        .filter((f) => !f.records?.length)
        .map((f) => f.name + " · " + f.message)
        .join(" / "),
    );
  }, [files]);
  useEffect(() => {
    if (
      project ||
      !files.length ||
      files.some((f) => !f.done || !f.records?.length)
    )
      return;
    const a = records.find((r) => r.model === "LR7-72HYD-635M") ?? records[0];
    const b =
      records.find((r) => r.model === "LR7-72HYD-660M" && compatible(a, r)) ??
      records.find((r) => compatible(a, r));
    if (
      records.length === 1 ||
      (b && records.every((r) => r === a || compatible(a, r)))
    )
      analyzeSelection(a, b);
  }, [files]);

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
    if (project && !selection)
      store([project, ...saved.filter((s) => s.id !== project.id)]);
  }, [project]);
  function add(items: FileList | File[] | null) {
    for (const f of Array.from(items ?? [])) {
      const key = crypto.randomUUID();
      const controller = new AbortController();
      const url = URL.createObjectURL(f.slice(0, f.size, "application/pdf"));
      list((old) => [
        ...old,
        {
          key,
          controller,
          file: f,
          url,
          name: f.name,
          size: f.size,
          message: "Opening file…",
        },
      ]);
      const update = (patch: Partial<DocumentResult>) =>
        list((old) => old.map((r) => (r.key === key ? { ...r, ...patch } : r)));
      read(f, url, update, controller.signal).finally(() =>
        update({ done: true }),
      );
    }
  }
  function open(v?: Project) {
    book.current.clear();
    for (const f of files) {
      f.controller.abort();
      URL.revokeObjectURL(f.url);
    }
    select(undefined);
    extend(false);
    warn("");
    toggleNative(false);
    capture.current = [];
    list([]);
    set(v);
    window.scrollTo(0, 0);
  }
  const p = selection?.product ?? products.find((x) => x.id === project?.id);
  const context = doc
    ? "Upload · " +
      doc
        .map((r) => r.file)
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(" / ")
    : "Example · " + p?.relationship;
  const picker = doc && records.length > 1 && (
    <div className="picker">
      <select
        aria-label="Source model"
        value={records.indexOf(doc[0])}
        onChange={(e) => {
          const a = records[+e.target.value];
          analyzeSelection(
            a,
            records.find((b) => compatible(a, b) && b === doc[1]),
          );
        }}
      >
        {records.map((r, i) => (
          <option key={i} value={i}>
            {r.phase || r.model} · {r.file}
          </option>
        ))}
      </select>
      <select
        aria-label="Compare with"
        value={doc[1] ? records.indexOf(doc[1]) : -1}
        onChange={(e) => analyzeSelection(doc[0], records[+e.target.value])}
      >
        <option value={-1}>Single document</option>
        {records.map(
          (r, i) =>
            compatible(doc[0], r) && (
              <option key={i} value={i}>
                {r.phase || r.model} · {r.file}
              </option>
            ),
        )}
      </select>
    </div>
  );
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
            {picker || <small className="context">{context}</small>}
          </>
        )}
        <div className="grow" />
        {p ? (
          <>
            {doc && (
              <>
                <input
                  ref={input}
                  hidden
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      extend(true);
                      add(e.target.files);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  aria-label="Add documents"
                  disabled={adding}
                  onClick={() => input.current?.click()}
                >
                  <Upload />
                  <span>{adding ? "Reading…" : "Add PDFs"}</span>
                </button>
                {p.id !== "document" && (
                  <button
                    aria-label="Switch representation"
                    onClick={() => {
                      capture.current = [];
                      toggleNative(!native);
                    }}
                  >
                    {native ? "3D" : "Pages"}
                  </button>
                )}
              </>
            )}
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
        p.id === "document" || native ? (
          <Native
            key={doc!.map((r) => r.url + r.model).join("-")}
            p={p}
            doc={doc!}
            book={book.current}
            capture={capture}
          />
        ) : (
          <Workspace
            key={doc?.map((r) => records.indexOf(r)).join("-") ?? p.id}
            {...{ project, p, set, viewer, doc }}
          />
        )
      ) : (
        <main>
          <h1>
            See what changed<span>.</span>
          </h1>
          <p>
            Upload a specification. Understand the product. See what changed.
          </p>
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
            <strong>Drop product specification documents.</strong>
            <small>One or more PDFs · Processed on this device</small>
            <small className="richer">
              For richer visual analysis, include dimensioned drawings, product
              images, assembly diagrams and detailed technical specifications.
            </small>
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
                  onClick={() => {
                    f.controller.abort();
                    URL.revokeObjectURL(f.url);
                    list((old) => old.filter((v) => v.key !== f.key));
                  }}
                >
                  <X />
                </button>
                <b>
                  <FileText /> {f.name} · {f.size.toLocaleString()} bytes
                </b>
                <p>{f.message}</p>
                {f.done && !f.records?.length && f.fallback && (
                  <button
                    className="recovery"
                    onClick={() => analyzeSelection(f.fallback!)}
                  >
                    Open document pages
                  </button>
                )}
                {f.done &&
                  !!f.size &&
                  /\.pdf$/i.test(f.name) &&
                  !f.records?.length && (
                    <>
                      <button
                        className="recovery"
                        onClick={() => {
                          URL.revokeObjectURL(f.url);
                          list((old) => old.filter((v) => v.key !== f.key));
                          add([f.file]);
                        }}
                      >
                        Retry analysis
                      </button>
                      <a href={f.url} target="_blank" rel="noreferrer">
                        Open original PDF
                      </a>
                    </>
                  )}
                {f.result?.proof && (
                  <small>Extracted text · {f.result.proof}</small>
                )}
                {f.records?.map((r, i) => (
                  <button
                    key={i}
                    onClick={() =>
                      analyzeSelection(
                        records.find(
                          (v) =>
                            v.model === r.model &&
                            v.url === r.url &&
                            v.phase === r.phase,
                        ) ?? r,
                        records.find((b) => compatible(r, b)),
                      )
                    }
                  >
                    Open {r.phase || r.model} <ArrowUpRight />
                  </button>
                ))}
              </article>
            ))}
          </div>
          <h2>Example projects</h2>
          <div className="examples">
            {products
              .filter((m) => m.id !== "charx")
              .map((m) => (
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
          <h2>specdelta. / 0.7.0-alpha</h2>
          <p>
            The detail and accuracy of your analysis depend on the quality,
            completeness and consistency of the supplied documents.
          </p>
          <p>Turn technical documents into interactive product intelligence.</p>
          <p>
            Explore technical changes visually. Drag to orbit, right-drag to pan
            and scroll to zoom. Select a part in the model or structure.
          </p>
          <p>
            PDF analysis runs locally. Limited English OCR can misread outlined
            text. Readings come from the uploaded pages. Check the evidence on
            each field. Model dimensions are indicative and geometry is
            illustrative. Independently verify all engineering decisions.
          </p>
          <p>
            One display preset per example is saved locally. Delete it under
            Recent projects. Documents are never saved by this app.
          </p>
          <p>Created, designed and developed by Farah Zainab.</p>
          <p>AI-assisted software implementation using OpenAI Codex.</p>
          Copyright © 2027 Farah Zainab, subject to applicable third-party
          rights.{" "}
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
                if (!native && !viewer.current && p.id !== "document")
                  throw Error();
                if (
                  data.has("compare") &&
                  p.rows.some(
                    (r) =>
                      r.geometryStatus === "Documented dimension" &&
                      (!part || part === r.component),
                  ) &&
                  !views.includes("Current")
                )
                  views.push("Geometry");
                await report(
                  p,
                  part,
                  context,
                  !viewer.current
                    ? []
                    : (views.length ? views : ["Current"]).map((mode) => ({
                        mode,
                        image: viewer.current!.capture(mode, !part),
                      })),
                  data.has("compare"),
                  data.has("sources"),
                  viewer.current?.activeField(),
                  !data.has("visuals")
                    ? []
                    : capture.current.flatMap((f, i) =>
                        !data.has("compare") &&
                        doc?.length === 2 &&
                        i === 0 &&
                        doc[0].url !== doc[1].url
                          ? []
                          : (f?.(data.has("notes")) ?? []),
                      ),
                  doc?.flatMap((r) => [
                    [
                      r.maker,
                      r.title,
                      r.model,
                      r.category,
                      r.version ? "Version / revision " + r.version : "",
                      r.date,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    ...(r.facts ?? [])
                      .filter(
                        (f) =>
                          f.status !== "Needs review" &&
                          f.status !== "Conflict",
                      )
                      .map((f) =>
                        [
                          f.key,
                          f.value,
                          f.method,
                          f.status,
                          "p. " + f.page,
                        ].join(" · "),
                      ),
                    ...(r.review?.length
                      ? [r.review.length + " unconfirmed snippets excluded."]
                      : []),
                    ...(r.identity ?? []),
                    ...r.ambiguities,
                  ]),
                );
                configure(false);
              } catch {
                alert("Report unavailable. Check the selected view and retry.");
              }
            }}
          >
            {(native || p.id === "document") && (
              <>
                <label>
                  <input name="visuals" type="checkbox" defaultChecked />{" "}
                  Include visible pages or focused regions
                </label>
                <label>
                  <input name="notes" type="checkbox" defaultChecked /> Include
                  user annotations on those visuals
                </label>
              </>
            )}
            {project.part && (
              <label>
                <input name="part" type="checkbox" defaultChecked /> Limit data
                to {project.part}
              </label>
            )}
            {!native &&
              p.id !== "document" &&
              ["Solid", "Wireframe", "X-ray", "Current"].map((mode) => (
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
            {p.labels.length === 2 && (
              <label>
                <input name="compare" type="checkbox" defaultChecked /> Include
                comparison (otherwise second dataset)
              </label>
            )}
            {!doc && (
              <label>
                <input name="sources" type="checkbox" defaultChecked /> Include
                evidence register
              </label>
            )}
            <button className="primary">Download PDF</button>
          </form>
        </Modal>
      )}
    </>
  );
}
function Native({
  p,
  doc,
  capture,
  book,
}: {
  book: Book;
  p: Product;
  doc: RecordSet[];
  capture: { current: Save[] };
}) {
  const [section, choose] = useState("Overview");
  const groups = Array.from(new Set(p.rows.map((r) => r.component)));
  const best = doc.map((r) =>
    (r.sheets ?? []).reduce(
      (idx, s, i, a) => (s.score > a[idx].score ? i : idx),
      0,
    ),
  );
  const [pages, toggle] = useState(
    !p.rows.length || doc.some((r, i) => r.sheets?.[best[i]]?.score),
  );
  const rows = p.rows.filter(
    (r) => section === "Overview" || section === r.component,
  );
  const shared = doc.length === 2 && doc[0].url === doc[1].url;
  const [sync, link] = useState(false),
    [view, update] = useState(home);
  const [cursor, go] = useState(0),
    changes = rows
      .filter((r) => r.documented && r.before && r.after)
      .sort(
        (a, b) =>
          Number(b.kind === "Geometric") - Number(a.kind === "Geometric"),
      );
  const current = changes[cursor % changes.length];
  const last = useRef(best);
  const [panel, setPanel] = useState("");
  const [side, source] = useState(
    doc.length === 2 && doc[0].url === doc[1].url ? 0 : -1,
  );
  const [focus, locate] = useState<{
    i: number;
    index: number;
    reading?: Field;
    seq: number;
  }>();
  const [selected, selectPage] = useState<{ i: number; index: number }>();
  function reveal(i: number, reading: Field | NonNullable<Field["source"]>) {
    const mark = "url" in reading ? reading : reading.source!;
    const index =
      doc[i].sheets?.findIndex((s) => mark.url === s.url + "#page=" + s.page) ??
      -1;
    if (index < 0) return;
    locate({
      i,
      index,
      reading: "url" in reading ? undefined : reading,
      seq: (focus?.seq ?? 0) + 1,
    });
    selectPage({ i, index });
    source(i);
    toggle(true);
    setPanel("");
  }
  const active =
    selected && pages ? doc[selected.i].sheets?.[selected.index] : undefined;
  const onSheet = (row: Product["rows"][number]) =>
    active &&
    [row.before, row.after].some(
      (f) => f?.source?.url === active.url + "#page=" + active.page,
    );
  function values(row: Product["rows"][number]) {
    return [row.before, row.after].slice(0, doc.length).map((f, i) => (
      <div key={i}>
        <small>{p.labels[i]}</small>
        {f?.source &&
        doc[i].sheets?.some(
          (s) => s.url + "#page=" + s.page === f.source?.url,
        ) ? (
          <button
            className="sourceJump"
            title={"Show " + f.parameter + " · " + f.source.page}
            onClick={() => reveal(i, f)}
          >
            <code>{format(f)}</code> ↗
          </button>
        ) : (
          <code>{f ? format(f) : "—"}</code>
        )}
        {f && (
          <small>
            {f.conflict
              ? "Conflicting evidence"
              : [f.validation, f.conditions].filter(Boolean).join(" · ")}{" "}
            · {f.source?.page}
          </small>
        )}
      </div>
    ));
  }
  return (
    <div className={"workspace native " + panel}>
      <aside>
        {p.id === "document" && (
          <div className="identity">
            {doc.map((r, i) => (
              <div key={i}>
                <small>{[r.maker, r.family].filter(Boolean).join(" · ")}</small>
                <b>{r.model}</b>
                <small>{r.category}</small>
              </div>
            ))}
          </div>
        )}
        <h3>
          {p.id === "document" ? "Technical categories" : "Product structure"}
        </h3>
        {["Overview", ...groups].map((g) => (
          <button
            key={g}
            className={section === g ? "active" : ""}
            onClick={() => {
              choose(g);
              go(0);
              setPanel("");
            }}
          >
            {g === "Geometric" ? "Dimensions" : g}
          </button>
        ))}
        <h3>Source documents</h3>
        {doc.map((r, i) => (
          <button
            key={i}
            onClick={() => {
              toggle(true);
              source(i);
              setPanel("");
            }}
          >
            <FileText />
            {r.model}
          </button>
        ))}
      </aside>
      <section className="nativeCenter">
        <div className="nativeTabs">
          <button
            aria-label="Categories"
            onClick={() => setPanel(panel === "leftOpen" ? "" : "leftOpen")}
          >
            <PanelLeft />
          </button>
          <button
            className={pages ? "active" : ""}
            onClick={() => {
              toggle(true);
              source(shared ? 0 : -1);
              locate(undefined);
              selectPage(undefined);
              update(home);
            }}
          >
            {doc.length === 2 ? "Source pages" : "Source page"}
          </button>
          {!!p.rows.length && (
            <button
              className={!pages ? "active" : ""}
              onClick={() => toggle(false)}
            >
              Readings
            </button>
          )}
          <button
            aria-label="Specifications"
            onClick={() => setPanel(panel === "rightOpen" ? "" : "rightOpen")}
          >
            <PanelRight />
          </button>
        </div>
        {pages && doc.length === 2 && (
          <div className="compareBand">
            {shared ? (
              <small>
                {doc[0].family || "One catalogue"} · shared source page. A
                shared drawing alone establishes no geometric difference.
              </small>
            ) : (
              <small>
                Independent scales · no alignment or calibration{" "}
                {side === -1 && (
                  <button
                    aria-pressed={sync}
                    onClick={() => {
                      update(home);
                      link(!sync);
                    }}
                  >
                    {sync ? "Unlink" : "Sync"} navigation
                  </button>
                )}
              </small>
            )}
            {current && (
              <div>
                <button
                  aria-label="Previous difference"
                  onClick={() =>
                    go((cursor + changes.length - 1) % changes.length)
                  }
                >
                  ‹
                </button>
                <select
                  aria-label="Difference"
                  value={cursor % changes.length}
                  onChange={(e) => go(+e.target.value)}
                >
                  {changes.map((r, j) => (
                    <option key={r.id} value={j}>
                      {j + 1}/{changes.length} · {r.kind} · {r.parameter}
                    </option>
                  ))}
                </select>
                <button
                  aria-label="Next difference"
                  onClick={() => go((cursor + 1) % changes.length)}
                >
                  ›
                </button>
                {[current.before!, current.after!].map((f, i) => (
                  <button
                    key={i}
                    title={
                      doc[i].model +
                      " · " +
                      f.conditions +
                      " · " +
                      f.source?.page
                    }
                    onClick={() => reveal(i, f)}
                  >
                    {format(f)} ↗
                  </button>
                ))}{" "}
                <b>{current.change}</b>{" "}
                <small>{current.before?.conditions}</small>
              </div>
            )}
          </div>
        )}
        {pages ? (
          <div className="papers">
            {doc.map((r, i) =>
              r.sheets?.length && (side === -1 || side === i) ? (
                <SheetView
                  key={i + "-" + (focus?.i === i ? focus.seq : 0)}
                  book={book}
                  shared={
                    shared ? doc.map((d) => d.model).join(" / ") : undefined
                  }
                  linked={sync && side === -1 ? view : undefined}
                  update={update}
                  record={r}
                  reading={focus?.i === i ? focus.reading : undefined}
                  onSelect={(index) => {
                    last.current[i] = index;
                    selectPage({ i, index });
                  }}
                  initial={focus?.i === i ? focus.index : last.current[i]}
                  save={(fn) => (capture.current[i] = fn)}
                />
              ) : null,
            )}
          </div>
        ) : (
          <div className="readings">
            <h2>{section === "Overview" ? p.name : section}</h2>
            {rows.map((r) => (
              <div className="spec" key={r.id}>
                <b>{r.parameter}</b>
                <div>{values(r)}</div>
                {doc.length === 2 && (
                  <>
                    <small>{r.change}</small>
                    {r.absolute !== null &&
                      r.before?.value != null &&
                      r.after?.value != null &&
                      r.before.value >= 0 &&
                      r.after.value >= 0 &&
                      r.before.unit === r.after.unit &&
                      !/^db/i.test(r.before.unit) &&
                      r.scale.map((v, i) => (
                        <div
                          className="gauge"
                          key={i}
                          style={{ width: 100 * v + "%" }}
                        />
                      ))}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        <small>
          {pages
            ? "Original pages · visual labels are estimates. Check source context."
            : "Extracted readings · verify against source pages."}
        </small>
      </section>
      <aside className="inspector">
        <h3>{p.relationship}</h3>
        <h2>{p.name}</h2>
        <Evidence records={doc} />
        {doc.map((r, i) => (
          <details key={i}>
            <summary>
              {r.ambiguities.some((x) => x.startsWith("Confirmation"))
                ? "Confirmation required"
                : r.model === "Unidentified product"
                  ? r.category
                    ? "Partially identified"
                    : "Unidentified"
                  : r.maker && r.category
                    ? "Model and maker"
                    : "Partially identified"}{" "}
              · identity evidence
            </summary>
            {r.facts?.map((f, j) => (
              <p key={"f" + j}>
                <b>
                  {f.key} · {f.value}
                </b>
                <br />
                {f.status} · {f.method} · p. {f.page}
                <br />
                {f.text}
              </p>
            ))}
            {r.identity?.map((t, j) => (
              <p key={j}>{t}</p>
            ))}
          </details>
        ))}
        {[...new Set(doc.map((r) => r.setup))].map(
          (setup) => setup && <p key={setup}>{setup}</p>,
        )}
        <small>
          Partial analysis · check qualifiers and omissions on the source pages.
        </small>
        {doc.map((r, i) =>
          r.review?.length ? (
            <details key={i} className="review">
              <summary>
                Needs review · {r.model} ({r.review.length})
              </summary>
              <small>
                Excluded from specifications and calculations. Notes stay in
                this view.
              </small>
              {r.review.map((v, j) => (
                <p key={j}>
                  <button
                    className="sourceJump"
                    onClick={() =>
                      reveal(i, {
                        url: v.url + "#page=" + v.page,
                        page: "p. " + v.page,
                        title: r.file,
                        method: "Local OCR",
                        text: v.text,
                      })
                    }
                  >
                    p. {v.page} · {v.reason} ↗
                  </button>
                  <br />
                  {v.text}
                  <input
                    aria-label={"Review note " + (j + 1)}
                    placeholder="Your correction or note"
                  />
                </p>
              ))}
            </details>
          ) : null,
        )}
        <h3>
          {rows.some(onSheet)
            ? "Specifications · page " + active?.page + " first"
            : "Specifications"}
        </h3>
        {rows
          .slice()
          .sort((a, b) => Number(!!onSheet(b)) - Number(!!onSheet(a)))
          .map((r) => (
            <div className="spec" key={r.id}>
              <b>{r.parameter}</b>
              <div>{values(r)}</div>
              {doc.length === 2 && <strong>{r.change}</strong>}
              <details className="citations">
                <summary>Source text</summary>
                <Citation field={r.before} />
                <Citation field={r.after} />
              </details>
            </div>
          ))}
      </aside>
    </div>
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
  doc?: RecordSet[];
}) {
  const { mode, revision, part } = project;
  const [hidden, hide] = useState<string[]>([]),
    [solo, isolate] = useState(false),
    [explode, spread] = useState(false);
  const [left, L] = useState(innerWidth > 1000),
    [right, R] = useState(innerWidth > 760),
    [full, F] = useState(false),
    [failed, fail] = useState(false);
  useEffect(() => {
    // Close desktop panels before they can cover the mobile controls.
    const compact = matchMedia("(max-width: 1000px)");
    const phone = matchMedia("(max-width: 760px)");
    function adjust() {
      L(!compact.matches);
      R(!phone.matches);
    }
    compact.addEventListener("change", adjust);
    phone.addEventListener("change", adjust);
    return () => {
      compact.removeEventListener("change", adjust);
      phone.removeEventListener("change", adjust);
    };
  }, []);
  const host = useRef<HTMLDivElement>(null);
  type Row = Product["rows"][number];
  const [comparison, layoutTo] = useState("Model"),
    [amount, slide] = useState(50);
  const [ready, loaded] = useState(false),
    [selectedField, selectField] = useState(""),
    [dimensions, showDimensions] = useState(true);
  const layout = revision === 2 ? comparison : "Model";
  const changes = p.rows.filter((r) => r.documented);
  const targets = Array.from(new Set(changes.map((r) => r.component)));
  const depth = changes.find(
    (r) => r.geometryStatus === "Documented dimension",
  );
  const performance = changes.find((r) => r.methods.includes("Performance"));
  const metric = p.rows.some(
    (row) =>
      row.id === selectedField && !row.documented && row.component === part,
  )
    ? undefined
    : (changes.find(
        (r) => r.id === selectedField && (!part || r.component === part),
      ) ??
      changes.find((r) => r.component === part) ??
      (!part ? changes[0] : undefined));
  const index = metric ? changes.indexOf(metric) : -1;
  const pair = layout === "Side by side" || layout === "Reveal";
  const inspecting = layout === "Changes only" || layout === "Performance";
  const geometry = ["Side by side", "Reveal", "Overlay"].includes(layout);
  const recommended = metric?.recommended ?? changes[0]?.recommended;
  const choose = (name: string) => {
    const row = changes.find((r) => r.component === name);
    selectField(row?.id ?? "");
    if ((inspecting || geometry) && !row?.methods.includes(layout))
      layoutTo(row?.recommended ?? "Model");
    if (innerWidth <= 1000) {
      L(false);
      R(!!name && !inspecting);
    }
    set({ ...project, part: name });
    hide(hidden.filter((x) => x !== name));
    isolate(false);
  };
  function focus(
    row: Row,
    method = layout === "Changes only" && row.documented
      ? layout
      : row.recommended,
  ) {
    const physical = ["Side by side", "Overlay", "Reveal"].includes(method);
    selectField(row.id);
    layoutTo(method);
    isolate(false);
    hide(hidden.filter((x) => x !== row.component));
    set({ ...project, part: row.component });
    if (physical && layout !== method) {
      spread(false);
      slide(50);
      viewer.current?.orient(method === "Overlay" ? "Side" : "Depth");
    } else if (!physical && geometry) viewer.current?.orient("Isometric");
    if (innerWidth <= 1000) {
      L(false);
      R(false);
    }
  }
  function switchLayout(name: string) {
    if (name === "Model") {
      layoutTo(name);
      choose("");
      hide([]);
      if (geometry) viewer.current?.orient("Isometric");
      return;
    }
    const row = metric?.methods.includes(name)
      ? metric
      : name === "Performance"
        ? performance
        : name === "Changes only"
          ? changes[0]
          : depth;
    if (row) focus(row, name);
  }
  function focusCompare(row: Row) {
    focus(row, row.recommended);
    set({ ...project, revision: 2, part: row.component });
  }
  const note =
    metric && revision === 2 && part && !geometry
      ? metric.component +
        " · " +
        metric.parameter +
        "\n" +
        format(metric.before) +
        " → " +
        format(metric.after) +
        "\n" +
        metric.change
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
    field: metric?.id,
    highlight: (inspecting || geometry) && metric ? metric.kind : undefined,
  };
  const pick = useRef(choose);
  pick.current = choose;
  const current = useRef(view);
  current.current = view;
  useEffect(() => {
    let active = true;
    import("./viewer")
      .then(async ({ create }) => {
        if (!active) return;
        const v = await create(host.current!, p.id, (n) => pick.current(n), p);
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
  }, [
    mode,
    part,
    hidden,
    solo,
    explode,
    revision,
    layout,
    amount,
    note,
    selectedField,
  ]);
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
                          (r) => r.component === k && r.documented,
                        ) && <span title={p.term}>Δ</span>}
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
              layoutTo("Model");
              selectField("");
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
      <section className={"stage" + (inspecting ? " inspecting" : "")}>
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
        {revision === 2 && changes.length > 0 && (
          <div className="navigator">
            <button
              aria-label={"Previous " + p.term.toLowerCase()}
              onClick={() =>
                focus(changes[(index <= 0 ? changes.length : index) - 1])
              }
            >
              ‹
            </button>
            <button
              className="navTitle"
              onClick={() => focus(metric ?? changes[0])}
              title="Open recommended comparison"
            >
              <small>
                {p.term} {index < 0 ? "–" : index + 1} / {changes.length}
              </small>
              <b>{metric?.parameter ?? "Explore"}</b>
            </button>
            <button
              aria-label={"Next " + p.term.toLowerCase()}
              onClick={() => focus(changes[(index + 1) % changes.length])}
            >
              ›
            </button>
          </div>
        )}
        {inspecting && metric && (
          <section
            className={"reading" + (doc ? " uploadReading" : "")}
            aria-live="polite"
          >
            <div className="headline">
              <b>{metric.parameter}</b>
              <strong style={{ color: vocabulary[metric.kind].color }}>
                {metric.change}
              </strong>
            </div>
            <div className={"values " + metric.visual}>
              {[metric.before, metric.after].map((f, i) => (
                <div key={i}>
                  <span>{p.labels[i]}</span>
                  {(metric.visual === "Bars" ||
                    metric.visual === "Duration") && (
                    <div className="track">
                      <i style={{ width: metric.scale[i] * 100 + "%" }} />
                    </div>
                  )}
                  <code>{f ? format(f) : "—"}</code>
                </div>
              ))}
            </div>
            <div className="basis">
              <span>{metric.conditions}</span>
              {Array.from(
                new Map(
                  [metric.before, metric.after].map((f) => [
                    f?.source?.url,
                    f?.source,
                  ]),
                ).values(),
              ).map(
                (s, i) =>
                  s && (
                    <a
                      key={s.url}
                      title={s.title}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Source {i + 1}
                    </a>
                  ),
              )}
            </div>
          </section>
        )}
        {layout === "Changes only" && metric && (
          <div className="key">
            <b style={{ color: vocabulary[metric.kind].color }}>
              {vocabulary[metric.kind].symbol} {metric.kind} ·{" "}
              {metric.component}
            </b>{" "}
            • Gray context
          </div>
        )}
        {pair && depth && (
          <label className="dimensions">
            <input
              type="checkbox"
              checked={dimensions}
              onChange={(e) => showDimensions(e.target.checked)}
            />
            Dimensions
          </label>
        )}
        {pair && (
          <div className="halves">
            {p.labels.map((label, i) => (
              <div key={label}>
                {label}
                <b>
                  {dimensions && metric?.parameter}{" "}
                  {dimensions &&
                    metric &&
                    format(i ? metric.after : metric.before)}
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
            {format(metric?.before)} → {format(metric?.after)} ·{" "}
            {metric?.change}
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
              {p.layouts.map((name) => (
                <button
                  key={name}
                  title={
                    name === recommended
                      ? "Recommended for this parameter"
                      : name
                  }
                  aria-label={
                    name === "Performance" ? "Performance comparison" : name
                  }
                  className={
                    (comparison === name ? "active " : "") +
                    (name === recommended ? "recommended" : "")
                  }
                  onClick={() => switchLayout(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <small>{p.relationship}</small>
          )}
          <div className="segment">
            {(p.labels.length === 1 ? p.labels : [...p.labels, "Compare"]).map(
              (m, i) => (
                <button
                  key={m}
                  className={revision === i ? "active" : ""}
                  onClick={() => {
                    set({ ...project, revision: i });
                    if (i !== 2) layoutTo("Model");
                    else if (metric && revision !== 2) focusCompare(metric);
                  }}
                >
                  {m}
                </button>
              ),
            )}
          </div>
        </footer>
      </section>
      {right && !full && (
        <aside className="inspector">
          <h3>{p.relationship}</h3>
          <h2>{part || p.name}</h2>
          <p>
            {part
              ? doc
                ? "Illustrative component · uploaded evidence below"
                : p.parts[part].purpose
              : p.subtitle}
          </p>
          {part && (
            <button className="outline" onClick={() => isolate(!solo)}>
              <Focus />
              {solo ? "Show assembly" : "Isolate component"}
            </button>
          )}
          {doc && <Evidence records={doc} />}
          {revision === 2 && (
            <>
              <h3>
                {changes.length} {p.term.toLowerCase()}
                {changes.length === 1 ? "" : "s"} · {targets.length}{" "}
                {targets.length === 1 ? "assembly" : "assemblies"}
              </h3>
              <div className="jump">
                {targets.map((k) => (
                  <button
                    key={k}
                    className={part === k ? "active" : ""}
                    onClick={() => {
                      focus(changes.find((r) => r.component === k)!);
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <small>
                {doc
                  ? "Uploaded readings · illustrative assembly. Only mapped dimensions drive geometry."
                  : depth
                    ? depth.geometry === "Drawing"
                      ? "Equal scale · inlet datum. Only listed dimensions are verified. Internal shapes are illustrative."
                      : "Frame depth is scaled. Other differences are performance ratings."
                    : performance
                      ? "No geometric differences are documented in the available specifications. Explore the performance comparison instead."
                      : "Legacy reference · depth unverified"}
              </small>
            </>
          )}
          <h3>Specifications</h3>
          {rows
            .filter(
              (r) =>
                !doc || revision === 2 || (revision === 0 ? r.before : r.after),
            )
            .map((r) => (
              <div key={r.id}>
                <button
                  className={
                    "spec" + (part && metric?.id === r.id ? " selected" : "")
                  }
                  key={r.id}
                  onClick={() => {
                    if (revision === 2) focus(r);
                    else choose(r.component);
                  }}
                >
                  <b>{r.parameter}</b>
                  <small>
                    {doc && r.kind === "Unverified" && !r.conflict
                      ? (r.before ?? r.after)?.kind
                      : r.kind}{" "}
                    ·{" "}
                    {doc &&
                    r.before &&
                    r.after &&
                    r.before.conditions !== r.after.conditions
                      ? revision === 2
                        ? "Different rating conditions"
                        : (revision === 0 ? r.before : r.after).conditions
                      : (r.conditions ?? r.component)}
                    {r.geometry === "Drawing" &&
                      " · " + r.source?.page.split(" · ")[0]}
                  </small>
                  <div>
                    {[r.before, r.after].map((f, i) =>
                      revision === 2 || revision === i ? (
                        <div key={i}>
                          <small>{p.labels[i]}</small>
                          <code>{f ? format(f) : "—"}</code>
                          {doc &&
                            revision === 2 &&
                            f &&
                            r.before &&
                            r.after &&
                            r.before.conditions !== r.after.conditions && (
                              <small>{f.conditions}</small>
                            )}
                          {f && (
                            <small>
                              {f.status === "Verified reference"
                                ? "Verified"
                                : f.conflict
                                  ? "Conflict"
                                  : (f.source?.page ?? f.status)}
                            </small>
                          )}
                        </div>
                      ) : null,
                    )}
                  </div>
                  {revision === 2 && (
                    <small className={r.documented ? "delta" : ""}>
                      {r.documented ? p.term + " · " : ""}
                      {r.change}
                    </small>
                  )}
                </button>
                {doc && (
                  <details className="citations">
                    <summary>Source text</summary>
                    {[r.before, r.after].map(
                      (f, i) =>
                        f &&
                        (revision === 2 || revision === i) && (
                          <Citation field={f} key={i} />
                        ),
                    )}
                  </details>
                )}
              </div>
            ))}
          {!rows.length && (
            <p>
              Illustrative assembly · see the evidence register for documented
              construction.
            </p>
          )}
          <h3>Evidence</h3>
          <p>{p.conditions}</p>
          <small>
            {doc ? "Extracted readings" : "Prepared reference data"} · Geometry
            illustrative. A match does not establish a document revision.
          </small>
          {p.references.map((ref) => (
            <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer">
              {ref.title}
              <ArrowUpRight />
            </a>
          ))}
          {!doc && (
            <a href={p.url} target="_blank" rel="noreferrer">
              Research register <ArrowUpRight />
            </a>
          )}
        </aside>
      )}
    </div>
  );
}
function PagePreview({ url, page }: { url: string; page: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [state, change] = useState("closed");
  useEffect(() => {
    if (state !== "rendering" || !ref.current) return;
    const controller = new AbortController();
    renderSheet(
      { url: url.split("#")[0], page: Number(page.replace("p. ", "")) },
      ref.current,
      controller.signal,
      900,
    ).then(
      () => {
        if (!controller.signal.aborted) change("ready");
      },
      () => change("error"),
    );
    return () => controller.abort();
  }, [state, url, page]);
  return (
    <span>
      <button
        className="outline"
        disabled={state === "rendering"}
        onClick={() =>
          state === "closed" ? change("rendering") : change("closed")
        }
      >
        {state === "closed"
          ? "Preview page"
          : state === "rendering"
            ? "Rendering page…"
            : state === "error"
              ? "Preview unavailable · close"
              : "Close preview"}
      </button>
      {state !== "closed" && (
        <canvas
          hidden={state !== "ready"}
          ref={ref}
          aria-label={"Source " + page}
          style={{ width: "100%" }}
        />
      )}
    </span>
  );
}
function Citation({ field }: { field: Product["rows"][number]["before"] }) {
  const s = field?.source;
  return (
    s && (
      <span className="sourceLine">
        <a href={s.url} target="_blank" rel="noreferrer">
          {s.title} · {s.page} ↗
        </a>
        {s.text}
        {field?.conditions && <small>{field.conditions}</small>}
        {field?.testSetup && <small>{field.testSetup}</small>}
        <PagePreview url={s.url} page={s.page} />
      </span>
    )
  );
}
function Evidence({ records }: { records: RecordSet[] }) {
  return (
    <details className="sourceInfo" open>
      <summary>Uploaded documents</summary>
      {records.map((r, i) => (
        <div key={i}>
          <a href={r.url} target="_blank" rel="noreferrer">
            {r.file} ↗
          </a>
          <b>{r.phase ? r.model + " · " + r.phase : r.model}</b>
          <small>
            {[
              r.maker,
              r.category,
              r.type,
              r.version && !r.asset
                ? "Version / revision " + r.version
                : r.version,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
          {!r.fields.length && (
            <small>No reliable readings. Add a detailed specification.</small>
          )}
          {r.ambiguities.map((a, j) => (
            <p key={j}>{a}</p>
          ))}
        </div>
      ))}
    </details>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
