// © 2027 Farah Zainab
import { z } from "zod";
const sources = import.meta.glob("../research/*/*.json", {
  eager: true,
  import: "default",
});
export const status = z.enum([
  "Unknown",
  "Verified reference",
  "Extracted from uploaded document",
  "User-confirmed",
  "Inferred",
  "Illustrative",
  "Unverified",
]);
const field = z.object({
  id: z.string(),
  parameter: z.string(),
  kind: z
    .enum([
      "Geometric",
      "Electrical",
      "Mechanical",
      "Other",
      "Performance",
      "Material",
      "Assembly",
      "Added",
      "Removed",
    ])
    .optional(),
  geometry: z.enum(["Frame depth", "Drawing"]).optional(),
  component: z.string(),
  unit: z.string(),
  value: z.number().nullable(),
  description: z.string().min(1).optional(),
  status,
  conditions: z.string().optional(),
  testSetup: z.string().optional(),
  label: z.string().optional(),
  model: z.string().optional(),
  normalized: z.object({ unit: z.string(), value: z.number() }).optional(),
  conflict: z.boolean().optional(),
  original: z.string().optional(),
  rating: z
    .object({
      primary: z.number(),
      end: z.number().optional(),
      limit: z.number().optional(),
      bound: z.string().optional(),
      unit: z.string(),
    })
    .optional(),
  validation: z.string().optional(),
  source: z
    .object({
      title: z.string(),
      url: z.url(),
      page: z.string(),
      text: z.string(),
      method: z.string(),
      w: z.number().optional(),
      h: z.number().optional(),
      x: z.number().optional(),
      y: z.number().optional(),
    })
    .optional(),
});
const version = z.object({ label: z.string(), fields: z.array(field) });
export type Field = z.infer<typeof field>;
const units: Record<string, [string, number]> = {
  mA: ["A", 0.001],
  mV: ["V", 0.001],
  mW: ["W", 0.001],
  kPa: ["Pa", 1000],
  kHz: ["Hz", 1000],
  MHz: ["Hz", 1000000],
  kg: ["g", 1000],
  kW: ["W", 1000],
  kWh: ["Wh", 1000],
  m: ["mm", 1000],
  cm: ["mm", 10],
};
export function normalize(unit: string, value: number) {
  const [base, k] = units[unit] ?? [unit, 1];
  return { unit: base, value: value * k };
}
const round = (v: number) => Number(v.toFixed(Math.abs(v) < 1 ? 6 : 2));
export function compare(a?: Field, b?: Field) {
  if (!a && !b) return "Unknown";
  if (!a) return "Added";
  if (!b) return "Removed";
  if (a.source?.method === "Local OCR" || b.source?.method === "Local OCR")
    return "Not comparable";
  if (a.conflict || b.conflict) return "Conflicting evidence";
  if (
    a.component !== b.component ||
    a.kind !== b.kind ||
    a.testSetup !== b.testSetup
  )
    return "Not comparable";
  if (a.description || b.description) {
    if (
      !a.description ||
      !b.description ||
      a.parameter !== b.parameter ||
      a.conditions !== b.conditions ||
      a.kind !== b.kind ||
      !(a.kind === "Material" || a.kind === "Assembly")
    )
      return "Not comparable";
    return a.description === b.description
      ? "Unchanged"
      : "Changed · " + a.kind + " differs";
  }
  if (a.value == null || b.value == null) return "Unknown";
  const x = normalize(a.unit, a.value),
    y = normalize(b.unit, b.value);
  if (
    x.unit !== y.unit ||
    a.conditions !== b.conditions ||
    a.parameter !== b.parameter
  )
    return "Not comparable";
  const diff = y.value - x.value;
  if (!diff) return "Unchanged";
  const signed = (n: number) => (n > 0 ? "+" : "") + round(n);
  return (
    "Changed · " +
    signed(diff / normalize(b.unit, 1).value) +
    " " +
    (b.unit === "%" ? "pp" : b.unit) +
    (x.value > 0 && !/^db/i.test(b.unit)
      ? " (" + signed((diff / x.value) * 100) + "%)"
      : "")
  );
}
export const vocabulary = {
  Geometric: { color: "#c5520a", symbol: "↔" },
  Electrical: { color: "#2357be", symbol: "V" },
  Mechanical: { color: "#426888", symbol: "M" },
  Other: { color: "#526077", symbol: "Δ" },
  Performance: { color: "#215be2", symbol: "Δ" },
  Material: { color: "#79589e", symbol: "M" },
  Assembly: { color: "#536786", symbol: "A" },
  Added: { color: "#008579", symbol: "+" },
  Removed: { color: "#bf263f", symbol: "−" },
  Unchanged: { color: "#748194", symbol: "=" },
  Unverified: { color: "#767676", symbol: "?" },
};
export type Kind = keyof typeof vocabulary;
export function classify(a?: Field, b?: Field) {
  const result = compare(a, b);
  const verified = [a, b].every(
    (v) =>
      (v?.status === "Verified reference" ||
        v?.status === "Extracted from uploaded document") &&
      v.source &&
      !v.conflict,
  );
  const presence = (a ?? b)?.kind;
  let kind: Kind = "Unverified";
  if (verified && result === "Unchanged") kind = "Unchanged";
  if (verified && result.startsWith("Changed") && a?.kind === b?.kind)
    kind = a?.kind ?? "Unverified";
  // A missing reading alone never establishes an assembly addition or removal.
  if (
    (result === "Added" || result === "Removed") &&
    presence === result &&
    (a ?? b)?.source &&
    ((a ?? b)?.status === "Verified reference" ||
      (a ?? b)?.status === "Extracted from uploaded document")
  )
    kind = result;
  const represented =
    kind === "Geometric" &&
    a?.geometry !== undefined &&
    b?.geometry === a.geometry;
  const methods = ["Model"];
  const documented = kind !== "Unchanged" && kind !== "Unverified";
  if (documented) methods.push("Changes only");
  if (represented) methods.push("Side by side", "Overlay", "Reveal");
  const rating = kind === "Performance" || kind === "Electrical";
  if (rating) methods.push("Performance");
  const visual = represented
    ? "Dimension"
    : !rating
      ? "Annotation"
      : ["s", "min", "h"].includes(b!.unit)
        ? "Duration"
        : ["kWh", "Wh", "kW", "W", "m³/h", "m"].includes(b!.unit)
          ? "Bars"
          : b!.unit === "%"
            ? "Percentage"
            : "Numbers";
  const x = a?.value == null ? null : normalize(a.unit, a.value).value;
  const y = b?.value == null ? null : normalize(b.unit, b.value).value;
  const diff =
    x !== null &&
    y !== null &&
    (result === "Unchanged" || result.startsWith("Changed"))
      ? y - x
      : null;
  return {
    kind,
    documented,
    methods,
    visual,
    geometryStatus: represented ? "Documented dimension" : "Illustrative",
    recommended: represented
      ? "Side by side"
      : rating
        ? "Performance"
        : documented
          ? "Changes only"
          : "Model",
    absolute: diff === null ? null : round(diff / normalize(b!.unit, 1).value),
    percentage:
      diff !== null && x !== null && x > 0 && !/^db/i.test(b?.unit ?? "")
        ? round((diff / x) * 100)
        : null,
    scale: [x ?? 0, y ?? 0].map(
      (v) => Math.max(0, v) / Math.max(x ?? 0, y ?? 0, Number.EPSILON),
    ),
  };
}

