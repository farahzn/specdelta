import { it, expect } from "vitest";
import {
  compare,
  identify,
  normalize,
  products,
  restore,
  status,
  type Field,
} from "../src/domain";
const example: Field = {
  id: "power",
  parameter: "Power",
  unit: "W",
  component: "Cells",
  status: "Unverified",
  value: 1000,
};
const check = (patch: Partial<Field>) =>
  compare(example, { ...example, ...patch });
it("normalizes power", () =>
  expect(normalize("kW", 1)).toEqual(normalize("W", 1000)));
it("compares in compatible units", () =>
  expect(check({ unit: "kW", value: 1 })).toBe("Unchanged"));
it("rejects incompatible units", () =>
  expect(check({ unit: "kWh" })).toBe("Not comparable"));
it("rejects mismatched tests", () =>
  expect(check({ conditions: "STC" })).toBe("Not comparable"));
it("respects conflicts", () =>
  expect(check({ conflict: true })).toMatch(/Conflicting/));
it("distinguishes null from absent", () => {
  expect(check({ value: null })).toBe("Unknown");
  expect(compare(undefined, example)).toBe("Added");
  expect(compare(example)).toBe("Removed");
});
it("skips zero denominator", () =>
  expect(compare({ ...example, value: 0 }, example)).toBe("Changed · +1000 W"));
it("reports signed differences", () =>
  expect(check({ value: 750 })).toBe("Changed · -250 W (-25%)"));
it("requires sources for verified values", () => {
  expect(status.safeParse("trusted").success).toBe(false);
  for (const p of products)
    for (const r of p.rows)
      for (const f of [r.before, r.after])
        expect(f?.status).toBe(
          f?.value == null
            ? "Unknown"
            : f.source?.method.startsWith("Inverse")
              ? "Inferred"
              : f.source
                ? "Verified reference"
                : "Unverified",
        );
});
it.each([
  "Porsche Taycan",
  "Phoenix Contact CHARX connect modular",
  "LONGi LR7-72HYD",
])("matches %s", (text) => expect(identify(text).state).toBe("Identified"));
it("requires confirmation", () =>
  expect(identify("CHARX").state).toContain("Possible match"));
it("detects ambiguity", () =>
  expect(identify("Porsche Taycan and CHARX").matches).toHaveLength(2));
it("rejects unrelated products", () =>
  expect(identify("Porsche another car").state).toBe("Unsupported product"));
it("rejects empty documents", () =>
  expect(identify("").state).toMatch(/Insufficient/));
it("restores only supported presets", () => {
  const preset = { id: "charx", part: "Housing", mode: "Solid", revision: 2 };
  expect(
    restore({
      getItem: () => JSON.stringify([preset, { ...preset, id: "x" }]),
    } as unknown as Storage),
  ).toEqual([preset]);
});
it("qualifies three curated cases with supported pairs and distinct sources for derived values", () => {
  const examples = products.slice(0, 3);
  expect(examples.map((p) => p.id)).toEqual(["taycan", "noctua", "longi"]);
  for (const p of examples) {
    expect(p.rows.length).toBeGreaterThanOrEqual(6);
    expect(
      p.rows.filter((r) => r.change.startsWith("Changed")).length,
    ).toBeGreaterThanOrEqual(3);
    for (const r of p.rows)
      for (const field of [r.before, r.after]) {
        expect(field?.value).toBeTypeOf("number");
        expect(field?.source?.url).toMatch(/^https:/);
        expect(field?.conditions).toBeTruthy();
      }
  }
});
it("recognizes the PWM models independently of the archived socket", () => {
  expect(identify("Noctua NF-A12x15 PWM").matches.map((p) => p.id)).toEqual([
    "noctua",
  ]);
  expect(identify("Noctua NF-A12x25 PWM").state).toBe("Identified");
  expect(identify("CHARX and NF-A12x25 PWM").state).toBe(
    "Multiple possible matches",
  );
});
