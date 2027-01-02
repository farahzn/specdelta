// © 2027 Farah Zainab
export type Part = { name: string; points: Float32Array };
export type Model = {
  parts: Part[];
  size: number[];
  format: "STL" | "OBJ" | "GLB";
  triangles: number;
};
export type Media = { kind: "image" } | { kind: "model"; model: Model };
export type Asset = { file: string; url: string; model: Model };
export type Bundle = {
  keys: string[];
  names: string[];
  models: Asset[];
  group: string;
};
export const units = { mm: 1, cm: 10, m: 1000, in: 25.4 };
export type Unit = keyof typeof units | "";
export function extent(asset: Asset, unit: Unit) {
  return unit ? asset.model.size.map((x) => x * units[unit]) : undefined;
}
export const lengthText = (n: number) => String(+n.toPrecision(6));
export function differences(a?: number[], b?: number[]) {
  if (!a || !b) return [];
  return a.map((v, i) => {
    const delta = b[i] - v;
    return (
      "XYZ"[i] +
      " · " +
      lengthText(v) +
      " → " +
      lengthText(b[i]) +
      " mm · Δ " +
      lengthText(delta) +
      " mm" +
      (v ? " (" + lengthText((100 * delta) / v) + "%)" : "")
    );
  });
}
export async function loadMedia(
  file: File,
  url: string,
  signal: AbortSignal,
  status: (message: string) => void,
): Promise<Media> {
  const ext = file.name.split(".").pop()!.toLowerCase();
  if (!file.size) throw Error("Empty file");
  if (!/^(stl|obj|glb|png|jpe?g|webp)$/.test(ext))
    throw Error(
      "Unsupported format. Use PDF, STL, OBJ, GLB, PNG, JPEG or WebP.",
    );
  if (file.size > 24 * 1024 * 1024)
    throw Error("File exceeds the 24 MiB media limit.");
  if (/^(png|jpe?g|webp)$/.test(ext)) {
    const header = await file.slice(0, 1048576).arrayBuffer();
    signal.throwIfAborted();
    try {
      checkRaster(header, ext);
    } catch (e) {
      if (e instanceof RangeError) throw Error("Truncated image header.");
      throw e;
    }
    status("Checking reference image…");
    const image = new Image();
    image.src = url;
    const stop = () => image.removeAttribute("src");
    signal.addEventListener("abort", stop);
    try {
      await image.decode();
      if (image.naturalWidth * image.naturalHeight > 16000000)
        throw Error("Image exceeds 16 megapixels.");
    } finally {
      stop();
      signal.removeEventListener("abort", stop);
    }
    return { kind: "image" };
  }
  status("Reading geometry…");
  const bytes = await file.arrayBuffer();
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./mesh.worker.ts", import.meta.url), {
      type: "module",
    });
    const cancel = () => finish("Import cancelled.");
    const timer = setTimeout(
      () => finish("Import timed out. Use a smaller mesh."),
      30000,
    );
    function finish(error?: string, model?: Model) {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      worker.terminate();
      if (model) resolve({ kind: "model", model });
      else reject(Error(error));
    }
    worker.onerror = () =>
      finish("Geometry worker unavailable. Retry with a smaller model.");
    worker.onmessage = ({ data }) =>
      data.stage ? status(data.stage) : finish(data.error, data.model);
    signal.addEventListener("abort", cancel);
    worker.postMessage({ bytes, ext }, [bytes]);
  });
}
// Reject oversized raster headers before asking a browser decoder to allocate pixels.
export function checkRaster(bytes: ArrayBuffer, ext: string) {
  const d = new DataView(bytes),
    u = (i: number) => d.getUint8(i),
    s = String.fromCharCode(
      ...new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)),
    );
  let w = 0,
    h = 0;
  if (
    ext === "png" &&
    s.startsWith("\x89PNG\r\n\x1a\n") &&
    s.endsWith("IHDR")
  ) {
    w = d.getUint32(16);
    h = d.getUint32(20);
  } else if (
    ext === "webp" &&
    s.startsWith("RIFF") &&
    s.slice(8, 12) === "WEBP"
  ) {
    if (s.endsWith("VP8X")) {
      if (u(20) & 2) throw Error("Animated WebP is unsupported.");
      w = 1 + (d.getUint32(24, true) & 0xffffff);
      h = 1 + (d.getUint32(26, true) >>> 8);
    } else if (s.endsWith("VP8 ")) {
      w = d.getUint16(26, true) & 16383;
      h = d.getUint16(28, true) & 16383;
    } else if (s.endsWith("VP8L")) {
      const n = d.getUint32(21, true);
      w = 1 + (n & 16383);
      h = 1 + ((n >>> 14) & 16383);
    }
  } else if (/^jpe?g$/.test(ext) && s.startsWith("\xff\xd8\xff")) {
    let i = 2;
    while (i + 9 < d.byteLength && u(i) === 255) {
      if (u(i + 1) === 255) {
        i++;
        continue;
      }
      if ([192, 193, 194].includes(u(i + 1))) {
        h = d.getUint16(i + 5);
        w = d.getUint16(i + 7);
        break;
      }
      const n = d.getUint16(i + 2);
      if (n < 2) break;
      i += 2 + n;
    }
  }
  if (!w || !h) throw Error("Invalid or unsupported image header.");
  if (w * h > 16000000 || Math.max(w, h) > 16384)
    throw Error("Image exceeds 16 megapixels or 16,384 px per side.");
}
