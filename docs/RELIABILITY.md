# PDF reliability · Pass 06.1

## What failed

The production entry bundle matched the local build of commit `74eec35418186fc7c13d93560ce553f2044dcfba`. Its reader caught exceptions across the whole pipeline and reported possible file damage for everything except passwords. A successful native PDF preview does not exercise the web application's JavaScript engine, PDF.js or workers.

The two original Safari uploads and an exception log from that Mac were unavailable. These are the official files used locally, with SHA-256 fingerprints for comparison.

| Document | Pages | SHA-256 |
| --- | ---: | --- |
| [Delta AFB1212HH](https://www.delta-fan.com/Download/Spec/AFB1212HH.pdf) | 7 | `34f72e1b710cd4bd3ac49799deaef4fa4d67065da3b8a562b1fabd27dc830778` |
| [MEAN WELL LRS-350](https://www.meanwell.com/Upload/PDF/LRS-350/LRS-350-SPEC.PDF) | 4 | `ac3e7b8d27dcd72277b6bdbb208586a2343a635edf1ff578fffd131a31713f6f` |

Both opened on the baseline in stock Playwright WebKit 27.2 and Chromium 156 on Linux. For the control, the local baseline catch logged the exception type and stack before translation. Removing Promise.withResolvers and Promise.try from the window before startup produced the same first exception for **each** file in both engines. PDF.js threw `TypeError: Promise.withResolvers is not a function` during loading-task construction in getDocument, after reading bytes and before parsing, inspecting or rendering any page. The old UI then advised checking for damage. This identifies a reproducible compatibility defect. The browser version, bytes and first exception on the reported Mac remain unknown. No native Safari, macOS or Edge run is claimed.

The [API compatibility table](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers#browser_compatibility) gives context for older engines. The controlled test removes specific APIs and does not emulate a full older browser.

## Changes and independent decisions

- Use the matching PDF.js compatibility builds plus the missing Promise.withResolvers polyfill in both window and module worker. Bootstrap a fresh worker and wait for its ready signal for up to 20 seconds. In fault testing, blocking the implicit worker put PDF.js into main-thread fallback mode even after restoring the script. Explicit worker ownership restores retry in the same tab.
- Import, file read, worker, parse, page load, text, operators, visual classification, identity, extraction, rendering, OCR, workspace and cleanup have separate diagnostics. The local console receives an allowlisted name, fixed message, browser token, page index and opened/rendered flags for the current attempt. No filenames, file data, raw exceptions, paths or stack traces enter this logger. InvalidPDFException alone leads to an invalid/damaged diagnosis. Password and unsupported encryption have separate advice.
- Source pages use local blob bytes and the same reader as upload. Unrecognized text can open via **Open document pages**. A failed page keeps its number and does not shift provenance. The source link still opens the original. Preview and evidence canvases have 2500 and 900 pixel long edges. A conservative 128 MiB file limit applies before reading. Analysis and navigation cover the first 300 pages, with a notice for longer documents. Visual inspection samples the first 24. These limits cannot prevent every browser memory failure.
- If the text already produced readings or a specialist match, skip OCR. Otherwise try the first textless page with over 500 paths or a significant raster image. English only, 2400 pixels on the long edge, one OCR job at a time. This heuristic may select a photograph or miss mixed text/image pages. Remove cancels the job. The same-origin classic worker uses the pinned Tesseract.js 6 message protocol so it can be terminated before initialization finishes. Recheck that protocol and PDF.js readiness when upgrading. Each setup step has a 30-second deadline and recognition has 90 seconds. No external OCR or recognition fallback is used.
- Keep manufacturer documents, screenshots and reports containing their material outside the repository. Check source text and qualifiers before using any OCR result.

## Browser verification

The candidate was served from a production build under `/specdelta/`. Chrome for Testing 161 is the additional Chromium-family browser. Successful runs exercise file selection, module loading, PDF worker startup, preview navigation, local OCR and a downloaded LRS-350 report checked with pdftotext. Network assertions limit HTTP requests to GETs under the local base URL. The PDF module, worker, classic OCR script and core returned JavaScript MIME types. English data loaded as binary. Cached WebKit revalidation can return 304 after the initial 200. No unhandled page exceptions occurred on the successful fixture runs.

The existing GitHub Pages installation returned 200 for its PDF worker (text/javascript), OCR worker and embedded-WASM core (application/javascript) and English data (application/octet-stream). The candidate worker has a new hashed URL. It has only been served locally pending review. Production has not been changed.

| Case | Observations |
| --- | --- |
| Delta HH | Pages 1–6 have outlined lettering, with 5,055 paths on page 1. Page 7 has selectable text. Local OCR on page 1 produced nine provisional fields. Page 6 opened as the drawing. The exact model remained unidentified. No filename or prepared data supplied an identity. |
| Delta SH-R00 | Eight readings, including 12 VDC and 3400 R.P.M., with OCR on page 2, original drawing on page 7, pan, zoom and export. |
| LRS-350 | Eight selectable variants, six readings on the initial model, page 4 mechanical drawing, variant selection and export. |
| Noctua original mixed pair | 14 and 31 extracted fields, both upload orders, 15 versus 25 mm nominal, padded depth separate, performance and humidity qualifiers, four non-comparable rows, 3D and report checks. |

## Repeat locally

Run npm ci, npm run lint, npm test and npm run build. Start npm run preview on localhost port 4173. Use a second terminal with Chromium at /usr/bin/chromium, Playwright browsers installed and pdftotext on PATH. The fixture directory must be private and contain hh.pdf and supply.pdf. Keep SPECDELTA_OUTPUT outside the repository.

```sh
node tests/reliability.mjs
for engine in chromium chrome webkit; do
  SPECDELTA_FIXTURES=/private/fixtures node tests/reliability.mjs "$engine"
done
SPECDELTA_FIXTURES=/private/fixtures node tests/reliability.mjs webkit --compat
```

With no fixture directory the suite generates empty, invalid, locked, unrelated, multi-page, raster and 301-page inputs. It blocks worker requests, checks retry, injects operator and page failures into the browser copy of PDF.js, tests anonymous readings, and verifies OCR recovery and cancellation. The injected module patterns are tied to the current minified build. The app has no test-only routing or failure flags.

## Candidate results

The stock WebKit 27.2, Chromium 156 and Chrome for Testing 161 runs each opened both manufacturer files, selected the drawings, found eight LRS variants, produced the nine provisional HH readings and downloaded the LRS report. All three passed the local resource and page error assertions. Chromium's generated suite also passed a forced page-two canvas failure followed by a successful page-one render, blocked OCR startup after successful rendering, rejected recognition, worker cancellation and the other negative cases above. Only the intentional blocked requests failed. No unsupported-encryption manufacturer fixture or actual device out-of-memory condition was available. The page cap was tested with 301 generated pages.

Lint, production build and 44 unit checks passed. The six earlier manufacturer fixtures matched their published regression expectations. The original Noctua pair and Delta SH-R00 and LRS-350 browser checks were repeated after changing worker ownership. The native document suite also exercised the earlier additional fixtures and generated inputs. CI checks the repository build, lint and unit tests independently. It has no private source PDFs.
