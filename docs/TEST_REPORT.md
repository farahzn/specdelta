# Pass 03 verification

Local production preview under /specdelta/ with Linux Chromium using SwiftShader. Node 24 and Vite. No physical laptop or mobile GPU benchmark.

- ESLint and strict TypeScript build passed. 26 Vitest checks passed. These include all featured products and the retained CHARX tree, nonempty geometry, finite bounds, 15 and 25 mm bare housing depths, comparison arithmetic, missing and conflicting fields, source presence, saved presets and recognition.
- Run npm run preview on port 4173 then node tests/check.mjs with /usr/bin/chromium. This regenerates screenshots and both PDFs. The script exercises selection from the canvas and tree, visibility, camera presets, zoom, fit, reset, expanded view, mode switching, dataset switching, isolation, restoration, explosion and adaptive comparison layouts, field navigation and dimension labels. It checks overlay availability and operates both sliders.
- Browser checks include multiple generated PDFs, extracted text, empty, locked, corrupt, non-PDF, ambiguous and unrelated input, project reload and deletion. No real manufacturer document corpus was used.
- Inspected [renders](REVIEW.md) at 1440 × 900. Vehicle layouts also checked at 1920 × 1080, 1280 × 720, 1024 × 768 and 390 × 844.
- Inspected the two-page [battery report](example.pdf) and equal-scale geometry in the three-page [frame report](frame-comparison.pdf). Checked selectable text with pdftotext and rendered previews with pdftoppm. The earlier capacity is 93.4 kWh. The charge interval uses 37 and 18 minutes. Frame depth excludes pads.
- Unit coverage includes unverified and unchanged fields, explicit addition and removal evidence, material and assembly tags, zero-based duration scaling and unsupported overlay suppression.
- Vite emitted client directive and bundle size warnings. Software rendering can be slow during shader compilation and PDF capture.
- Manual coverage remains for assistive technologies, device GPUs, gesture combinations, all report permutations and independent manufacturer validation. No deployment of this branch.
