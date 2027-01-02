# Pass 07 · Investigating original drawings

The baseline at `57f5c78` already scored PDF pages using vector paths, raster size and caption text. It rendered whole pages, navigated to source cells, compared compatible fields and exported the visible pages. The new tools reuse the three-panel workspace, PDF worker, comparison rules, OCR exclusions and report pipeline. The curated 3D viewer remains separate. No new dependencies, hosted services or third-party assets were added.

## Using the workspace

1. Open a PDF. Use **Visuals** for a ranked strip of up to eight likely pages. The page list still reaches every available sheet. A drawing label is a suggestion. The first page in the strip is the highest-ranked candidate.
2. Choose **Focus figure**, a numbered region or **Select area** and drag. Pan by dragging. **Fit** resets pan and zoom. **Full page** restores the original extent. **Readings** remains the default for structured text without visual signals.
3. Choose **Annotate**. Click for a point or text note, or drag for a rectangle, line or dimension reference. Enter a note and optionally link a reading. The U number identifies your mark. Reopen the list to edit its text or link, or delete it. Redraw to move it. Marks are session-only. Leaving the project or reloading clears them. Exported files remain with the recipient.
4. Add a PDF or select a second model. Choose a difference or step with the arrows. Select either value to inspect the original source. Amber identifies source text when coordinates exist. Return via **Source pages**. Sync applies the same screen translation and zoom factor. Printed scale, orientation and datums are independent.
5. Export while viewing the relevant sheets. The report uses the full selected region, independent of temporary pan and zoom. Only marks anchored inside that region are included. Disable annotations for a clean copy. Readings-only exports omit the visual. Manufacturer evidence and personal notes may contain sensitive material.

## Decisions and limits

- `Drawing.tsx` retains one bounded PDF render and a working canvas per displayed sheet. The long edge is 2,500 pixels. Thumbnails render sequentially at 200 pixels while the navigator is open. The PDF loader retains existing abort, worker disposal and object URL cleanup paths.
- `visual.ts` projects ink rows on a small sample of a scored page and groups them across whitespace. Captioned drawing pages allow larger gaps between projections. This cannot reliably separate columns, borders, logos, charts and captions. The whole source stays available. A suggestion can omit context. Inspect the complete page before relying on it.
- Marks use normalized page coordinates keyed by file URL, page and model or selected pair. Crop, display and export share the same transform. Changing a pair can change which marks are visible. Blue U labels identify user references. No pixel measurement, verified spatial inference, document overlay or reveal is offered. These fixtures lack a validated common registration and reliable semantic callout mapping.
- `open.ts` accepts a single explicitly ordered millimetre envelope spanning model columns with all three values present on a unique mechanical drawing page marked in mm. This is a conservative layout heuristic. The evidence link points to the original tuple. Repeated numbers alone cannot assign a drawing position. Check scope, tolerance and the source page. Unsupported orders, ambiguous rows and OCR tuples are omitted.
- Same-source selections initially share one page. This avoids duplicate imagery and does not prove common geometry. Different pages can be selected individually. Performance and electrical comparisons reuse the existing field conditions, deltas and Readings bars. Suspect OCR remains in review. Local OCR cannot drive an automatic delta.

## Private acceptance fixtures

Use manufacturer originals outside the repository. No permission to redistribute the source PDFs or their figures is assumed. The following comparisons are between products or catalogue variants, with no established revision chronology.

| Local file | Source and check |
| --- | --- |
| hh.pdf | [Delta AFB1212HH](https://www.delta-fan.com/Download/Spec/AFB1212HH.pdf) · page 6 drawing, editable rectangle, OCR review, source jump and report |
| supply.pdf | [MEAN WELL LRS-350](https://www.meanwell.com/Upload/PDF/LRS-350/LRS-350-SPEC.PDF) · eight models, shared page 4, 3.3 V to 12 V, +8.7 V |
| LRS-50.pdf | [MEAN WELL LRS-50](https://www.meanwell.com/Upload/PDF/LRS-50/LRS-50-SPEC.PDF) · LRS-50-12, 99 × 82 × 30 mm |
| LRS-150.pdf | [MEAN WELL LRS-150](https://www.meanwell.com/Upload/PDF/LRS-150/LRS-150-SPEC.PDF) · LRS-150-12, 159 × 97 × 30 mm |

The last two families have different case drawings on page 4 and explicit envelope rows on page 2. Nominal length increases by 60 mm (60.61%), width by 15 mm (18.29%) and height is unchanged. The drawings state ±1 mm tolerance. The delta compares nominal values only. These two catalogues are fixtures, not additional curated examples.

Run `npm run build` and `npm run preview`. Set SPECDELTA_FIXTURES to the directory above and optionally SPECDELTA_OUTPUT to a private output directory. Run `node tests/drawings.mjs chromium` and `node tests/drawings.mjs webkit` with Playwright and pdftotext available. The script also generates a text-only motor sheet and an unrelated agenda. See the existing native, reliability, manufacturer, uploads, check and pump scripts for regression coverage.

## Local verification

- Node 24 production build and lint succeeded. All 58 unit tests passed, including reverse drag bounds and envelope rejection cases.
- Chromium 156 and Playwright WebKit 27.2 passed the five-case drawing workflow, export with and without marks, source navigation, 390 px overflow check, real Delta and MEAN WELL reliability tests, and failure recovery tests. Native Safari was unavailable on Linux.
- Chromium passed the existing Taycan, Noctua, LONGi and Pedrollo browser scripts, including Noctua overlay and reveal, pump isolation, performance comparisons, mobile layouts and export. The private Noctua acceptance upload passed. Manufacturer checks returned 14 readings for the slim fan and 31 for the detailed specification. The native tests also passed for the six existing private document cases and generated inputs.
- Visual inspection of browser captures and rendered report pages exposed a split mechanical projection and an oversized comparison strip. The revised drawing grouping and compact controls were inspected again. A slow OCR run under concurrent 3D load exceeded the initial 30-second harness timeout. The drawing suite uses the existing reliability suite's 120-second allowance. The app timeout and extraction safeguards are unchanged.
- Images and generated reports containing manufacturer figures are kept outside the public source tree. No GitHub Pages deployment is part of this review.
