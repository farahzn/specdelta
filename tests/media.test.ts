import { it, expect } from "vitest";
import { differences, extent, loadMedia, type Asset } from "../src/imports";
import { groupFiles, suggestion } from "../src/evidenceFiles";
import type { DocumentResult } from "../src/documents";
const asset: Asset = {
  file: "AB-12.obj",
  url: "blob:a",
  model: { size: [1, 2, 0], parts: [], triangles: 1, format: "OBJ" },
};
const file: DocumentResult = {
  key: "a",
  name: asset.file,
  url: asset.url,
  size: 10,
  message: "",
  file: new File([], asset.file),
  controller: new AbortController(),
  media: { kind: "model", model: asset.model },
};
it("converts explicit model units without mutating geometry", () => {
  expect(extent(asset, "")).toBeUndefined();
  expect(extent(asset, "in")).toEqual([25.4, 50.8, 0]);
  expect(extent(asset, "cm")).toEqual([10, 20, 0]);
  expect(extent(asset, "m")).toEqual([1000, 2000, 0]);
  expect(asset.model.size).toEqual([1, 2, 0]);
});
it("withholds unscaled deltas and undefined percentages", () => {
  expect(differences(undefined, [1, 2, 3])).toEqual([]);
  expect(differences([1, 2, 0], [2, 1, 1])).toEqual([
    "X · 1 → 2 mm · Δ 1 mm (100%)",
    "Y · 2 → 1 mm · Δ -1 mm (-50%)",
    "Z · 0 → 1 mm · Δ 1 mm",
  ]);
});
it("does not promote a filename to product identity or consent", () => {
  const record = groupFiles([{ ...file, group: "A" }], "A")!;
  expect(record.model).toBe("Configuration A");
  expect(record.fields).toEqual([]);
  const pdf = {
    ...file,
    key: "b",
    group: "B",
    name: "AB-12.pdf",
    media: undefined,
    records: [{ ...record, model: "AB-12", url: "blob:b" }],
  };
  expect(suggestion(file, [file, pdf])).toContain("Possible match");
  expect(groupFiles([file, pdf], "B")!.bundle!.models).toHaveLength(0);
  expect(
    groupFiles([{ ...file, group: "B" }, pdf], "B")!.bundle!.models,
  ).toHaveLength(1);
});
it("rejects disguised graphics and unsupported CAD before decode", async () => {
  for (const name of [
    "bad.png",
    "bad.jpg",
    "bad.webp",
    "external.gltf",
    "board.stp",
    "run.svg",
  ]) {
    await expect(
      loadMedia(
        new File(["<script>"], name),
        "",
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow();
  }
});
