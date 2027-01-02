// © 2027 Farah Zainab. Content signals only. No product registry.
import { put, type Cell, type Line, type RecordSet } from "./intelligence";
import {
  identifyContent,
  catalogue,
  quarantine,
  parseRating,
  validRating,
} from "./evidence";
import { normalize, type Field } from "./domain";
export type Sheet = {
  image?: boolean;
  page: number;
  file: string;
  url: string;
  label: string;
  score: number;
  ocr?: boolean;
};
const units =
  "m³/h|m3/h|m3/min|l/min|CFM|dB\\(A\\)|dB-A|rpm|R\\.P\\.M\\.|kWh|Wh|kW|mW|W|mA|A|VDC|VAC|mV|V|mm²|mm|cm|m|kg|g|Hz|kHz|MHz|bar|kPa|Pa|°C|%|Nm|N|Ohm|Ω|µF|ms|h|s";
const scalar = new RegExp(
  "^([+-]?\\d+(?:\\.\\d+)?)\\s*(" + units + ")(?=$|\\s|@)(.*)$",
  "i",
);
const named =
  /^(?:manufacturer|brand|category|model|description|product name|product type|part number|date|revision|version)\b/i;
const code =
  /^(?=[A-Z0-9._/-]*\d)(?=[A-Z0-9._/-]*[A-Z])[A-Z0-9][A-Z0-9._/-]{2,44}$/i;
