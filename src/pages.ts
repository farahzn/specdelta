import type { PDFPageProxy } from "pdfjs-dist";
import type { Sheet } from "./open";
import type { Cell } from "./intelligence";
import { Trace, withPdf } from "./pdf";

// Inspect vector extents as well as raster sizes. A complete page retains
// dimensions and captions even when a drawing consists of many paths.
export async function inspectPage(
  page: PDFPageProxy,
  cells: Cell[],
  file: string,
  url: string,
  trace: Trace,
): Promise<Sheet> {
  const { OPS } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const { fnArray, argsArray } = await page.getOperatorList();
  trace.stage = "visual";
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
      /dimensional drawing|mechanical view|mechanical specification|outline drawing|dimension drawing|dimensions and weights/i,
      "Drawing",
    ],
    [/circuit diagram|wiring diagram|schematic diagram/i, "Schematic"],
    [/performance curve|characteristic curves|performance graph/i, "Graph"],
    [/product photo|product image/i, "Photograph"],
  ] as const;
  const hit =
    caption.find(([re]) => re.test(text)) ??
    (cells.some((c) =>
      /^\s*(?:\d+\s+)?(?:mounting holes and )?board outline\s*$/i.test(c.text),
    ) &&
    (image || shapes > 8)
      ? caption[1]
      : undefined);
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
    score: hit
      ? {
          Drawing: 120,
          Assembly: 110,
          Schematic: 98,
          Photograph: 94,
          Graph: 86,
        }[hit[1]]
      : image
        ? 70
        : shapes > 8
          ? Math.min(shapes, 60)
          : 0,
    ocr: !cells.length && (paths > 500 || image),
  };
}
export async function renderSheet(
  sheet: Pick<Sheet, "url" | "page" | "image">,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  edge = 2500,
  mark?: { x?: number; y?: number; w?: number; h?: number; method: string },
) {
  const trace = new Trace();
  trace.page = sheet.page;
  try {
    if (sheet.image) {
      const img = new Image();
      img.src = sheet.url;
      await img.decode();
      signal.throwIfAborted();
      const ratio = Math.min(
        1,
        edge / Math.max(img.naturalWidth, img.naturalHeight),
      );
      canvas.width = Math.max(1, img.naturalWidth * ratio);
      canvas.height = Math.max(1, img.naturalHeight * ratio);
      const c = canvas.getContext("2d")!;
      c.fillStyle = "white";
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.drawImage(img, 0, 0, canvas.width, canvas.height);
      return;
    }
    trace.stage = "file";
    const bytes = await (await fetch(sheet.url, { signal })).arrayBuffer();
    await withPdf(bytes, trace, signal, async (pdf) => {
      trace.stage = "page";
      const page = await pdf.getPage(sheet.page);
      trace.stage = "render";
      const v = page.getViewport({ scale: 1 }),
        viewport = page.getViewport({
          scale: edge / Math.max(v.width, v.height),
        });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      trace.rendered = true;
      if (mark?.x != null && mark.y != null && mark.w && mark.h) {
        const { x, y, w, h } = mark;
        const [a, b, c, d, e, f] = viewport.transform;
        const point = (x: number, y: number) => [
          a * x + c * y + e,
          b * x + d * y + f,
        ];
        const box =
          mark.method === "Local OCR"
            ? [x, v.height - y - h, x + w, v.height - y]
            : [...point(x, y - h * 0.2), ...point(x + w, y + h)];
        const ratio =
          mark.method === "Local OCR" ? viewport.width / v.width : 1;
        const left = Math.min(box[0], box[2]) * ratio - 5,
          top = Math.min(box[1], box[3]) * ratio - 5;
        const width = Math.abs(box[2] - box[0]) * ratio + 10,
          height = Math.abs(box[3] - box[1]) * ratio + 10;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "rgba(255,201,30,.32)";
        ctx.fillRect(left, top, width, height);
        ctx.strokeStyle = "#c97700";
        ctx.lineWidth = 3;
        ctx.strokeRect(left, top, width, height);
      }
    });
  } catch (e) {
    if (!signal.aborted) throw new Error(trace.issue(e));
  }
}
