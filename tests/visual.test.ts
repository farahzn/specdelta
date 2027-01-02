import { expect, it } from "vitest";
import { analyze, type Cell } from "../src/intelligence";
import { bounds } from "../src/visual";
function catalogue(dimensions: string, marks: string[], ocr = false) {
  const cell = (text: string, x: number, y: number, w = 40): Cell => ({
    text,
    x,
    y,
    w,
  });
  const table = [
    cell("MODEL", 10, 650),
    cell("AB-12", 100, 650),
    cell("AB-24", 170, 650),
    cell("Rated current", 10, 630),
    cell("1 A", 100, 630),
    cell("2 A", 170, 630),
    cell("DIMENSIONS", 10, 610),
    { ...cell(dimensions, 100, 610, 108), ...(ocr ? { ocr: true } : {}) },
  ];
  return analyze(
    [
      table,
      [
        cell("Dimensional drawing Unit:mm", 10, 500),
        ...marks.map((m, i) => cell(m, 50, 450 - i * 20)),
      ],
    ],
    "sample.pdf",
    "blob:test",
  );
}
it("keeps the explicit common envelope tied to the source cell", () => {
  const records = catalogue("42×35×20 mm (L×W×H)", ["42", "35", "20"]);
  expect(records).toHaveLength(2);
  for (const r of records) {
    expect(
      r.fields.filter((f) => f.kind === "Geometric").map((f) => f.value),
    ).toEqual([42, 35, 20]);
    expect(r.fields.at(-1)?.source).toMatchObject({
      page: "p. 1",
      x: 100,
      y: 610,
    });
  }
});
it("does not promote missing, uncorroborated, reordered or OCR dimensions", () => {
  const tuple = "42×35×20 mm (L×W×H)",
    marks = ["42", "35", "20"];
  for (const rows of [
    catalogue(tuple, marks.slice(1)),
    catalogue("42×35×20 mm", marks),
    catalogue(tuple.replace("W", "D"), marks),
    catalogue(tuple, marks, true),
  ]) {
    expect(rows).toHaveLength(2);
    expect(
      rows.flatMap((r) => r.fields.filter((f) => f.kind === "Geometric")),
    ).toEqual([]);
  }
});
it("normalizes reverse drags", () => {
  expect(bounds([0.9, 0.8], [0.2, 0.3])).toEqual([0.2, 0.3, 0.9, 0.8]);
});
