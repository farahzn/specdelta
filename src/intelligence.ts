// © 2027 Farah Zainab. Coordinates are PDF points, from the bottom left.
import {
  normalize,
  pairFields,
  products,
  type Product,
  type Field,
} from "./domain";
import { independent, matches, type Sheet } from "./open";
export type Cell = {
  x: number;
  y: number;
  w: number;
  text: string;
  ocr?: boolean;
  identityOnly?: boolean;
  h?: number;
};
export type Line = { page: number; cells: Cell[]; text: string };
export type RecordSet = {
  bundle?: import("./imports").Bundle;
  file: string;
  url: string;
  asset: string;
  maker: string;
  category: string;
  family: string;
  model: string;
  type: string;
  version: string;
  fields: Field[];
  ambiguities: string[];
  phase?: string;
  sheets?: Sheet[];
  identity?: string[];
  facts?: import("./evidence").Fact[];
  review?: import("./evidence").Review[];
  title?: string;
  date?: string;
  setup?: string;
};
type Kind = NonNullable<Field["kind"]>;
export function layout(pages: Cell[][]) {
  return pages.flatMap((cells, i) => {
    const lines: Line[] = [];
    for (const cell of [...cells].sort((a, b) => b.y - a.y || a.x - b.x)) {
      let row = lines.at(-1);
      if (!row || Math.abs(row.cells[0].y - cell.y) > 3.2) {
        row = { page: i + 1, cells: [], text: "" };
        lines.push(row);
      }
      row.cells.push(cell);
    }
    for (const row of lines)
      row.text = row.cells
        .sort((a, b) => a.x - b.x)
        .map((c) => c.text)
        .join(" ");
    return lines;
  });
}
const center = (c: Cell) => c.x + c.w / 2;
const numeric = (c: Cell) => /^\d+(?:\.\d+)?$/.test(c.text);
function nearest(cells: Cell[], anchor: Cell, tolerance: number) {
  return cells
    .filter(numeric)
    .filter((c) => Math.abs(center(c) - center(anchor)) < tolerance)
    .sort(
      (a, b) =>
        Math.abs(center(a) - center(anchor)) -
        Math.abs(center(b) - center(anchor)),
    )[0];
}
export function put(
  r: RecordSet,
  row: Line,
  cell: Cell,
  parameter: string,
  value: number | string,
  unit: string,
  kind: Kind,
  component: string,
  conditions: string,
  label = parameter,
  snippet = row.text,
) {
  if (typeof value === "number" && !Number.isFinite(value)) return;
  const id = parameter.toLowerCase();
  const source = {
    title: r.file,
    url: r.url + "#page=" + row.page,
    page: "p. " + row.page,
    text: snippet,
    method: "PDF text layer",
    w: cell.w,
    h: cell.h ?? 10,
    x: cell.x,
    y: cell.y,
  };
  const existing = r.fields.find((f) => f.id === id);
  if (existing) {
    if (
      existing.value !== (typeof value === "number" ? value : null) ||
      existing.description !==
        (typeof value === "string" ? value : undefined) ||
      existing.unit !== unit ||
      existing.conditions !== conditions
    ) {
      existing.conflict = true;
      r.ambiguities.push(
        parameter + " · conflicting readings · " + source.page + " " + snippet,
      );
    }
    return;
  }
  r.fields.push({
    id,
    model: r.model,
    parameter,
    label,
    unit,
    component,
    conditions,
    kind,
    source,
    status: "Extracted from uploaded document",
    ...(typeof value === "number"
      ? { value, normalized: normalize(unit, value) }
      : { value: null, description: value }),
  });
}
// Web specification prints use one labelled reading per line. Only the
// unqualified maximum shares the infosheet's no-adaptor operating point.
function fanPrint(r: RecordSet, row: Line) {
  const size = row.text.match(
    /^(Size \(Form factor\)|Dimensions without anti-vibration pads) (\d+)\s*[x×]\s*(\d+)\s*[x×]\s*(\d+)\s*mm/i,
  );
  const cell = row.cells.find((c) => /^\d/.test(c.text)) ?? row.cells[0];
  if (size) {
    ["Width", "Height", "Frame depth"].forEach((name, i) =>
      put(
        r,
        row,
        cell,
        name,
        +size[i + 2],
        "mm",
        "Geometric",
        "Housing",
        "Nominal dimensions",
        size[1],
      ),
    );
  }
  const maximum = "Maximum · without adaptor";
  const rules: [RegExp, string, string, string][] = [
    [
      /^(Speed range) \d+\s*[–−-]\s*(\d+)\s*rpm/i,
      "Rotational speed",
      "rpm",
      maximum,
    ],
    [
      /^(Rotational speed \(max\.?\)) (\d+)\s*rpm/i,
      "Rotational speed",
      "rpm",
      maximum,
    ],
    [
      /^(Airflow \(max\.?\)) (\d+(?:\.\d+)?)\s*m[³3]\/h/i,
      "Airflow",
      "m³/h",
      maximum,
    ],
    [
      /^(Acoustical noise \(max\.?\)) (\d+(?:\.\d+)?)\s*dB\(A\)/i,
      "Acoustic noise",
      "dB(A)",
      maximum,
    ],
    [
      /^(Static pressure \(max\.?\)) (\d+(?:\.\d+)?)\s*mm\s*H[₂2]O/i,
      "Static pressure",
      "mmH2O",
      maximum,
    ],
    [
      /^(Rated voltage) (\d+(?:\.\d+)?)\s*V$/i,
      "Rated voltage",
      "V",
      "Rated voltage",
    ],
    [
      /^(Input power \(max\.?\)) (\d+(?:\.\d+)?)\s*W\b/i,
      "Max input",
      "W",
      "Maximum input",
    ],
  ];
  for (const [pattern, name, unit, condition] of rules) {
    const m = row.text.match(pattern);
    if (m)
      put(
        r,
        row,
        cell,
        name,
        +m[2],
        unit,
        condition === maximum ? "Performance" : "Electrical",
        condition === maximum ? "Rotor" : "Motor",
        condition,
        m[1],
      );
  }
}
// Bind data to header positions, ignoring adjacent prose and graph ticks.
function columns(row: Line, headers: Cell[]) {
  const anchors = [...headers].sort((a, b) => a.x - b.x);
  return headers.map((h) => {
    const next = anchors[anchors.indexOf(h) + 1];
    const cells = row.cells.filter(
      (c) => c.x >= h.x - 4 && (!next || c.x < next.x - 4),
    );
    return { cell: cells[0], text: cells.map((c) => c.text).join(" ") };
  });
}
function tolerance(text: string) {
  const t = text.match(/(?:±|\+\s*\/\s*[–−-])\s*(\d+(?:\.\d+)?)\s*%/);
  return t ? " · ±" + t[1] + "%" : "";
}
function performance(
  r: RecordSet,
  row: Line,
  cell: Cell,
  label: string,
  value: string,
  basis: string,
  evidence: string,
  suffix = "",
) {
  const rules: [RegExp, RegExp, string, string][] = [
    [/rotational speed/i, /^(\d+)rpm$/i, "Rotational speed", "rpm"],
    [/airflow/i, /^([\d.]+)m[³3]\/h$/i, "Airflow", "m³/h"],
    [/acoustic(?:al)? noise/i, /^([\d.]+)dB\(A\)$/i, "Acoustic noise", "dB(A)"],
    [/static pressure/i, /^([\d.]+)mmH[₂2]O$/i, "Static pressure", "mmH2O"],
  ];
  for (const [key, pattern, name, unit] of rules) {
    const m = value.replace(/\s/g, "").match(pattern);
    if (key.test(label) && m)
      put(
        r,
        row,
        cell,
        name + suffix,
        +m[1],
        unit,
        "Performance",
        "Rotor",
        basis,
        label,
        evidence,
      );
  }
}
function fan(r: RecordSet, rows: Line[]) {
  const edition = rows.find((l) => /^(?:\w+ )?edition\s+\d/i.test(l.text));
  if (edition) r.version = edition.text;
  const note = rows.find((l) =>
    /specifications are obtained after/i.test(l.text),
  );
  const following = note && rows[rows.indexOf(note) + 1];
  const context = note
    ? [
        note.text,
        following?.page === note.page && /mounted$/i.test(note.text)
          ? following.text
          : "",
      ]
        .join(" ")
        .trim()
    : "";
  let general: Line | undefined,
    adapters: Cell[] | undefined,
    duty: Cell[] | undefined,
    curve: Cell[] | undefined;
  let page = 0;
  for (const row of rows) {
    if (page !== row.page) {
      page = row.page;
      general = adapters = duty = curve = undefined;
    }
    const text = row.text;
    if (/general performance specifications/i.test(text)) {
      general = row;
      continue;
    }
    if (/performance curve/i.test(text)) general = undefined;
    const headers = (...patterns: RegExp[]) =>
      patterns
        .map((p) => row.cells.find((c) => p.test(c.text)))
        .filter((c): c is Cell => !!c);
    const modes = headers(/^w\/o adapt[oe]r/i, /^with L\.?N\.?A/i);
    if (modes.length === 2) {
      adapters = modes;
      continue;
    }
    const pwm = headers(/^Duty cycle \(%\)/i, /^RPM$/i, /^Tolerance$/i);
    if (pwm.length === 3) {
      duty = pwm;
      continue;
    }
    const axes = headers(/^Airflow \[m[³3]\/h\]/i, /^Pressure \[mm H[₂2]O\]/i);
    if (axes.length === 2) {
      curve = axes;
      continue;
    }
    if (duty) {
      const [pct, speed, tol] = columns(row, duty);
      if (
        /^\d+$/.test(pct.text) &&
        +pct.text <= 100 &&
        /^(stop|\d+)$/i.test(speed.text) &&
        (tol.text === "0" || tolerance(tol.text))
      ) {
        put(
          r,
          row,
          speed.cell,
          "Speed at " + pct.text + "% PWM",
          speed.text === "stop" ? "stop" : +speed.text,
          speed.text === "stop" ? "" : "rpm",
          "Performance",
          "Rotor",
          "PWM duty cycle" + tolerance(tol.text),
          "RPM",
          duty.map((c) => c.text).join(" · ") + " / " + row.text,
        );
        continue;
      }
    }
    if (curve) {
      const [flow, pressure] = columns(row, curve);
      if ([flow, pressure].every((v) => /^\d+(?:\.\d+)?$/.test(v.text))) {
        put(
          r,
          row,
          pressure.cell,
          "Pressure at " + Number(flow.text) + " m³/h",
          +pressure.text,
          "mmH2O",
          "Performance",
          "Rotor",
          "Performance curve" + (note ? " · conditions p. " + note.page : ""),
          "Pressure",
          curve.map((c) => c.text).join(" · ") + " / " + text,
        );
        continue;
      }
    }
    if (general && row.cells.length > 1) {
      performance(
        r,
        row,
        row.cells[1],
        row.cells[0].text,
        row.cells
          .slice(1)
          .map((c) => c.text)
          .join(" "),
        "General performance" +
          tolerance(general.text) +
          (note ? " · conditions p. " + note.page : ""),
        general.text + " / " + text,
      );
    }
    fanPrint(r, row);
    for (const [i, c] of row.cells.entries()) {
      const segment = row.cells.slice(i + 1);
      if (!segment.length) continue;
      const label = c.text,
        value = segment.map((v) => v.text).join(" "),
        evidence = label + " " + value;
      const emit = (
        name: string,
        v: string | number,
        u: string,
        k: Kind,
        part: string,
        condition: string,
      ) =>
        put(
          r,
          row,
          segment[0],
          name,
          v,
          u,
          k,
          part,
          condition,
          label,
          evidence,
        );
      if (
        /^Dimensions(?:\s*\(?(?:with|without) (?:AVP\*?|anti-vibration pads)\)?)?$/i.test(
          label,
        )
      ) {
        const size = value.match(
          /^(\d+)\s*[x×]\s*(\d+)\s*[x×]\s*(\d+)\s*mm\b/i,
        );
        if (size) {
          const padded = /\bwith\b/i.test(label);
          ["Width", "Height", "Frame depth"].forEach((name, j) =>
            emit(
              name + (padded ? " with pads" : ""),
              +size[j + 1],
              "mm",
              "Geometric",
              "Housing",
              padded ? "With anti-vibration pads" : "Nominal dimensions",
            ),
          );
        }
      }
      const power = value.match(/^([\d.]+)\s*W\s*\/\s*([\d.]+)\s*V/i);
      if (power && /^Max\. input power/i.test(label)) {
        emit(
          "Max input",
          +power[1],
          "W",
          "Electrical",
          "Motor",
          "Maximum input",
        );
        emit("Voltage", +power[2], "V", "Electrical", "Motor", "Supply");
      }
      if (/^Bearing$/i.test(label))
        emit(
          "Bearing type",
          value,
          "",
          "Assembly",
          "Bearing",
          "Bearing designation",
        );
      if (/^Plastic type - (frame|impeller)$/i.test(label)) {
        const frame = /frame/i.test(label);
        emit(
          frame ? "Frame material" : "Impeller material",
          value,
          "",
          "Material",
          frame ? "Housing" : "Rotor",
          "Plastic type",
        );
      }
      if (
        /^Number of poles \/ slots \/ phases$/i.test(label) &&
        /^\d+\/\d+\/\d+$/.test(value)
      )
        emit(
          "Poles / slots / phases",
          value,
          "",
          "Assembly",
          "Motor",
          "Motor design",
        );
      if (/^Operating voltage$/i.test(label))
        emit(
          "Operating voltage range",
          value,
          "",
          "Electrical",
          "Motor",
          "Operating range",
        );
      const electric = value.match(/^([\d.]+)\s*([AVW])\b/);
      if (
        electric &&
        /^(Rated voltage|Starting voltage|Rated current|Rated power consumption)$/i.test(
          label,
        )
      )
        emit(
          label,
          +electric[1],
          electric[2],
          "Electrical",
          "Motor",
          label + (/\bDC\b/.test(value) ? " DC" : "") + tolerance(value),
        );
      if (adapters && /^Max\. /i.test(label)) {
        const start = Math.min(...adapters.map((a) => a.x)) - 4;
        for (const [j, col] of columns(row, adapters).entries()) {
          if (!col.cell) continue;
          performance(
            r,
            row,
            col.cell,
            label,
            col.text,
            "Maximum · " +
              (j ? "with L.N.A." : "without adaptor") +
              tolerance(evidence),
            adapters[j].text +
              " / " +
              row.cells
                .slice(i)
                .filter((t) => t.x < start)
                .map((t) => t.text)
                .join(" ") +
              " " +
              col.text,
            j ? " · L.N.A." : "",
          );
        }
      }
    }
  }
  // Store the test setup independently from its page locator.
  if (context)
    for (const f of r.fields) {
      if (f.kind === "Performance") f.testSetup = context;
    }
  if (note)
    put(
      r,
      note,
      note.cells[0],
      "Measurement conditions",
      context,
      "",
      "Performance",
      "Rotor",
      "Published test setup",
      "Measurement conditions",
      context,
    );
}
function pump(r: RecordSet, rows: Line[]) {
  for (const row of rows) {
    const model = row.cells.find((c) => c.text === r.model);
    if (!model) continue;
    const page = rows.filter((l) => l.page === row.page);
    const above = page.filter((l) => l.cells[0].y > model.y);
    const header = above
      .filter((l) => /TYPE.*POWER.*m[³3]\/h/i.test(l.text))
      .at(-1);
    const power = above
      .filter((l) => /Three-phase/i.test(l.text))
      .at(-1)
      ?.cells.find((c) => c.text === "kW");
    const basis = page.find((l) =>
      /HS\s*=\s*[\d.]+\s*m.*\d+\s*Hz/i.test(l.text),
    );
    if (header && power && basis && /P2/.test(header.text)) {
      const kw = nearest(row.cells, power, 9);
      const conditions = basis.text.slice(basis.text.indexOf("HS"));
      if (kw)
        put(
          r,
          row,
          kw,
          "Motor output",
          +kw.text,
          "kW",
          "Performance",
          "Motor",
          "P2 · three-phase · " + conditions,
          "POWER (P2)",
          header.text + " | " + row.text,
        );
      const cols = header.cells.filter(numeric);
      for (const [i, col] of cols.entries()) {
        const pitch = Math.abs(
          center(col) - center(cols[i + 1] ?? cols[i - 1] ?? col),
        );
        const head = nearest(row.cells, col, pitch * 0.43);
        if (head && page.some((l) => /meters|manometric head/i.test(l.text)))
          put(
            r,
            row,
            head,
            "Head at " + col.text + " m³/h",
            +head.text,
            "m",
            "Performance",
            "Volute",
            conditions + " · " + col.text + " m³/h",
            "H meters",
            header.text + " | " + row.text,
          );
      }
    }
    const dims = above.find((l) => /DN1 DN2 a f h1 h2/.test(l.text));
    const f = dims?.cells.find((c) => c.text === "f");
    if (f && page.some((l) => /DIMENSIONS mm/i.test(l.text))) {
      const adjacent = page
        .filter(
          (l) => l.cells.some((c) => /^F \d+\//.test(c.text)) && l !== row,
        )
        .map((l) => Math.abs(l.cells[0].y - model.y));
      const limit = Math.min(7, Math.min(...adjacent) * 0.61);
      const matches = page
        .filter((l) => Math.abs(l.cells[0].y - model.y) <= limit)
        .map((l) => nearest(l.cells, f, 8))
        .filter(Boolean);
      if (matches.length === 1)
        put(
          r,
          row,
          matches[0],
          "Overall length",
          +matches[0].text,
          "mm",
          "Geometric",
          "Motor",
          "Drawing f · inlet to rear",
          "f",
          r.model + " | " + dims!.text + " | f " + matches[0].text + " mm",
        );
    }
  }
  const base = r.model.replace(/ /g, "").replace(/[A-Z]+$/, "");
  for (const row of rows) {
    if (!row.cells.some((c) => c.text.split(/\s*-\s*/).includes(base)))
      continue;
    const seal = rows.find(
      (l) =>
        l.page === row.page &&
        Math.abs(l.cells[0].y - row.cells[0].y) < 7 &&
        /FN-\d+.*Ø/.test(l.text),
    );
    const type = seal?.cells.find((c) => /^FN-/.test(c.text)),
      seat = seal?.cells.find((c) => /^Ø\s*\d+ mm/.test(c.text));
    if (
      seal &&
      type &&
      seat &&
      rows.some((l) => l.page === row.page && /Seal Shaft/.test(l.text))
    ) {
      const snippet = row.text + " | " + type.text + " " + seat.text;
      put(
        r,
        seal,
        type,
        "Seal type",
        type.text,
        "",
        "Assembly",
        "Seal",
        "Mechanical seal",
        "Seal",
        snippet,
      );
      put(
        r,
        seal,
        seat,
        "Shaft diameter",
        parseFloat(seat.text.slice(1)),
        "mm",
        "Geometric",
        "Shaft",
        "At mechanical seal",
        "Shaft",
        snippet,
      );
    }
  }
}
function vehicle(r: RecordSet, rows: Line[]) {
  for (const [i, row] of rows.entries()) {
    const s = row.text;
    const capacity = s.match(
      /Performance battery plus (?:with|now has a gross capacity of) ([\d.]+) kWh/i,
    );
    if (capacity)
      put(
        r,
        row,
        row.cells.at(-1)!,
        "Battery capacity",
        +capacity[1],
        "kWh",
        "Performance",
        "Battery",
        "Performance Battery Plus · listed capacity",
        "Performance Battery Plus",
      );
    const output =
      s.match(/Overboost power up to (\d+) kW/i) ??
      (/Turbo S.*Launch Control/.test(rows[i - 1]?.text)
        ? s.match(/system output of the top model to (\d+) kW/)
        : null);
    if (output)
      put(
        r,
        row,
        row.cells.at(-1)!,
        "Launch output",
        +output[1],
        "kW",
        "Performance",
        "Electric drive",
        "Turbo S · Launch Control",
        "System output",
        rows
          .slice(Math.max(0, i - 1), i + 2)
          .map((l) => l.text)
          .join(" "),
      );
    const dc = s.match(/charged at up to (\d+) kW/);
    if (dc)
      put(
        r,
        row,
        row.cells[0],
        "Peak DC",
        +dc[1],
        "kW",
        "Performance",
        "Power electronics",
        "Family peak · DC",
      );
  }
}
const measures =
  /^(?:(nominal|rated|measured|max(?:imum)?|min(?:imum)?|operating)\s+)?(power(?: output)?|voltage|current|capacity|length|width|height|depth|speed|diameter|weight|temperature|pressure|efficiency|torque|flow rate|mass|frequency|material)\s*[:=]?\s+(.+)$/i;
function generic(r: RecordSet, rows: Line[]) {
  for (const [index, row] of rows.entries()) {
    // A change notice may align its values beneath named columns.
    const header =
      r.phase &&
      rows
        .slice(0, index)
        .reverse()
        .find(
          (line) =>
            line.page === row.page &&
            line.cells.some((c) => /^(previous|old)$/i.test(c.text)) &&
            line.cells.some((c) => /^(updated|new)$/i.test(c.text)),
        );
    if (header) {
      const title = header.cells.find((c) =>
        (r.phase === "Previous"
          ? /^(previous|old)$/i
          : /^(updated|new)$/i
        ).test(c.text),
      )!;
      const value = row.cells
        .slice(1)
        .filter(
          (c) => Math.abs(center(c) - center(title)) < Math.max(title.w, 24),
        );
      if (
        value.length === 1 &&
        row.cells.length === 3 &&
        /^[-0-9]/.test(value[0].text)
      ) {
        const before = r.fields.length;
        const local = { ...r, phase: "" };
        generic(local, [
          { ...row, text: row.cells[0].text + ": " + value[0].text },
        ]);
        const evidence = r.fields[before]?.source;
        if (evidence) {
          evidence.text = header.text + " | " + row.text;
          evidence.x = value[0].x;
          evidence.y = value[0].y;
        }
        continue;
      }
    }
    const presence = row.text.match(/^(Added|Removed) component\s*:\s*(.+)$/i);
    if (presence && r.phase) {
      const added = presence[1].toLowerCase() === "added";
      if (added === (r.phase === "Updated"))
        put(
          r,
          row,
          row.cells[0],
          presence[2],
          "Present",
          "",
          added ? "Added" : "Removed",
          "Product",
          "Explicit notice",
        );
      continue;
    }
    const m = row.text.match(measures);
    if (!m) continue;
    const label = m[2].toLowerCase(),
      qualifier = m[1]?.toLowerCase() ?? "";
    const sides = m[3]
      .replace(/^(?:previous|old)\s*:?\s*/i, "")
      .split(/\s*(?:→|->|\bto\b|(?:new|updated)\s*:)\s*/i);
    if (sides.length !== (r.phase ? 2 : 1)) continue;
    const raw = sides[r.phase === "Updated" ? 1 : 0].trim();
    const name = (qualifier + " " + label).trim();
    if (label === "material") {
      put(
        r,
        row,
        row.cells[0],
        name,
        raw,
        "",
        "Material",
        "Product",
        "As specified",
        m[2],
      );
      continue;
    }
    const qty = raw.match(
      /^(-?\d+(?:\.\d+)?)\s*(kWh|Wh|kW|W|mA|A|V|mm|cm|m|rpm|kg|g|Hz|bar|Pa|°C|%|Nm|m³\/h)(\s*(?:±|@|at\b|\().*)?$/,
    );
    if (!qty) continue;
    const kind = /length|width|height|depth|diameter/.test(label)
      ? "Geometric"
      : /voltage|current|frequency/.test(label)
        ? "Electrical"
        : /torque|mass|weight/.test(label)
          ? "Mechanical"
          : /power|speed|efficiency|capacity|flow/.test(label)
            ? "Performance"
            : "Other";
    put(
      r,
      row,
      row.cells[0],
      name,
      +qty[1],
      qty[2],
      kind,
      "Product",
      (qualifier || "As listed") + (qty[3] ?? ""),
      m[2],
    );
  }
}
export function analyze(pages: Cell[][], file: string, url: string) {
  const rows = layout(pages),
    text = rows
      .filter((l) => !l.cells.some((c) => c.ocr))
      .map((l) => l.text)
      .join("\n");
  const revision =
    text.match(
      /^(?:Document )?(?:Version|Revision|Rev\.?)\s*[:#]?\s*([\w.-]+)/im,
    )?.[1] ?? "";
  const ecn = /engineering change notice|^ECN\b/im.test(text);
  const type = ecn
    ? "Engineering change notice"
    : /technical data|datasheet/i.test(text)
      ? "Technical datasheet"
      : /specification|infosheet/i.test(text)
        ? "Product specification sheet"
        : "Uncertain document";
  const records: RecordSet[] = [];
  function add(
    asset: string,
    maker: string,
    category: string,
    family: string,
    model: string,
    docType = type,
    version = revision,
  ) {
    const r: RecordSet = {
      asset,
      maker,
      category,
      family,
      model,
      file,
      url,
      type: docType,
      version,
      fields: [],
      ambiguities: [],
    };
    records.push(r);
    return r;
  }
  const fans = Array.from(
    new Set(
      Array.from(
        text.matchAll(/\bNF-A12x(?:15|25)\s+PWM\b(?!\s+chromax)/gi),
        (m) => m[0].replace(/\s+/g, " "),
      ),
    ),
  );
  const pumpModels = ["F 40/160A", "F 50/200A"].filter((name) =>
    rows.some((l) => l.cells.some((c) => c.text === name)),
  );
  if (
    !ecn &&
    fans.length === 1 &&
    /noctua/i.test(text) &&
    /specifications?\b/i.test(text) &&
    !/^Manufacturer:\s*(?!.*noctua).+$/im.test(text)
  )
    fan(add("noctua", "Noctua", "Fan", "NF-A12", fans[0]), rows);
  if (
    !ecn &&
    /centrifugal pumps/i.test(text) &&
    /EN\s*733/i.test(text) &&
    /P2/.test(text)
  ) {
    for (const model of pumpModels) {
      const r = add(
        "pump",
        /pedrollo/i.test(text) ? "Pedrollo" : "Pedrollo (model match)",
        "Centrifugal pump",
        "F",
        model,
        "Multi-model technical catalogue",
      );
      pump(r, rows);
    }
  }
  if (!ecn && /Taycan Turbo S/i.test(text) && /Porsche/i.test(text)) {
    const release = text.match(/\d{2}\/\d{2}\/\d{4} Porsche/)?.[0];
    if (release || /^Technical data\s+Taycan Turbo S/im.test(text)) {
      const r = add(
        "taycan",
        "Porsche",
        "Automotive",
        "Taycan",
        release ? "Turbo S · " + release.slice(6, 10) : "Turbo S · data",
        release ? "Manufacturer release" : type,
        release?.slice(0, 10) ?? revision,
      );
      vehicle(r, rows);
    }
  }
  if (!ecn && /LONGi/i.test(text) && /LR7-72HYD/i.test(text)) solar(rows, add);
  if (records.some((r) => r.fields.length))
    return records.filter((r) => r.fields.length);
  // A family mention can be incidental. Do not assign a mesh from a keyword alone.
  records.length = 0;
  const maker = text.match(/^(?:Manufacturer|Brand)\s*:\s*(.+)$/im)?.[1] ?? "";
  const model =
    text.match(/^(?:Product model|Model|Part number)\s*:\s*(.+)$/im)?.[1] ?? "";
  const category =
    text.match(/^(?:Category|Product type)\s*:\s*(.+)$/im)?.[1] ?? "";
  if (!ecn)
    return independent(
      rows,
      add("", maker, category, "", model || "Unidentified product"),
    );
  for (const phase of ecn ? ["Previous", "Updated"] : [""]) {
    const r = add("", maker, category, "", model || "Unidentified product");
    r.phase = phase;
    generic(r, rows);
  }
  if (ecn && !records.some((r) => r.fields.length))
    return records.slice(0, 1).map((r) => ({
      ...r,
      phase: "",
      ambiguities: ["No explicit value pair recognized."],
    }));
  return records.filter((r) => r.fields.length || model || ecn);
}

export function compatible(a: RecordSet, b: RecordSet) {
  if (a === b) return false;
  if (a.phase || b.phase)
    return a.url === b.url && a.phase === "Previous" && b.phase === "Updated";
  if (a.asset) return a.asset === b.asset && a.model !== b.model;
  return !b.asset && matches(a, b);
}
export function uploaded(a: RecordSet, b?: RecordSet): Product {
  if (b && !compatible(a, b) && !(a.bundle && b.bundle))
    throw Error("Incompatible selection");
  const asset = products.find((p) => p.id === a.asset);
  const first = a.fields.map((f) => ({ ...f })),
    second = b?.fields.map((f) => ({ ...f })) ?? [];
  for (const group of [first, second]) {
    for (const f of group) {
      if (f.conflict) continue;
      if (
        a.asset === "noctua" &&
        f.parameter === "Frame depth" &&
        f.value &&
        f.value >= 10 &&
        f.value <= 30
      )
        f.geometry = "Frame depth";
      if (
        a.asset === "pump" &&
        ((f.parameter === "Overall length" &&
          f.value &&
          f.value >= 400 &&
          f.value <= 850) ||
          (f.parameter === "Shaft diameter" &&
            f.value &&
            f.value >= 20 &&
            f.value <= 40))
      )
        f.geometry = "Drawing";
    }
  }
  const all =
    b && a.bundle && !compatible(a, b)
      ? [...pairFields(first, []), ...pairFields([], second)].map((r, i) => ({
          ...r,
          id: r.id + i,
          documented: false,
          change: "Unpaired evidence",
          absolute: null,
          percentage: null,
        }))
      : pairFields(first, second);
  // Keep paired readings together even when rating definitions preclude arithmetic.
  const rank = (v: (typeof all)[number]) =>
    v.documented
      ? 0
      : v.before && v.after
        ? v.change === "Not comparable"
          ? 1
          : 2
        : 3;
  const rows = all.sort((x, y) => rank(x) - rank(y));
  const relationship = !b
    ? "Single document"
    : a.bundle
      ? "Configuration comparison"
      : a.phase
        ? "Revision comparison"
        : a.asset === "taycan"
          ? "Document comparison"
          : "Variant comparison";

  return {
    id: asset?.id ?? "document",
    name:
      asset?.name ??
      ([
        a.maker,
        b && a.family && b.family && a.family !== b.family
          ? a.family + " / " + b.family
          : a.family ||
            (!a.phase && a.model !== "Unidentified product" ? a.model : ""),
        a.category,
      ]
        .filter(Boolean)
        .join(" · ") ||
        a.title ||
        "Technical document"),
    category: a.category,
    subtitle: a.type,
    alias: asset?.alias ?? /^$/,
    maker: asset?.maker ?? /^$/,
    parts: asset?.parts ?? {
      Product: {
        parent: "Document",
        purpose: "Extracted specifications",
        geometry: "Illustrative",
      },
    },
    rows,
    labels: b ? [a.phase || a.model, b.phase || b.model] : [a.model],
    term: a.phase ? "Change" : "Difference",
    relationship,
    verification: "Unverified",
    references: [],
    url: "",
    conditions: [a, ...(b ? [b] : [])]
      .map((r) =>
        [r.file, r.model, r.version, ...r.ambiguities]
          .filter(Boolean)
          .join(" · "),
      )
      .join(" / "),
    layouts: [
      "Model",
      "Side by side",
      "Overlay",
      "Reveal",
      "Changes only",
      "Performance",
    ].filter((m) => m === "Model" || rows.some((r) => r.methods.includes(m))),
  };
}

function solar(
  rows: Line[],
  add: (
    asset: string,
    maker: string,
    category: string,
    family: string,
    model: string,
    type: string,
  ) => RecordSet,
) {
  for (const [index, row] of rows.entries()) {
    const models = row.cells.filter((c) => /^LR7-72HYD-\d{3}M$/.test(c.text));
    const header = rows[index + 1],
      note = rows[index - 1];
    if (
      !models.length ||
      header?.page !== row.page ||
      !note?.text.includes("Electrical Characteristics") ||
      !header.text.includes("STC")
    )
      continue;
    for (const m of models) {
      const stc = header.cells.find(
        (c) => c.text === "STC" && center(c) >= m.x && center(c) < m.x + m.w,
      );
      if (!stc) continue;
      const r = add(
        "longi",
        "LONGi",
        "Photovoltaic module",
        "LR7-72HYD",
        m.text,
        "Multi-model technical catalogue",
      );
      for (const l of rows.slice(index + 2, index + 8)) {
        if (l.page !== row.page) break;
        const label = l.cells[0].text;
        const code = label.match(/\((Pmax|Voc|Isc|Vmp|Imp)\/(W|A|V)\)/);
        const efficiency = /Module Efficiency\(%\)/.test(label);
        if (!code && !efficiency) continue;
        const value = nearest(l.cells, efficiency ? m : stc, 8);
        if (!value) continue;
        const param = label.split("(")[0].trim();
        const condition = efficiency
          ? "Module rating"
          : note.text
              .split("NOCT")[0]
              .replace("Electrical Characteristics", "")
              .trim()
              .replace(/W\/m\s*2?\s+(?=\d+℃)/, "W/m² ")
              .replace("℃", " °C") +
            (code?.[1] === "Pmax"
              ? " · " + (note.text.match(/Test uncertainty.*/)?.[0] ?? "")
              : "");
        put(
          r,
          l,
          value,
          param,
          +value.text,
          code?.[2] ?? "%",
          efficiency || code?.[1] === "Pmax" ? "Performance" : "Electrical",
          "Cells",
          condition,
          label,
          m.text +
            " | " +
            (efficiency ? "" : stc.text + " | ") +
            label +
            " " +
            value.text,
        );
      }
    }
  }
}
