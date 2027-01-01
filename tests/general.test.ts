import { expect, it } from "vitest";
import { analyze, compatible, uploaded, type Cell } from "../src/intelligence";
import { consolidate } from "../src/open";
const lines = (...rows: string[]) =>
  rows.map((text, i) => ({ text, x: 12, y: 700 - 20 * i, w: 75 }));
const parse = (...texts: string[]) =>
  analyze([lines(...texts)], "unrelated.pdf", "blob:one")[0];
const sample = (model: string, ...readings: string[]) =>
  parse(
    "Manufacturer: Example Works",
    "Category: Motor",
    "Model: " + model,
    ...readings,
  );
it("reads unknown parameters independently of model identity", () => {
  const a = parse("Baffle spacing: 42 mm", "Damping factor: 7 %");
  expect(a.model).toBe("Unidentified product");
  expect(a.fields.map((v) => v.value)).toEqual([42, 7]);
  expect(a.asset).toBe("");
  expect(parse("Revision History", "Discussion minutes")).toBeUndefined();
});
it("preserves table coordinates, split identifiers and row headers", () => {
  const cells: Cell[] = [];
  for (const [i, row] of [
    ["MODEL", "AX-1", "AX-2"],
    ["Rated current", "35 mA", "1 A"],
    ["Flow", "1 l/min", ""],
  ].entries())
    row.forEach((text, j) => {
      if (text) cells.push({ text, x: 10 + 130 * j, w: 90, y: 650 - i * 16 });
    });
  const [a, b] = analyze(
    [[...lines("Category: Motor"), ...cells]],
    "fan.pdf",
    "blob:t",
  );
  expect(a.model).toBe("AX-1");
  expect(b.fields[0].source?.x).toBe(270);
  expect(b.fields[0].source?.text).toContain("AX-2");
  expect(uploaded(a, b).rows[0].absolute).toBe(0.965);
  expect(a.fields.length).toBe(1);
});
it("separates configurations and excludes unmatched categories", () => {
  const a = sample("X12", "Typical power: 12 W", "Speed: 480 rpm at 50 Hz");
  const b = sample("X13", "Maximum power: 10 W", "Speed: 500 rpm at 60 Hz");
  expect(compatible(a, b)).toBe(true);
  expect(uploaded(a, b).rows.every((v) => !v.documented)).toBe(true);
  expect(compatible(a, { ...b, category: "Pump" })).toBe(false);
});
it("retains provenance and blocks contradictory enrichment", () => {
  const a = sample("X12", "Rated voltage: 24 V"),
    b = sample("X12", "Rated voltage: 48 V", "Cooling method: air");
  b.file = "extra.pdf";
  const merged = consolidate([a, b]);
  expect(merged).toHaveLength(1);
  expect(merged[0].fields.map((f) => f.value ?? f.description)).toEqual([
    24,
    48,
    "air",
  ]);
  expect(merged[0].fields[0].conflict).toBe(true);
  expect(a.fields[0].conflict).toBeFalsy();
  expect(consolidate([a, { ...b, version: "2" }])).toHaveLength(2);
});
it("keeps local OCR readings out of arithmetic", () => {
  const a = sample("A55", "Rated voltage: 24 V");
  const b = analyze(
    [
      [
        ...lines(
          "Manufacturer: Example Works",
          "Category: Motor",
          "Model: A56",
        ),
        { text: "Rated voltage 33 V", ocr: true, x: 0, w: 95, y: 100 },
      ],
    ],
    "a",
    "blob:b",
  )[0];
  expect(uploaded(a, b).rows[0].change).toBe("Not comparable");
});
