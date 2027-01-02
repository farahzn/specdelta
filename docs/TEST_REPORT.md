# Pass 06.2 verification

[Identity, scope, source documents and blind evaluation](PASS062.md). Lint, TypeScript, Vite and 55 unit checks passed. Chromium and Playwright WebKit both opened the two target PDFs from the production build under /specdelta/. They checked worker paths, the HH drawing and exact identifier, review exclusion, LRS selections, page-linked readings, PDF download and extracted report text. Generated Chromium recovery cases passed. Earlier manufacturer expectations matched, including 14 and 31 fields for the original Noctua pair. The native document suite passed for the six earlier document cases and generated inputs. The separate ST L78 trial failed identity and reading accuracy. Native macOS Safari remains unverified.

# Pass 06.1 verification

See [PDF reliability](RELIABILITY.md) for the control experiment, browser coverage, negative tests and remaining limitations. The private fixture suite and generated browser tests run separately from GitHub Actions.

# Pass 06 verification

- The example and pump Chromium suites passed. They exercised all four interactive projects, solid and technical views, selection, isolation, camera controls, changes only, overlays, reveal, synchronized comparisons, reports, presets, upload errors and responsive sizes.
- The earlier branch returned no records for the Delta approval PDF and passed 39 unit checks. The new release candidate passed 44 checks, ESLint, TypeScript and the Pages production build. Vite retained its large viewer chunk and Lucide directive warnings.
- The [trial register](PASS06.md) describes the documents, manually inspected values, visual selection, missed fields and blind results. The native Chromium suite checked the Delta, MEAN WELL, Victron EV, Pedrollo CP, Victron solar and stepping motor documents with neutral filenames. It verified same-origin requests, page navigation, zoom, drag, fit, side-by-side value inspection and downloads. All six exported PDFs included a source page. Reports can include page images and must be handled as private material.
- Generated tests exercised a text-only comparison, contradiction after adding a file, an unrelated agenda and an image-only PDF. The scan opened in visual mode without inventing fields. Additional checks covered the 390 px inspector.
- The earlier six manufacturer fixtures matched all 100 baseline expectations. The 14 and 31 fields of the exact 05.1 pair matched. Chromium opened the pair in both orders, with original names and anonymous names. The original-name trial also switched between 3D and pages. The generated speed edits changed both inspector and report deltas, and explicit change notices retained their previous and updated readings.
- Local tests used Chromium with software WebGL. This is not a hardware performance or accessibility certification. Private documents are not available to the public GitHub Actions runner. CI covers lint, unit checks and the Pages build.

# Pass 05.1 verification

