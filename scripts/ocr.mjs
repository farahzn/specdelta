// Bundle local worker assets under the Pages base path, including in dev.
import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
await mkdir("public/ocr", { recursive: true });
for (const [src, file] of Object.entries({
  "tesseract.js/dist/worker.min.js": "worker.min.js",
  "tesseract.js/dist/worker.min.js.LICENSE.txt": "worker.min.js.LICENSE.txt",
  "tesseract.js/LICENSE.md": "tesseract-license.md",
  "tesseract.js-core/LICENSE": "core-license.txt",
  "tesseract.js-core/tesseract-core-lstm.wasm.js": "core.js",
}))
  await copyFile("node_modules/" + src, "public/ocr/" + file);
await writeFile(
  "public/ocr/eng.traineddata",
  gunzipSync(
    await readFile(
      "node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
    ),
  ),
);
