import { expect, it } from "vitest";
import { analyze, uploaded } from "../src/intelligence";
import { validRating } from "../src/evidence";
const cell = (text: string, y = 100, ocr = true, x = 0) => ({
  text,
  y,
  x,
  ocr,
  w: 64,
  h: 10,
});
it("corroborates complete OCR identifiers on independent pages and keeps the conflicting snippet", () => {
  const [r] = analyze(
    [
      [
        cell("Example Electronics, Inc.", 180),
        cell("Model: AB1O", 150),
        cell("Rated voltage 12 V"),
      ],
      [cell("Model: AB10")],
      [cell("Model: AB10")],
    ],
    "other.pdf",
    "blob:test",
  );
  expect(r.model).toBe("AB10");
  expect(r.maker).toBe("Example Electronics, Inc.");
  expect(
    r.facts?.filter((f) => f.status === "Corroborated").map((f) => f.page),
  ).toEqual([2, 3]);
  expect(r.review?.[0].text).toContain("AB1O");
  expect(r.fields[0].validation).toBe("Provisional OCR");
  expect(r.fields[0].model).toBe("AB10");
});
it("does not promote a filename, a duplicate from one page or damaged OCR", () => {
  const [r] = analyze(
    [
      [
        cell("Model: ZX3", 210),
        cell("Model: ZX3", 180),
        cell("Max. air pressure 113 fa. 6.26 ) mmH₂O", 150),
        cell("Rated voltage 12 V"),
      ],
    ],
    "Delta ZX3.pdf",
    "blob:test",
  );
  expect(r.model).toBe("Unidentified product");
  expect(r.maker).toBe("");
  expect(r.fields).toHaveLength(1);
  expect(r.review?.some((v) => v.text.includes("113 fa."))).toBe(true);
  expect(uploaded(r).rows).toHaveLength(1);
});
it.each([
  ["Voltage", "12,5 V"],
  ["Voltage", "12 W"],
  ["Voltage", "15 - 10 V"],
  ["Speed", "12O0 rpm"],
  ["Power", "1 3.96 (MAX. 6.00) W"],
  ["Power", "9 (MAX. 7) W"],
  ["Flow", "1 (MIN. 3) CFM"],
  ["Pressure", "113 fa. 6.26 ) mmH₂O"],
])("rejects %s with %s", (name, value) =>
  expect(validRating(name, value)).toBe(false),
);
it("preserves printed conditions and leaves an incomplete table row unassigned", () => {
  const rows = [
    ["MODEL", "XY-50-1", "XY-50-2"],
    ["DC VOLTAGE", "5V", "12V"],
    ["RATED CURRENT", "3A"],
    ["All parameters unless specified are measured at 25 °C"],
  ];
  const records = analyze(
    [
      rows.flatMap((row, i) =>
        row.map((v, j) => cell(v, 500 - 20 * i, false, j * 120)),
      ),
    ],
    "anonymous.pdf",
    "blob:t",
  );
  expect(records.map((r) => r.fields.map((f) => f.value))).toEqual([[5], [12]]);
  expect(records[1].fields[0].model).toBe("XY-50-2");
  expect(records[1].family).toBe("XY-50");
  expect(records[1].fields[0].testSetup).toContain("25 °C");
});
