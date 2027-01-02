// © 2027 Farah Zainab
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import { renderSheet } from "./pages";
import { format, type Field } from "./domain";
import type { RecordSet } from "./intelligence";
import type { Sheet } from "./open";
import {
  bounds,
  home,
  page,
  paint,
  regions,
  tools,
  type View,
  type Point,
  type Box,
  type Book,
  type Note,
  type Capture,
} from "./visual";

const blank = { notes: [] as Note[], area: undefined };
export type Save = (annotations: boolean) => Capture | undefined;
function Navigator({
  sheets,
  pick,
}: {
  sheets: Sheet[];
  pick: (index: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const ranked = sheets
    .map((s, i) => ({ s, i }))
    .filter((v) => v.s.score)
    .sort((a, b) => b.s.score - a.s.score)
    .slice(0, 8);
  useEffect(() => {
    const controller = new AbortController(),
      canvases = strip.current!.querySelectorAll("canvas");
    async function load() {
      for (const [j, { s }] of ranked.entries()) {
        if (controller.signal.aborted) return;
        try {
          await renderSheet(s, canvases[j], controller.signal, 200);
        } catch {
          /* page link remains usable */
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      canvases.forEach((c) => (c.width = 0));
    };
  }, [sheets]);
  return (
    <div ref={strip} className="thumbs">
      {ranked.map(({ s, i }) => (
        <button key={i} title={s.file} onClick={() => pick(i)}>
          <canvas />
          {s.label} {s.page}
        </button>
      ))}
    </div>
  );
}

export function SheetView({
  record,
  reading,
  onSelect,
  initial,
  save,
  book,
  linked,
  update,
  shared,
}: {
  record: RecordSet;
  reading?: Field;
  onSelect: (index: number) => void;
  initial: number;
  save: (fn: Save) => void;
  book: Book;
  linked?: View;
  update: (v: View) => void;
  shared?: string;
}) {
  const sheets = record.sheets!,
    [index, show] = useState(initial),
    sheet = sheets[index];
  const key =
    (shared || record.model) + "|" + sheet.url + "#page=" + sheet.page;
  const [local, set] = useState(home),
    view = linked ?? local;
  useEffect(() => {
    if (linked) set(linked);
  }, [linked]);
  function pose(v: View) {
    set(v);
    if (linked) update(v);
  }
  const [nav, browse] = useState(false),
    [palette, expand] = useState(false),
    [tool, arm] = useState(""),
    [draft, edit] = useState<{ note: Note; i: number }>(),
    [preview, draw] = useState<Box>();
  const [suggestions, suggest] = useState<Box[]>([]),
    [status, message] = useState("Rendering page…");
  const canvas = useRef<HTMLCanvasElement>(null),
    base = useRef<HTMLCanvasElement>(null),
    drag = useRef<{ a: Point; x: number; y: number } | undefined>(undefined);
  const entry = book.get(key) ?? blank,
    notes = entry.notes;
  const [area, crop] = useState<Box>(reading ? page : (entry.area ?? page));
  const mark =
    reading?.source?.url === sheet.url + "#page=" + sheet.page
      ? reading.source
      : undefined;
  function focus(box: Box) {
    book.set(key, { notes, area: box });
    crop(box);
    pose(home);
    arm("");
    browse(false);
  }
  function pick(i: number) {
    show(i);
    crop(
      book.get(
        (shared || record.model) +
          "|" +
          sheets[i].url +
          "#page=" +
          sheets[i].page,
      )?.area ?? page,
    );
    onSelect(i);
    pose(home);
    browse(false);
    expand(false);
    arm("");
    edit(undefined);
  }
  useEffect(() => {
    const controller = new AbortController(),
      target = canvas.current!;
    message("Rendering page…");
    suggest([]);
    const source = document.createElement("canvas");
    renderSheet(sheet, target, controller.signal, 2500, mark)
      .then(() => {
        if (controller.signal.aborted) return;
        source.width = target.width;
        source.height = target.height;
        source.getContext("2d")!.drawImage(target, 0, 0);
        base.current = source;
        if (sheet.score)
          suggest(regions(source, sheet.label.startsWith("Drawing")));
        message("");
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          message(
            String(e.message).startsWith("Page unavailable")
              ? e.message
              : "Page unavailable · open the original PDF.",
          );
      });
    return () => {
      controller.abort();
      source.width = 0;
      base.current = null;
      target.width = 0;
      save(() => undefined);
    };
  }, [sheet, mark]);
  useEffect(() => {
    const source = base.current,
      target = canvas.current;
    if (!source || !target || status) return;
    paint(source, target, area, notes);
    save((include) => {
      const copy = document.createElement("canvas");
      const legend = paint(source, copy, area, include ? notes : []);
      const image = copy.toDataURL("image/jpeg", 0.92);
      copy.width = 0;
      return {
        label: [
          shared ? "Shared source / " + shared : record.model,
          sheet.file,
          sheet.image ? "Reference image" : "p. " + sheet.page,
          area === page
            ? sheet.image
              ? "Full image"
              : "Full page"
            : "Selected region",
          mark
            ? "Amber = source text / " +
              record.model +
              " / " +
              reading?.parameter
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
        image,
        legend,
      };
    });
  }, [status, area, notes, shared, sheet, mark]);
  function point(e: PointerEvent): Point {
    const r = canvas.current!.getBoundingClientRect();
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    return [
      area[0] + clamp((e.clientX - r.left) / r.width) * (area[2] - area[0]),
      area[1] + clamp((e.clientY - r.top) / r.height) * (area[3] - area[1]),
    ];
  }
  function finish(e: PointerEvent) {
    const start = drag.current;
    if (!start || !tool) return;
    const a = start.a,
      b = point(e),
      box = bounds(a, b);
    if (tool === "Select area") {
      if (box[2] - box[0] > 0.02 && box[3] - box[1] > 0.02) focus(box);
      return;
    }
    if (
      tool === "Rectangle" &&
      (box[2] - box[0] < 0.003 || box[3] - box[1] < 0.003)
    )
      return;
    if (
      /line|reference/.test(tool) &&
      Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.005
    )
      return;
    edit({
      note: { a, b, text: "", link: "", type: tool as Note["type"] },
      i: notes.length,
    });
    arm("");
  }
  function change(list: Note[]) {
    book.set(key, { ...entry, notes: list });
    edit(undefined);
    expand(true);
  }
  return (
    <div className="paper">
      <strong>{shared || record.model}</strong>
      <div className="sheetHead">
        <select
          aria-label={"Source page for " + record.model}
          value={index}
          onChange={(e) => pick(+e.target.value)}
        >
          {sheets.map((s, i) => (
            <option key={i} value={i}>
              {s.label} {s.page} · {s.file}
            </option>
          ))}
        </select>
        {sheets.some((s) => s.score > 0) && (
          <button aria-pressed={nav} onClick={() => browse(!nav)}>
            Visuals
          </button>
        )}
      </div>
      {nav && <Navigator sheets={sheets} pick={pick} />}
      {mark && reading && (
        <small className="linked">
          Source text · {record.model} · {reading.parameter} {format(reading)} ·{" "}
          {reading.conditions} {reading.validation}
        </small>
      )}
      <div className="paperTools">
        {area !== page && (
          <button onClick={() => focus(page)}>Full page</button>
        )}
        {suggestions.map(
          (box, i) =>
            box !== area && (
              <button key={i} onClick={() => focus(box)}>
                {i ? "Region " + (i + 1) : "Focus figure"}
              </button>
            ),
        )}
        <button
          aria-pressed={tool === "Select area"}
          onClick={() => {
            expand(false);
            arm(tool === "Select area" ? "" : "Select area");
          }}
        >
          Select area
        </button>
        <button
          aria-pressed={palette}
          onClick={() => {
            expand(!palette);
            arm("");
          }}
        >
          Annotate {notes.length || ""}
        </button>
      </div>
      {palette && (
        <div className="noteList">
          <small>
            User annotations · session only · references are not measurements
          </small>
          <div className="paperTools">
            {tools.map((t) => (
              <button
                key={t}
                onClick={() => {
                  arm(t);
                  expand(false);
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {notes.map((n, i) => (
            <button key={i} onClick={() => edit({ note: n, i })}>
              U{i + 1} · {n.type} {n.text} {n.link} · Edit
            </button>
          ))}
        </div>
      )}
      {tool && (
        <small>
          {tool} ·{" "}
          {["Point", "Text note"].includes(tool) ? "Click" : "Drag across"} the
          drawing <button onClick={() => arm("")}>Cancel</button>
        </small>
      )}
      <div
        className="paperFrame"
        style={{ cursor: tool ? "crosshair" : "grab" }}
        onPointerDown={(e) => {
          if (status || !e.isPrimary) return;
          const r = canvas.current!.getBoundingClientRect();
          if (
            tool &&
            (e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom)
          )
            return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            a: point(e),
            x: e.clientX - view.x,
            y: e.clientY - view.y,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          if (!tool) pose({ ...view, x: e.clientX - d.x, y: e.clientY - d.y });
          else {
            const r = e.currentTarget.getBoundingClientRect();
            draw(
              bounds(
                [d.x + view.x - r.left, d.y + view.y - r.top],
                [e.clientX - r.left, e.clientY - r.top],
              ),
            );
          }
        }}
        onPointerUp={finish}
        onLostPointerCapture={() => {
          drag.current = undefined;
          draw(undefined);
        }}
      >
        <canvas
          key={key}
          ref={canvas}
          style={{
            transform:
              "translate(" +
              view.x +
              "px," +
              view.y +
              "px) scale(" +
              view.scale +
              ")",
          }}
        />
        {preview && (
          <i
            style={{
              position: "absolute",
              left: preview[0],
              top: preview[1],
              width: preview[2] - preview[0],
              height: preview[3] - preview[1],
              border: "2px dashed #215be2",
            }}
          />
        )}
      </div>
      {status && <small>{status}</small>}
      {draft && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => edit(undefined)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                list = notes.slice();
              list[draft.i] = {
                ...draft.note,
                text: String(data.get("text")),
                link: String(data.get("link")),
              };
              change(list);
            }}
          >
            <b>User annotation · {draft.note.type}</b>
            <p>Session only. A reference does not measure the product.</p>
            <input
              aria-label="Note"
              name="text"
              placeholder="Note"
              maxLength={140}
              required={draft.note.type === "Text note"}
              defaultValue={draft.note.text}
            />
            <select
              aria-label="Link reading"
              name="link"
              defaultValue={draft.note.link}
            >
              <option value="">No linked reading</option>
              {record.fields
                .filter((f) => !f.conflict)
                .map((f) => (
                  <option key={f.id}>
                    {record.model} · {f.parameter} {format(f)} · {f.conditions}{" "}
                    {f.validation} {f.source?.method} {f.source?.page}
                  </option>
                ))}
            </select>
            <button>Save annotation</button>
            {notes[draft.i] && (
              <button
                type="button"
                onClick={() => change(notes.filter((_, i) => i !== draft.i))}
              >
                Delete
              </button>
            )}
            <button type="button" onClick={() => edit(undefined)}>
              Cancel
            </button>
          </form>
        </dialog>
      )}
      <div className="paperTools">
        <button
          aria-label="Zoom out"
          onClick={() =>
            pose({ ...view, scale: Math.max(0.5, view.scale / 1.4) })
          }
        >
          <Minus />
        </button>
        <button onClick={() => pose(home)}>
          <Scan />
          Fit
        </button>
        <button
          aria-label="Zoom in"
          onClick={() =>
            pose({ ...view, scale: Math.min(8, view.scale * 1.4) })
          }
        >
          <Plus />
        </button>
        <a
          href={sheet.url + "#page=" + sheet.page}
          target="_blank"
          rel="noreferrer"
        >
          {sheet.image ? "Image" : "p. " + sheet.page} ↗
        </a>
      </div>
    </div>
  );
}
