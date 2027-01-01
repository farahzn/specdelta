import { createWorker, PSM } from "tesseract.js";
import type { PDFPageProxy } from "pdfjs-dist";
import type { Cell } from "./intelligence";
export async function recognizer() {
  const base = new URL(import.meta.env.BASE_URL + "ocr/", location.href).href;
  const worker = await createWorker("eng", 1, {
    workerPath: base + "worker.min.js",
    corePath: base + "core.js",
    langPath: base,
    gzip: false,
    cacheMethod: "none",
  });
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  return {
    close: () => worker.terminate(),
    async scan(page: PDFPageProxy) {
      const raw = page.getViewport({ scale: 1 }),
        scale = 2400 / Math.max(raw.height, raw.width);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      const { data } = await worker.recognize(canvas, {}, { blocks: true });
      const cells: Cell[] = [];
      for (const b of data.blocks ?? [])
        for (const para of b.paragraphs)
          for (const l of para.lines) {
            const text = l.text.trim();
            if (text)
              cells.push({
                text,
                x: l.bbox.x0 / scale,
                y: raw.height - l.bbox.y1 / scale,
                w: (l.bbox.x1 - l.bbox.x0) / scale,
                ocr: true,
              });
          }
      canvas.width = 0;
      return cells;
    },
  };
}
