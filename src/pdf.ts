import "core-js/modules/es.promise.with-resolvers.js";
import workerUrl from "./pdf-worker.ts?worker&url";
import type { PDFDocumentProxy } from "pdfjs-dist";

const messages = {
  file: "File read failed. Select the local file again.",
  module: "PDF reader unavailable. Reload the application.",
  worker: "PDF worker could not start. Reload and retry.",
  parse: "This PDF could not be opened.",
  page: "Page unavailable. Try opening the original.",
  text: "Text extraction incomplete.",
  operators: "Page graphics could not be inspected.",
  visual: "Visual detection incomplete.",
  identity: "Product identification unavailable.",
  extraction: "Specification extraction incomplete.",
  render: "Page unavailable. Open the source PDF.",
  "ocr-worker": "Local OCR worker could not start.",
  "ocr-core": "Local OCR engine unavailable.",
  "ocr-language": "English OCR data unavailable.",
  "ocr-init": "Local OCR could not start.",
  recognition: "Text recognition incomplete. Check the original.",
  workspace: "Workspace unavailable. Open the original PDF.",
  cleanup: "Document cleanup incomplete.",
  application: "Document processing encountered an unexpected error.",
};
export type Stage = keyof typeof messages;
export class Trace {
  stage: Stage = "application";
  page?: number;
  opened = false;
  rendered = false;
  issue(error: unknown) {
    const name = error instanceof Error ? error.name : "Error";
    const detail = error instanceof Error ? error.message : String(error);
    const message =
      /unsupported encryption|unknown encryption|unsupported crypt|unknown crypt|unsupported security handler/i.test(
        detail,
      )
        ? "Unsupported encryption. Choose a decrypted copy."
        : name === "PasswordException"
          ? "Password protected. Choose an unlocked copy."
          : name === "InvalidPDFException"
            ? "Unable to read PDF. Invalid or damaged PDF."
            : /^(RangeError|QuotaExceededError|ResourceLimit)$/.test(name) ||
                /out of memory|allocation failed|canvas area|memory limit/i.test(
                  detail,
                )
              ? "Resource limit reached. Try a smaller document."
              : messages[this.stage];
    const ua = navigator.userAgent;
    console.warn("SpecDelta PDF", {
      stage: this.stage,
      page: this.page,
      opened: this.opened,
      rendered: this.rendered,
      browser:
        ua.match(/(?:Edg|Chrome|Firefox|Version)\/[\d.]+(?= Safari|$)/)?.[0] ??
        ua.match(/AppleWebKit\/[\d.]+/)?.[0] ??
        "other",
      name: /^(?:Type|Range|Abort|Network|Security|QuotaExceeded|Syntax|Unknown|Operation)?Error$|^(?:InvalidPDF|Password|UnknownError)Exception$|^ResourceLimit$/.test(
        name,
      )
        ? name
        : "Error",
      message,
    });
    return (this.page ? "Page " + this.page + " · " : "") + message;
  }
}
export async function withPdf(
  bytes: ArrayBuffer,
  trace: Trace,
  signal: AbortSignal,
  process: (pdf: PDFDocumentProxy) => Promise<void>,
) {
  trace.stage = "module";
  const lib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  signal.throwIfAborted();
  trace.stage = "worker";
  // Own the port. A failed implicit PDF.js worker permanently switches
  // subsequent opens in this tab to the main-thread fallback.
  const port = new Worker(workerUrl, { type: "module" });
  let worker: InstanceType<typeof lib.PDFWorker> | undefined;
  let task: ReturnType<typeof lib.getDocument> | undefined;
  let timer: number | undefined;
  let stop!: (reason: Error) => void;
  const stopped = new Promise<never>((_, reject) => {
    stop = reject;
  });
  const cancel = () => stop(new DOMException("Cancelled", "AbortError"));
  signal.addEventListener("abort", cancel, { once: true });
  port.onerror = (e) => {
    e.preventDefault();
    trace.stage = "worker";
    stop(new Error());
  };
  port.onmessageerror = () => {
    trace.stage = "worker";
    stop(new Error());
  };
  try {
    const ready = new Promise<void>((resolve, reject) => {
      timer = window.setTimeout(() => reject(new Error("Timeout")), 20000);
      port.onmessage = ({ data }) => {
        if (data.action === "ready") resolve();
      };
    });
    await Promise.race([ready, stopped]);
    clearTimeout(timer);
    port.onmessage = null;
    signal.throwIfAborted();
    worker = lib.PDFWorker.create({ port });
    trace.stage = "parse";
    task = lib.getDocument({
      data: new Uint8Array(bytes),
      worker,
      useWasm: false,
      useSystemFonts: true,
      verbosity: 0,
    });
    const pdf = await Promise.race([task.promise, stopped]);
    trace.opened = true;
    await Promise.race([process(pdf), stopped]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    try {
      const closing = task?.destroy();
      if (signal.aborted || trace.stage === "worker")
        void closing?.catch(() => {});
      else await closing;
    } catch (e) {
      const cleanup = new Trace();
      cleanup.stage = "cleanup";
      cleanup.issue(e);
    } finally {
      worker?.destroy();
      port.terminate();
    }
  }
}
