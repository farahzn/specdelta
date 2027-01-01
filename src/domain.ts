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
  component: z.string(),
  unit: z.string(),
  value: z.number().nullable(),
  status,
  conditions: z.string().optional(),
  conflict: z.boolean().optional(),
  source: z
    .object({
      title: z.string(),
      url: z.url(),
      page: z.string(),
      text: z.string(),
      method: z.string(),
    })
    .optional(),
});
const version = z.object({ label: z.string(), fields: z.array(field) });
export type Field = z.infer<typeof field>;
const units: Record<string, [string, number]> = {
  kW: ["W", 1000],
  kWh: ["Wh", 1000],
  m: ["mm", 1000],
  cm: ["mm", 10],
};
export function normalize(unit: string, value: number) {
  const [base, k] = units[unit] ?? [unit, 1];
  return { unit: base, value: value * k };
}
const round = (v: number) => Number(v.toFixed(2));
export function compare(a?: Field, b?: Field) {
  if (!a && !b) return "Unknown";
  if (!a) return "Added";
  if (!b) return "Removed";
  if (a.conflict || b.conflict) return "Conflicting evidence";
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
    (x.value > 0 && b.unit !== "dB(A)"
      ? " (" + signed((diff / x.value) * 100) + "%)"
      : "")
  );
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
  const rows = Array.from(
    new Set([...a.fields, ...b.fields].map((f) => f.id)),
  ).map((key) => {
    const before = a.fields.find((f) => f.id === key),
      after = b.fields.find((f) => f.id === key),
      f = (before ?? after)!;
    if (!parts[f.component]) throw Error("Missing component");
    return { ...f, before, after, change: compare(before, after) };
  });
  return {
    id,
    name,
    category,
    subtitle,
    alias,
    maker,
    parts,
    rows,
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
    "Generation study · Turbo S & family",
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
  f?.value == null ? "Unknown" : f.value + " " + f.unit;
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