The [private acceptance pair](MANUFACTURERS.md#pass-051--private-mixed-format-acceptance) reproduced a padded versus unpadded conflict on the previous release. The detailed table had no extracted performance readings. The acceptance run now checks all 14 slim and 31 detailed fields, source pages, absence of conflicts and the two comparison directions. The original filenames and anonymous copies worked in Chromium. The report contained the nominal +10 mm change, both sets of ratings and page 8 conditions. No performance delta was inferred. The six previous manufacturer files still matched the 100 baseline expectations.

Lint, production build and 39 unit checks passed. The browser acceptance suite also changes synthetic RPM values and checks that only the correct column drives each difference. Manufacturer PDFs, private reports and page previews are excluded from Git. These tests cover selected layouts and do not establish universal extraction accuracy.

# Pass 05 verification

Local Node 24, production preview under /specdelta/, Linux Chromium with SwiftShader. The browser suites passed for the existing examples (node tests/check.mjs and node tests/pump.mjs), including navigation, visualization, report creation, error handling and mobile layouts. Family-only input stays unresolved. The historical notes below describe the previous importer.

- npm run lint, npm test (36 checks) and npm run build passed.
- With SPECDELTA_FIXTURES set to the private folder named as in the [manifest](MANUFACTURERS.md), run node tests/manufacturer.mjs. Six genuine PDFs produced 14 records and matched all 100 selected expectations. This measures selected fields only.
- With the same environment and preview running on port 4173, run node tests/uploads.mjs. Renamed files, single and paired fans, page preview, pump head at 36 m³/h, solar bin switching, Porsche capacity, structured fallback and synthetic change notice passed. No external requests were observed during this workflow.
- Synthetic speed edits from 1721 to 1789 rpm against 2011 rpm changed the inspector and exported delta from +290 to +222 rpm. Missing airflow stayed absent. Checked exported text and reviewed the four-page [report](upload.pdf).
- See [limitations](IMPLEMENTATION_STATUS.md). Synthetic checks cannot establish general change notice accuracy. No OCR, mobile hardware or unrestricted catalogue coverage was tested.

## Historical · Pass 04 verification

Local production preview under /specdelta/ with Linux Chromium using SwiftShader. Node 24 and Vite. No physical laptop or mobile GPU benchmark.

- ESLint and strict TypeScript build passed. 30 Vitest checks passed. These include all featured products and the retained CHARX tree, nonempty geometry, finite bounds, 15 and 25 mm bare housing depths, comparison arithmetic, missing and conflicting fields, source presence, saved presets and recognition.
- Run npm run preview on port 4173 then node tests/check.mjs with /usr/bin/chromium. This regenerates screenshots and both PDFs. The script exercises selection from the canvas and tree, visibility, camera presets, zoom, fit, reset, expanded view, mode switching, dataset switching, isolation, restoration, explosion and adaptive comparison layouts, field navigation and dimension labels. It checks overlay availability and operates both sliders.
- Browser checks include multiple generated PDFs, extracted text, empty, locked, corrupt, non-PDF, ambiguous and unrelated input, project reload and deletion. The separate pump qualification also used the manufacturer PDF.
- Inspected [renders](REVIEW.md) at 1440 × 900. Vehicle layouts also checked at 1920 × 1080, 1280 × 720, 1024 × 768 and 390 × 844.
- Inspected the two-page [battery report](example.pdf) and equal-scale geometry in the three-page [frame report](frame-comparison.pdf). Checked selectable text with pdftotext and rendered previews with pdftoppm. The earlier capacity is 93.4 kWh. The charge interval uses 37 and 18 minutes. Frame depth excludes pads.
- Unit coverage includes unverified and unchanged fields, explicit addition and removal evidence, material and assembly tags, zero-based duration scaling and unsupported overlay suppression.
- Vite emitted client directive and bundle size warnings. Software rendering can be slow during shader compilation and PDF capture.
- Manual coverage remains for assistive technologies, device GPUs, gesture combinations, all report permutations and independent manufacturer validation. No deployment of this branch.

## Pass 04 pump checks

- Use the production preview at /specdelta/ on port 4173. Run `node tests/pump.mjs` to capture both variants, geometric modes, wireframe, X-ray, explosion, material comparison, isolation, shaft, performance, report and phone layout. Keep the same production build running throughout to preserve lazy-loaded asset URLs.
- Tested the 50 Hz manufacturer sheet separately in Chromium. Extracted model F 40/160A produced a possible match requiring confirmation. The maker logo did not supply text. A synthetic PDF with the manufacturer and model tests explicit identification. Neither route turns uploaded numbers into verified fields.
- Unit checks cover inlet datum, overall length, delivery height, shaft diameter and base height for both assemblies, exclusion of the AR suffix, available overlays, textual classifications and matched head.
- Reviewed the rendered [pump PDF](pump.pdf) with Poppler. Four pages cover solid and technical sketch, X-ray and equal-scale pair, the 36 m³/h comparison and 14 readings, then evidence and limitations. Only supported readings carry numerical differences.
- Reviewed [industrial screenshots](REVIEW.md) and corrected opaque context after wireframe selection. No hardware frame-rate or physical fit validation. The manufacturer document remains outside the repository.
- The desktop-to-phone test initially found that the inspector covered the controls. After adding responsive panel handling, the same browser sequence reached the mobile performance view at 390 × 844.
