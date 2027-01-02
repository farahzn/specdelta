// © 2027 Farah Zainab. Evidence from document content only.
import type { Line, RecordSet } from "./intelligence";
export type Fact = {
  key: string;
  value: string;
  page: number;
  text: string;
  method: string;
  status: string;
  conflicts: string[];
  url: string;
};
export type Review = {
  page: number;
  text: string;
  reason: string;
  url: string;
};
export function fact(
  r: RecordSet,
  key: string,
  value: string,
  line: Line,
  status?: string,
  conflicts: string[] = [],
) {
  const ocr = line.cells.some((c) => c.ocr);
  (r.facts ??= []).push({
    key,
    value,
    page: line.page,
    text: line.text,
    method: ocr ? "Local OCR" : "PDF text",
    status: status ?? (ocr ? "Provisional" : "Printed"),
    conflicts,
    url: r.url,
  });
}
export function quarantine(r: RecordSet, l: Line, reason: string) {
  (r.review ??= []).push({ page: l.page, text: l.text, reason, url: r.url });
}
// Some PDFs encode ASCII glyphs in the symbol private-use block.
// Decode for matching only, retaining the original line in the evidence.
export const readable = (s: string) =>
  s.replace(/[\uf020-\uf07e]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0xf000),
  );
export function identifyContent(
  rows: Line[],
  r: RecordSet,
  candidates: Set<string>,
) {
  const models = new Map<string, Line[]>(),
    makers = new Map<string, Line>();
  for (const l of rows) {
    const s = readable(l.text).trim(),
      ocr = l.cells[0].ocr;
    const maker =
      s.match(/^(?:manufacturer|brand)\s*:\s*(.+)$/i)?.[1] ??
      s.match(
        /^([A-Z][A-Z .&'-]{2,52},? (?:INC\.?|LTD\.?|GmbH|Corporation|LLC))$/i,
      )?.[1] ??
      s.match(
        /\bcontact (?:your |the )?([A-Z]{2,}(?: [A-Z]{2,}){0,2}) sales\b/,
      )?.[1];
    if (maker) makers.set(maker, l);
    const model = s.match(
      /^(?:[\w-]+\s+)?(?:model|part|product|item|SKU|type)\s*(?:no\.?|number|code|#|id)?\s*[:=]?\s*[~ ]+([\w./-]+)(?=\s+rev\b|$)/i,
    )?.[1];
    if (model && /[A-Za-z]/.test(model) && /\d/.test(model)) {
      const lines = models.get(model) ?? [];
      if (!lines.some((v) => v.page === l.page)) lines.push(l);
      models.set(model, lines);
    }
    if (/\baxial (?:flow )?fan\b/i.test(s)) r.category = "Axial cooling fan";
    if (/switching power supply/i.test(s) && l.page === 1)
      r.category = "Switching power supply";
    const revision = s.match(
      /^(?:sample )?rev(?:ision)?\.?\s*:\s*([A-Z0-9.-]+)\b/i,
    )?.[1];
    if (revision && !r.version) r.version = revision;
    if (!r.title && ocr && /^description:\s+.{2,50}$/i.test(s))
      r.title = s.split(":")[1].trim();
  }
  if (r.maker && !makers.has(r.maker)) {
    const l = rows.find((l) => l.text.includes(r.maker));
    if (l) makers.set(r.maker, l);
  }
  if (makers.size) r.maker = makers.size === 1 ? [...makers.keys()][0] : "";
  for (const [name, l] of makers)
    fact(
      r,
      "Manufacturer",
      name,
      l,
      makers.size > 1 ? "Conflict" : undefined,
      [...makers.keys()].filter((x) => x !== name),
    );
  // Require independent pages for OCR-only model labels. Never splice characters.
  const repeated = [...models].filter(([, ls]) => ls.length >= 2);
  for (const [m] of repeated) candidates.add(m);
  for (const [name, ls] of models) {
    const accepted = candidates.size === 1 && candidates.has(name);
    for (const l of ls) {
      fact(
        r,
        "Model",
        name,
        l,
        accepted
          ? ls.length > 1
            ? "Corroborated"
            : undefined
          : "Needs review",
        [...models.keys()].filter((x) => x !== name),
      );
      if (!accepted && l.cells[0].ocr) quarantine(r, l, "Unconfirmed model");
    }
  }
  if (r.model !== "Unidentified product" && !models.has(r.model)) {
    const l = rows.find((l) => !l.cells[0].ocr && l.text.includes(r.model));
    if (l)
      fact(
        r,
        "Model",
        r.model,
        l,
        candidates.size > 1 ? "Conflict" : "Printed",
        [...candidates].filter((c) => c !== r.model),
      );
  }
  for (const [key, value] of [
    ["Category", r.category],
    ["Revision", r.version],
    ["Description", r.title],
  ] as const) {
    if (!value) continue;
    const l = rows.find((l) =>
      key === "Revision"
        ? /\brev(?:ision)?\b/i.test(l.text) && l.text.includes(value)
        : l.text.toLowerCase().includes(value.toLowerCase()) ||
          (value === "Axial cooling fan" &&
            /axial (?:flow )?fan/i.test(l.text)),
    );
    if (l) fact(r, key, value, l);
  }
}
export function catalogue(
  r: RecordSet,
  rows: Line[],
  header: Line,
  models: string[],
) {
  const common = models[0].split("-").slice(0, -1).join("-");
  if (common && models.every((m) => m.startsWith(common + "-"))) {
    r.family = common;
    fact(r, "Family", common, header, "Shared prefix");
    if (r.title)
      r.title = r.title.replace(
        /\s+[A-Z](?:\s+[A-Z0-9-]){2,}\s+s\s*e\s*r\s*i\s*e\s*s$/i,
        "",
      );
  }
  fact(r, "Model", r.model, header, "Column heading");
  const setup = rows.find(
    (l) =>
      l.page === header.page &&
      /all parameters.*measured at/i.test(readable(l.text)),
  );
  if (setup) {
    r.setup = readable(setup.text).replace(/^\d+\.\s*/, "");
    fact(r, "Shared conditions", r.setup, setup);
  }
}
const number = "[+-]?\\d+(?:\\.\\d+)?";
const rating = new RegExp(
  "^(" +
    number +
    ")(?:\\s*(?:[-–~]|to)\\s*(" +
    number +
    ")|\\s*\\((MAX|MIN)\\.?\\s*(" +
    number +
    ")\\s*\\))?\\s*([A-Za-z°³²%0-9./-]+)(?:\\s*\\(REF\\.?\\))?$",
  "i",
);
export function parseRating(label: string, raw: string) {
  const m = raw.match(rating);
  if (!m) return false;
  const [, v, end, bound, limit, u] = m;
  if (end && +end < +v) return false;
  if (limit && (bound.toUpperCase() === "MAX" ? +limit < +v : +limit > +v))
    return false;
  const pairs: [RegExp, RegExp][] = [
    [/voltage/i, /^(V|mV|VAC|VDC)$/],
    [/current/i, /^(A|mA)$/],
    [/power/i, /^(W|mW|kW)$/],
    [/speed/i, /^(rpm|R\.P\.M\.)$/i],
    [/flow/i, /^(m[³3]\/(?:min|h)\.?|CFM|L\/min)$/i],
    [/pressure/i, /^(Pa|kPa|bar|mmH[₂2]O)$/],
    [/noise/i, /^dB-A$/],
    [/efficiency/i, /^%$/],
    [/width|height|length|depth|diameter/i, /^(mm|cm|m)$/],
  ];
  const expected = pairs.find(([re]) => re.test(label));
  if (!expected || !expected[1].test(u)) return false;
  return {
    primary: Number(v),
    end: end ? Number(end) : undefined,
    limit: limit ? Number(limit) : undefined,
    bound: bound?.toLowerCase(),
    unit: u,
  };
}
export function validRating(label: string, raw: string) {
  return !!parseRating(label, raw);
}