export function pairFields(first: Field[], second: Field[]) {
  const rows = Array.from(new Set([...first, ...second].map((f) => f.id))).map(
    (key) => {
      const before = first.find((f) => f.id === key),
        after = second.find((f) => f.id === key),
        f = (before ?? after)!;

      const analysis = classify(before, after);
      return {
        ...f,
        before,
        after,
        ...analysis,
        change:
          f.status === "Extracted from uploaded document" &&
          (!before || !after) &&
          !analysis.documented
            ? "No paired reading"
            : compare(before, after).replace("Changed · ", ""),
      };
    },
  );
  return rows;
}
function product(
  id: string,
  name: string,
  category: string,
  subtitle: string,
  alias: RegExp,
  maker: RegExp,
) {
  const get = (file: string) =>
    sources["../research/" + id + "/" + file + ".json"];
  const parts = z
    .record(
      z.string(),
      z.object({
        parent: z.string(),
        purpose: z.string(),
        geometry: z.literal("Illustrative"),
      }),
    )
    .parse(get("component-map"));
  const a = version.parse(get("original-specifications")),
    b = version.parse(get("updated-specifications"));
  const meta = z
    .object({
      references: z.array(z.object({ title: z.string(), url: z.url() })),
      conditions: z.string(),
      relationship: z.string(),
      verification: z.enum(["Unverified", "Reviewed"]),
    })
    .parse(get("changes"));
  const term = meta.relationship.startsWith("Variant")
    ? "Difference"
    : "Change";
  const rows = pairFields(a.fields, b.fields);
  if (rows.some((r) => !parts[r.component])) throw Error("Missing component");
  return {
    id,
    name,
    category,
    subtitle,
    alias,
    maker,
    parts,
    rows,
    term,
    layouts: [
      "Model",
      "Side by side",
      "Overlay",
      "Reveal",
      "Changes only",
      "Performance",
    ].filter(
      (name) => name === "Model" || rows.some((r) => r.methods.includes(name)),
    ),
    labels: [a.label, b.label],
    ...meta,
    url:
      "https://github.com/farahzn/specdelta/blob/main/research/" +
      id +
      "/sources.md",
  };
}
export const products = [
  product(
    "taycan",
    "Porsche Taycan",
    "Automotive",
    "Generation comparison · Turbo S & family",
    /\btaycan\b/i,
    /\bporsche\b/i,
  ),
  product(
    "noctua",
    "Noctua NF-A12",
    "Electrical",
    "PWM fans · 15 vs 25 mm",
    /\bnf-a12x(?:15|25)\s+pwm\b/i,
    /\bnoctua\b/i,
  ),
  product(
    "longi",
    "LONGi Hi-MO 9",
    "Solar",
    "LR7-72HYD · 635M vs 660M",
    /\b(?:hi[-\s‐‑]?mo\s*9|lr7-72hyd|lr8-66hyd)\b/i,
    /\blongi\b/i,
  ),
  product(
    "pump",
    "Pedrollo F",
    "Industrial",
    "Centrifugal · 40/160A vs 50/200A",
    /\bF\s*(?:40\s*\/\s*160|50\s*\/\s*200)\s*A\b/i,
    /\bpedrollo\b/i,
  ),
  product(
    "charx",
    "Phoenix Contact CHARX",
    "EV charging",
    "Connect modular · Type 2",
    /\bcharx\b(?:\s+connect\s+modular)?/i,
    /phoenix\s+contact/i,
  ),
];
export type Product = (typeof products)[number];
export function identify(text: string) {
  const matches = products.filter((p) => p.alias.test(text));
  const evidence = matches
    .flatMap((p) => [text.match(p.maker)?.[0], text.match(p.alias)?.[0]])
    .filter(Boolean);
  const state =
    matches.length > 1
      ? "Multiple possible matches"
      : matches.length
        ? evidence.length === 2 &&
          (matches[0].id !== "charx" || /charx\s+connect\s+modular/i.test(text))
          ? "Identified"
          : "Possible match — confirmation required"
        : text.trim().length < 12
          ? "Insufficient document information"
          : "Unsupported product";
  return { matches, state, proof: evidence.join(" · ") };
}
export const format = (f?: Field) =>
  f?.description
    ? f.description
    : f?.value == null
      ? "Unknown"
      : f.value + " " + f.unit;
export type Project = {
  id: string;
  part: string;
  mode: string;
  revision: number;
};
export const storageKey = "specdelta.alpha";
export function restore(store: Storage): Project[] {
  return z
    .array(
      z.object({
        id: z.string(),
        part: z.string(),
        mode: z.enum(["Solid", "Wireframe", "X-ray"]),
        revision: z.number().int().min(0).max(2),
      }),
    )
    .parse(JSON.parse(store.getItem(storageKey) ?? "[]"))
    .filter((v) =>
      products.some(
        (p) => p.id === v.id && (!v.part || Object.hasOwn(p.parts, v.part)),
      ),
    );
}
