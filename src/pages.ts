import type { PDFPageProxy } from "pdfjs-dist";
import type { Sheet } from "./open";
import type { Cell } from "./intelligence";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Inspect vector extents as well as raster sizes. A complete page retains
// dimensions and captions even when a drawing consists of many paths.
export async function inspectPage(
  page: PDFPageProxy,
  cells: Cell[],
  file: string,
  url: string,
): Promise<Sheet> {
  const { OPS } = await import("pdfjs-dist");
  const { fnArray, argsArray } = await page.getOperatorList();
  let shapes = 0,
    paths = 0,
    image = false;
  for (const [i, op] of fnArray.entries()) {
    const args = argsArray[i];
    if (op === OPS.constructPath) {
      paths++;
      const b = args?.[2];
      if (b && b[2] - b[0] > 15 && b[3] - b[1] > 15) shapes++;
    }
    if (op === OPS.paintImageXObject && args[1] >= 220 && args[2] >= 180)
      image = true;
  }
  const text = cells.map((c) => c.text).join(" ");
  const caption = [
    [/exploded view|assembly diagram|cross.section(?:al)? view/i, "Assembly"],
    [
      /dimensional drawing|mechanical specification|outline drawing|dimension drawing|dimensions and weights/i,
      "Drawing",
    ],
    [/circuit diagram|wiring diagram|schematic diagram/i, "Schematic"],
    [/performance curve|characteristic curves|performance graph/i, "Graph"],
    [/product photo|product image/i, "Photograph"],
  ] as const;
  const hit = caption.find(([re]) => re.test(text));
  const label = hit
    ? hit[1] + " · page"
    : image
      ? "Image · page"
      : shapes > 8
        ? "Vector figure · page"
        : "Source page";
  return {
    file,
    url,
    page: page.pageNumber,
    label,
    score: hit ? 100 : image ? 70 : shapes > 8 ? Math.min(shapes, 60) : 0,
    ocr: !cells.length && paths > 500,
  };
}
export async function renderSheet(sheet: Sheet, canvas: HTMLCanvasElement) {
  const lib = await import("pdfjs-dist");
  lib.GlobalWorkerOptions.workerSrc = worker;
  const task = lib.getDocument({
    url: sheet.url,
    useWasm: false,
    useSystemFonts: true,
  });
  try {
    const page = await (await task.promise).getPage(sheet.page);
    const v = page.getViewport({ scale: 1 }),
      viewport = page.getViewport({
        scale: 2500 / Math.max(v.width, v.height),
      });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
  } finally {
    await task.destroy();
  }
}