const clean = (s: string) =>
  s
    .replace(/[|{}!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
function category(s: string) {
  for (const [re, name] of [
    [/\b(?:axial(?: flow)?|dc|ac|cooling) fans?\b/i, "Cooling fan"],
    [/\b(?:ev charging|wall connector|evse)/i, "EV charging"],
    [
      /\b(?:solar (?:panel|module)|photovoltaic|pv module|(?:mono|poly)crystalline panels?)/i,
      "Solar module",
    ],
    [/\b(?:centrifugal|submersible|water|circulator) pumps?\b/i, "Pump"],
    [/\bpower suppl(?:y|ies)/i, "Power supply"],
    [
      /\b(?:stepper|stepping|induction|gear|brushless|dc) motors?|gearmotors?\b/i,
      "Motor",
    ],
  ] as const)
    if (re.test(s)) return name;
  return "";
}
function kind(label: string, unit: string): Field["kind"] {
  if (/packaging|shipping/i.test(label)) return "Other";
  if (/length|width|height|depth|diameter|dimensions|spacing/i.test(label))
    return "Geometric";
  if (/material|insulation type/i.test(label)) return "Material";
  if (
    /voltage|current|frequency|electri|power input|input power|connector|capacitance/i.test(
      label,
    ) ||
    /^(VDC|VAC|A|V|mA|Hz)$/.test(unit)
  )
    return "Electrical";
  if (
    /speed|pressure|flow|noise|power|efficiency|capacity|head|torque/i.test(
      label,
    )
  )
    return "Performance";
  if (/weight|mass|bearing|shaft/i.test(label)) return "Mechanical";
  return "Other";
}
function collect(
  r: RecordSet,
  row: Line,
  label: string,
  raw: string,
  cell: Cell,
  snippet = row.text,
) {
  label = clean(label)
    .replace(/[:.]+$/, "")
    .trim();
  raw = clean(raw);
  if (cell.ocr) {
    if (
      !/^(?:insulation type)$/i.test(label) ||
      !/^UL:\s*CLASS [A-Z]$/i.test(raw)
    ) {
      if (!validRating(label, raw)) {
        if (kind(label, "") !== "Other" || /insulation/i.test(label))
          quarantine(r, row, "Check label, number and unit");
        return;
      }
    }
  }
  if (
    /^(?:[A-Z]\d+ |[A-Z] [A-Z]{1,3}$)|^one cycle$/i.test(label) ||
    /[a-z]\d{3}\w+ .* /i.test(raw)
  )
    return;
  if (
    !/^[a-zA-Z][^:;=]{1,48}$/.test(label) ||
    named.test(label) ||
    /\b(address|telephone|copyright)\b|, (it|this|they)\b|^up to$|^recommended power .* at$/i.test(
      label,
    ) ||
    /^(resets?|allows?|disables?|enables?)\s/i.test(raw) ||
    !raw ||
    raw.length > 115 ||
    /\b(?:tel|fax|page|note|www|part no|issue|figure|sample|customer)\b/i.test(
      label,
    )
  )
    return;
  if (
    /^(?:at|products?|the |outputs? are |January|February|March|April|May|June|July|August|September|October|November|December)\b/i.test(
      label,
    ) ||
    /©|www\.|\(units|\bitems? #/i.test(snippet) ||
    /\b(?:poly|mono)crystalline$/i.test(label)
  )
    return;
  if (
    /^[A-Z]{1,3}$/.test(label) ||
    /[–—η]$/.test(label) ||
    /^protection$/i.test(label) ||
    /\d{3}.*\d{3}/.test(label)
  )
    return;
  const id = label
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\bmax\./, "maximum")
    .replace(/\bmin\./, "minimum")
    .replace(/\btyp\./, "typical")
    .replace("air flow", "airflow");
  if (
    !cell.ocr &&
    /^(?:[+-]?\d+[.,]?\d*\s*(?:~|–|-)\s*\d|.*\((?:MAX|MIN)\.)/i.test(raw) &&
    /voltage|current|pressure|flow|power/i.test(label) &&
    !validRating(label, raw)
  ) {
    quarantine(r, row, "Check range and unit");
    return;
  }
  const match = raw.match(scalar);
  const range =
    /^[±<>+–-]?\s*\d[\d.]*\s*(?:[a-z°%]+\s+)?(?:[~–×x-]|to |and |±)/i.test(raw);
  const complex = range || /\((?:max|min)\./i.test(raw);
  const explicit =
    /material|insulation type|protection (category|class)|connector type|bearing|housing|cooling method|winding|finish|dimensions/i.test(
      label,
    );
  const labeled =
    /^.{2,48}\s*[:=]/.test(snippet) &&
    /^[A-Za-z][\w ./+-]{0,47}$/.test(raw) &&
    !cell.ocr &&
    !!(r.category || r.title || r.model !== "Unidentified product");
  if (
    !match &&
    !explicit &&
    !labeled &&
    !(
      complex &&
      /(?:\d|\))\s*(?:m3\/min|[a-zA-Z°%]+|mm²)(?:$|\s|[./-])/i.test(raw)
    )
  )
    return;
  if (
    match &&
    match[3].trim() &&
    !/^(?:@|at\b|\(|±|\/|,|DC\b|AC\b|per\b|[-–]|to\b)/i.test(match[3].trim())
  )
    return;
  const numeric = match && !complex;
  const unit = numeric ? match[2] : "";
  const k = kind(label, unit)!;
  const condition =
    [
      /packaging|shipping/i.test(label)
        ? "Packaging"
        : label
            .match(
              /\b(?:nominal|rated|maximum|minimum|typical|measured|up to)\b/i,
            )?.[0]
            ?.toLowerCase(),
      numeric ? match[3].trim() : "",
      cell.ocr ? "OCR · verify against page" : "",
    ]
      .filter(Boolean)
      .join(" · ") || "As printed";
  const n = r.fields.length;
  put(
    r,
    row,
    cell,
    id,
    numeric ? Number(match[1]) : raw,
    unit,
    k,
    k,
    condition,
    label,
    snippet,
  );
  const field = r.fields[n];
  if (field?.source) {
    field.original = raw;
    const parsed = parseRating(label, raw);
    if (parsed) field.rating = parsed;
    field.validation = cell.ocr ? "Provisional OCR" : "Parsed";
    if (cell.ocr) {
      field.source.method = "Local OCR";
      field.source.text =
        row.text +
        (snippet.includes(" / ") ? " / " + snippet.split(" / ").at(-1) : "");
    }
  }
}
function columns(rows: Line[], base: RecordSet) {
  for (const [i, h] of rows.entries()) {
    if (h.cells.some((c) => c.ocr)) continue;
    if (!/^(?:model|type|part number|variant)s?\s*:?$/i.test(h.cells[0].text))
      continue;
    const anchors: Cell[] = [];
    for (const c of h.cells.slice(1)) {
      if (/^[-./]/.test(c.text) && anchors.length)
        anchors[anchors.length - 1].text += c.text;
      else anchors.push({ ...c });
    }
    if (
      anchors.length < 2 ||
      !anchors.every((c) => code.test(c.text)) ||
      new Set(anchors.map((c) => c.text)).size !== anchors.length
    )
      continue;
    const records = anchors.map((c) => ({
      ...base,
      facts: [...(base.facts ?? [])],
      fields: [] as Field[],
      ambiguities: [] as string[],
      model: c.text,
      type: "Technical catalogue",
      identity: [...(base.identity ?? []), "p. " + h.page + " · " + h.text],
    }));
    for (const record of records)
      catalogue(
        record,
        rows,
        h,
        anchors.map((a) => a.text),
      );
    for (const row of rows.slice(i + 1)) {
      if (row.page !== h.page || /^model\b/i.test(row.text)) break;
      const values = anchors.map((a) =>
        row.cells.find((c) => Math.abs(c.x - a.x) < 4),
      );
      const label = row.cells
        .filter((c) => c.x < anchors[0].x - 5 && !/^Note/i.test(c.text))
        .at(-1)?.text;
      if (
        !label ||
        values.some((c) => !c) ||
        new Set(values).size !== anchors.length
      )
        continue;
      if (
        row.cells.filter((c) => c.x >= anchors[0].x - 4).length !==
        anchors.length
      )
        continue;
      values.forEach((v, j) => {
        if (!v) return;
        if (
          /voltage|current|power|efficiency/i.test(label) &&
          !validRating(label, v.text.trim())
        )
          return;
        collect(records[j], row, label, v.text, v, h.text + " / " + row.text);
      });
    }
    if (records.some((r) => r.fields.length)) {
      for (const r of records) for (const f of r.fields) f.testSetup = r.setup;
      // Only a single series-wide L/W/H row corroborated by a dimensioned
      // mechanical page. Never assign a drawing coordinate by numeric coincidence.
      const dims = rows.filter(
        (line) =>
          line.page === h.page && /^(?:OTHERS )?DIMENSIONS? /i.test(line.text),
      );
      const line = dims[0],
        cell = line?.cells.at(-1);
      const tuple = cell?.text.match(
        /^(\d+(?:\.\d+)?)\s*[*×x]\s*(\d+(?:\.\d+)?)\s*[*×x]\s*(\d+(?:\.\d+)?)\s*mm\s*\(L[*×x]W[*×x]H\)$/i,
      );
      const drawings = rows.filter(
        (v) =>
          /mechanical specification|dimensional drawing/i.test(v.text) &&
          /unit\s*:\s*mm/i.test(v.text) &&
          !v.cells.some((c) => c.ocr),
      );
      if (
        dims.length === 1 &&
        cell &&
        tuple &&
        !line.cells.some((c) => c.ocr) &&
        /^(?:OTHERS )?DIMENSIONS?$/i.test(
          line.cells
            .slice(0, -1)
            .map((c) => c.text)
            .join(" "),
        ) &&
        Math.abs(cell.x - anchors[0].x) < 4 &&
        cell.w > anchors[1].x - cell.x &&
        drawings.length === 1 &&
        tuple
          .slice(1)
          .every(
            (n) =>
              +n > 0 &&
              rows.some(
                (v) =>
                  v.page === drawings[0].page &&
                  v.cells.some((c) => !c.ocr && c.text === n),
              ),
          )
      ) {
        for (const record of records)
          ["Length", "Width", "Height"].forEach((axis, k) => {
            put(
              record,
              line,
              cell,
              axis,
              +tuple[k + 1],
              "mm",
              "Geometric",
              "Geometric",
              "Catalogue envelope (L × W × H)",
              axis,
              line.text + " / p. " + drawings[0].page + " " + drawings[0].text,
            );
          });
      }
      return records;
    }
  }
  return [];
}
export function independent(rows: Line[], r: RecordSet) {
  const evidence: string[] = (r.identity = []);
  if (!/^(?:[A-Z]|[A-Z]?\d[\w.-]*)$/.test(r.version)) r.version = "";
  const remember = (l: Line) => {
    const s = "p. " + l.page + " · " + l.text;
    if (!evidence.includes(s)) evidence.push(s);
  };
  const candidates = new Set<string>();
  if (r.model !== "Unidentified product") candidates.add(r.model);
  for (const l of rows) {
    if (l.cells[0].ocr) continue;
    const text = l.text.trim().normalize("NFKC").replace(/−/g, "-");
    const company = text.match(
      /^([\w &'.,()-]{3,55}\s(?:INC\.?|LTD\.?|B\.V\.|GmbH|Corporation|LLC|Limited))(?=\s*\||$)/i,
    );
    const copyright = text.match(
      /©\s*(?:\d{4}\s*)?([A-Za-z &-]{2,36} (?:Corporation|Ltd\.?|GmbH))\b/i,
    );
    if (!r.maker && copyright) {
      r.maker = copyright[1];
      remember(l);
    }
    if (!r.maker && company) {
      r.maker = company[1];
      remember(l);
    }
    if (/^(manufacturer|brand|category|product type)\s*:/i.test(text))
      remember(l);
    const m = text.match(
      /^(?:[\w-]+\s+)?(?:model|part|product|item|SKU|type)\s*(?:no\.?|number|code|#|id)?\s*[:=]?\s+([\w./-]+)(?=\s+(?:rev\b|revision)|$)/i,
    );
    if (m && code.test(m[1])) {
      candidates.add(m[1]);
      remember(l);
    }
    const rev = text.match(
      /\b(?:rev\.?|revision|version)\b\.?\s*[:#]?\s+([\w.-]+)/i,
    );
    if (rev && !r.version && /^(?:[A-Z]|[A-Z]?\d[\w.-]*)$/.test(rev[1])) {
      r.version = rev[1];
      remember(l);
    }
    if (
      /^(?:sample issue |publication |issue )?date\s*:?\s*.*\d{4}/i.test(text)
    ) {
      r.date = text;
      remember(l);
    }
    const words = l.cells
      .map((c) =>
        c.text.replace(/^(?:[A-Z] ){1,}[A-Z]$/, (s) => s.replaceAll(" ", "")),
      )
      .join(" ");
    const desc = words.match(
      /^(?:Description|Product name)\s*:?\s+(.{2,65})$/i,
    );
    if (desc && !r.title) {
      r.title = desc[1];
      remember(l);
    }
    const cat = l.page === 1 && !/^\d+\s/.test(words) ? category(words) : "";
    if (
      cat &&
      !r.category &&
      words.length < 100 &&
      !/^(?:note|warning)\b/i.test(words)
    ) {
      r.category = cat;
      remember(l);
      if (!r.title) r.title = desc?.[1] || words.split(/\s+[–—]\s+/)[0];
    }
    if (
      r.title &&
      l.cells.some((c) => c.text === r.title) &&
      code.test(l.cells.at(-1)!.text) &&
      l.cells.length > 1
    ) {
      candidates.add(l.cells.at(-1)!.text);
      remember(l);
    }
  }
  identifyContent(rows, r, candidates);
  if (candidates.size === 1) r.model = [...candidates][0];
  if (candidates.size > 1) {
    r.model = "Unidentified product";
    r.ambiguities.push("Confirmation required · " + [...candidates].join(", "));
  }
  const table = columns(rows, r);
  if (table.length) return table;
  if (candidates.size > 1)
    r.ambiguities.push(
      "Values below are document-level only. Check which model each reading belongs to.",
    );
  const test = rows.find((l) =>
    /tests? (?:are|were) (?:carried out|performed|conducted)/i.test(l.text),
  );
  if (test) {
    r.setup = test.text;
    remember(test);
    if (/and$/.test(test.text)) {
      const rest = rows
        .slice(rows.indexOf(test) + 1, rows.indexOf(test) + 3)
        .filter((l) => l.page === test.page);
      const next = rest.find((l) => l.text.length > 1);
      if (next) {
        const tail = next.text.replace(
          /(\d)\s*C,/g,
          rest[0].text === "o" ? "$1°C," : "$1 C,",
        );
        r.setup += " " + tail;
        evidence.push("p. " + next.page + " · " + tail);
      }
    }
  }
  for (const l of rows) {
    if (l.cells.some((c) => c.identityOnly)) continue;
    if (
      l.cells[0].ocr &&
      /^(?:[\w-]+ )?(?:model|part no|rev|description)\b/i.test(l.text)
    )
      continue;
    const s = clean(l.text);
    if (l.cells[0].ocr && /\baxial flow fan\b/i.test(s)) {
      r.category = "Axial cooling fan";
      remember(l);
    }
    if (
      /^\w+ \d+ - \d+[A-Z]/.test(s) ||
      !s ||
      s.length > 165 ||
      /^(?:[A-Z]{1,4}\d?\s+){1,2}\d+\s*-\s*\d+[A-Z]/.test(s)
    )
      continue;
    const chunks = l.text.split(/[•●]/).map(clean).filter(Boolean);
    for (const t of chunks) {
      if (/^(?:insulation type|connector type)\b/i.test(t)) {
        const [, key, val] =
          t.match(/^(insulation type|connector type)\s*:?\s+(.+)$/i) ?? [];
        if (key) collect(r, l, key, val, l.cells.at(-1)!, t);
        continue;
      }
      const q = t.match(
        /^([a-zA-Z][^:;=]{1,48}?)(?:\s*[:=]\s*|\s+)([±+<>-]?\s*\d.*)$/,
      );
      if (q) {
        if (r.category && category(t) && !t.includes(":")) continue;
        if (/^[a-zA-Z]+ \d+\s*-\s*\d+[A-Z]/.test(t)) continue;
        const next = rows[rows.indexOf(l) + 1];
        const extra =
          next?.page === l.page && /^\(AT /i.test(clean(next.text))
            ? clean(next.text)
            : "";
        const n = r.fields.length;
        collect(
          r,
          l,
          q[1],
          q[2],
          l.cells.find((c) => c.text.includes(q[2])) ?? l.cells[0],
          t + (extra ? " / " + extra : ""),
        );
        if (extra && r.fields[n])
          r.fields[n].conditions += " · " + extra.split(")")[0] + ")";
      } else if (l.cells.length === 2 && !l.cells[0].ocr)
        collect(r, l, l.cells[0].text, l.cells[1].text, l.cells[1]);
      else if (t.includes(":"))
        collect(
          r,
          l,
          t.split(":")[0],
          t.split(":").slice(1).join(":"),
          l.cells[0],
        );
    }
  }
  if (r.fields.length && r.type === "Uncertain document")
    r.type = "Technical document";
  if (r.setup) for (const f of r.fields) f.testSetup = r.setup;
  if (
    !r.fields.length &&
    !candidates.size &&
    !r.category &&
    !r.title &&
    !rows.some((l) =>
      /^(?:technical drawing|assembly diagram|engineering drawing|product specifications?|datasheet)$/i.test(
        l.text,
      ),
    )
  )
    return [];
  return [r];
}
export function consolidate(records: RecordSet[]) {
  const out: RecordSet[] = [];
  for (const r of records) {
    const a = out.find(
      (x) =>
        !r.phase &&
        !r.asset &&
        r.maker &&
        r.model !== "Unidentified product" &&
        x.maker === r.maker &&
        x.model === r.model &&
        x.category === r.category &&
        x.version === r.version &&
        x.date === r.date,
    );
    if (!a) {
      out.push({
        ...r,
        fields: r.fields.map((f) => ({ ...f })),
        ambiguities: [...r.ambiguities],
        sheets: [...(r.sheets ?? [])],
      });
      continue;
    }
    a.facts = [...(a.facts ?? []), ...(r.facts ?? [])];
    a.review = [...(a.review ?? []), ...(r.review ?? [])];
    a.sheets!.push(...(r.sheets ?? []));
    a.identity = [...(a.identity ?? []), ...(r.identity ?? [])];
    a.ambiguities.push(...r.ambiguities);
    a.file += " + " + r.file;
    for (const f of r.fields) {
      const prev = a.fields.find((v) => v.id === f.id);
      if (!prev) {
        a.fields.push({ ...f });
        continue;
      }
      const different =
        prev.value !== f.value ||
        prev.unit !== f.unit ||
        prev.description !== f.description ||
        prev.conditions !== f.conditions ||
        prev.testSetup !== f.testSetup;
      if (different) {
        prev.conflict = true;
        a.ambiguities.push(f.parameter + " · differing evidence in " + r.file);
      }
      a.fields.push({
        ...f,
        id: f.id + "@" + a.fields.length,
        conflict: different,
      });
    }
  }
  return out;
}
export function matches(a: RecordSet, b: RecordSet) {
  return (
    (a.maker === b.maker ||
      a.fields.filter((x) =>
        b.fields.some((y) => x.id === y.id && x.unit && x.unit === y.unit),
      ).length >= 2) &&
    !!a.category &&
    a.category.toLowerCase() === b.category.toLowerCase() &&
    a.model !== b.model &&
    ![a, b].some((r) => r.model === "Unidentified product") &&
    a.fields.some((x) =>
      b.fields.some(
        (y) =>
          x.id === y.id &&
          x.value != null &&
          y.value != null &&
          normalize(x.unit, x.value).unit === normalize(y.unit, y.value).unit,
      ),
    )
  );
}
