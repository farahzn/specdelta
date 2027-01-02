import type { PDFPageProxy } from "pdfjs-dist";
import type { Cell } from "./intelligence";
import type { Trace } from "./pdf";
import type { Page } from "tesseract.js";

let queue = Promise.resolve();
export function recognize(
  page: PDFPageProxy,
  trace: Trace,
  signal: AbortSignal,
  header = false,
) {
  const job = queue.then(() => scan(page, trace, signal, header));
  queue = job.then(
    () => {},
    () => {},
  );
  return job;
}

async function scan(
  page: PDFPageProxy,
  trace: Trace,
  signal: AbortSignal,
  header: boolean,
) {
  signal.throwIfAborted();
  const base = new URL(import.meta.env.BASE_URL + "ocr/", location.href).href;
  const canvas = document.createElement("canvas");
  let worker: Worker | undefined;
  try {
    trace.stage = "render";
    const raw = page.getViewport({ scale: 1 }),
      scale = 2400 / Math.max(raw.height, raw.width);
    const viewport = page.getViewport({ scale });
    canvas.width = viewport.width;
    canvas.height = viewport.height * (header ? 0.25 : 1);
    await page.render({ canvas, viewport }).promise;
    trace.rendered = true;
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new RangeError()))),
    );
    const image = new Uint8Array(await blob.arrayBuffer());
    canvas.width = 0;
    signal.throwIfAborted();
    // Own the Tesseract.js 6 classic worker from creation so even a failed
    // bootstrap or cancellation before initialize resolves can terminate it.
    trace.stage = "ocr-worker";
    const w = (worker = new Worker(base + "worker.min.js"));
    function run(action: string, payload: object) {
      signal.throwIfAborted();
      let release: () => void;
      return new Promise<unknown>((resolve, reject) => {
        const cancel = () =>
          reject(new DOMException("Cancelled", "AbortError"));
        signal.addEventListener("abort", cancel, { once: true });
        const timer = window.setTimeout(
          () => reject(new Error("Timeout")),
          action === "recognize" ? 90000 : 30000,
        );
        w.onerror = (e) => {
          e.preventDefault();
          reject(new Error());
        };
        w.onmessageerror = () => reject(new Error());
        w.onmessage = ({ data }) => {
          if (data.action !== action) return;
          if (action === "load") trace.stage = "ocr-core";
          if (data.status === "resolve") resolve(data.data);
          if (data.status === "reject") reject(new Error());
        };
        try {
          w.postMessage({ workerId: "local", jobId: action, action, payload });
        } catch (e) {
          reject(e);
        }
        function cleanup() {
          clearTimeout(timer);
          signal.removeEventListener("abort", cancel);
        }
        release = cleanup;
      }).finally(() => release());
    }

    await run("load", {
      options: { corePath: base + "core.js", lstmOnly: true },
    });
    trace.stage = "ocr-language";
    await run("loadLanguage", {
      langs: "eng",
      options: {
        langPath: base,
        cacheMethod: "none",
        gzip: false,
        lstmOnly: true,
      },
    });
    trace.stage = "ocr-init";
    await run("initialize", { langs: "eng", oem: 1, config: {} });
    await run("setParameters", {
      params: { tessedit_pageseg_mode: header ? "11" : "6" },
    });
    trace.stage = "recognition";
    const data = (await run("recognize", {
      image,
      options: {},
      output: { blocks: true, text: true },
    })) as Page;
    const cells: Cell[] = [];
    for (const block of data.blocks ?? [])
      for (const para of block.paragraphs)
        for (const l of para.lines) {
          const text = l.text.trim();
          if (text)
            cells.push({
              text,
              x: l.bbox.x0 / scale,
              y: raw.height - l.bbox.y1 / scale,
              w: (l.bbox.x1 - l.bbox.x0) / scale,
              ocr: true,
              identityOnly: header,
              h: (l.bbox.y1 - l.bbox.y0) / scale,
            });
        }
    return cells;
  } finally {
    canvas.width = 0;
    worker?.terminate();
    page.cleanup();
  }
}
