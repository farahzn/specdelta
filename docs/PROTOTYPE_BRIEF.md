# SpecDelta — Prototype delivery brief

## Purpose
Rapidly prototype a clean, premium, interactive engineering viewer with an end-to-end *upload → identify → inspect → compare → export* user journey. The product model—not dashboards or marketing—is the visual focus.

## Release boundary
- Exactly three cases: Porsche Taycan, Phoenix Contact CHARX, LONGi Hi-MO 9.
- Three display modes: wireframe, solid, X-ray.
- Interactions: orbit, zoom, pan, component selection, isolation, exploded view where model geometry supports it, revision switching.
- Right inspector: current selection, before/after specifications, source/evidence, clear unknowns.
- PDF export: real screenshot/render capture of the selected 3D view, labeled sketch, table of data, source URLs, disclaimers.
- Local-first. No paid API or backend. Deploy through GitHub Pages with Vite base path `/specdelta/`.

## Input truthfulness
1. Uploading a file is not the same as extracting it. Show which data was parsed, matched to a known catalog entry, or loaded from the prepared case-study dataset.
2. On unknown or ambiguous documents, return an unsupported/needs-confirmation result; do not silently assign a model.
3. Do not equate illustrative internal geometry with manufacturer CAD or verified assembly dimensions.
4. Different model variants or measurement conditions must not be conflated into revision comparisons.
5. A single document may support visualization without supporting an old/new comparison.

## Technical architecture

```text
src/
  app/
  features/
    import/
    identification/
    viewer3d/
    specs/
    comparison/
    report/
  domain/
    evidence/
    products/
    components/
  cases/
    taycan/
    charx/
    longi/
  components/
  lib/
  styles/
research/
  automotive-taycan/
  ev-charging-charx/
  solar-longi/
```

Source-aware field schema should capture: `productId`, `revisionId`, `componentId`, `parameter`, `value`, `unit`, `sourceUrl`, `documentTitle`, `page`, `conditions`, `evidenceStatus`, and `geometryStatus`.

## Passes
**Pass 00**: Verify original source PDFs, old/new model numbers, exact parameters, legal permission for downloaded assets, PDF text extraction feasibility.

**Pass 01**: Create React/TS/Vite foundation and first model-first engineering workspace with procedural 3D.

**Pass 02**: Three distinct scenes and component interactions; sample-data comparison clearly marked.

**Pass 03**: Upload/recognition for known examples, real evidence schema and source-linked inspection; no unsupported universal recognition claims.

**Pass 04**: Real PDF report with 3D sketch capture and provenance.

**Pass 05**: GitHub Pages deployment, QA, documentation and later functional extraction engine.

## Acceptance checks
- All three cases load without runtime errors.
- Model is the visual priority at common desktop widths.
- Wireframe, solid, X-ray modes work and preserve selection/orientation.
- PDF report includes actual model sketch, relevant comparison information, source labels and caveats.
- Unknown documents fail gracefully.
- No unsupported evidence presented as fact.
- No third-party copyrighted CAD/models/datasheets committed without permission.
