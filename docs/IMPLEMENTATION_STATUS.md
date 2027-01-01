# Pass 06 scope

[Document and visual trials](PASS06.md) describe the generic workspace, limited local OCR, tested manufacturer layouts, missed fields and blind-test false positives. Source pages are the fallback when readings or visualization labels are uncertain.

## Earlier Pass 05 scope

[Extraction coverage](MANUFACTURERS.md) is limited to tested fields and layouts. Reordered columns, wrapped cells, translation and ambiguous units can omit or misassociate readings. Check the source page before use. Document dates alone do not establish revisions. ECN coverage uses synthetic fixtures only.

**Implemented and tested** — [QA](TEST_REPORT.md) covers the four featured scenes, selection, comparison layouts, several camera operations, local display preferences, recognition and PDF export. [Qualification](QUALIFICATION.md) identifies source scopes and measurement conditions.

**Partial coverage** — Other report combinations, touch gestures, complex PDF layouts, non-Latin PDF fonts, storage denial, accessibility and WebGL loss need broader device testing. Large files can use substantial memory. Removing a pending import discards its result without cancelling parsing. Local presets retain mode, part and version only. The original socket remains accessible through legacy saved projects.

**Illustrative** — The vehicle silhouette, interior, assembly count and placement, fan internals and photovoltaic stack are schematic. No manufacturer CAD, certified clearances or engineering measurements. The frame overlay shows the published depth envelope only. Shared illustrative geometry on automotive and solar limits comparison to ratings and assembly highlights. Neither pair establishes geometric equivalence. The annotations point at group centers. A complex group can have an anchor between its parts. The pump adds verified material and seal designations. Component additions and removals retain synthetic coverage. Only the pump drawing dimensions in the inspector are verified. Exploded offsets, bearings, vanes, windings and casting surfaces are illustrative. Material shading is indicative.

**Outside this pass** — Photorealistic scanned or CAD-validated surfaces, exact model-year geometry, independent split cameras, OCR, universal table extraction and arbitrary cross-family comparison. A closer configurator match needs licensed surface data or further artist modeling with dimensioned references. Validate sources and exact configurations independently before any engineering use.

**Deployment** — Review branch only. Approved main publishes through GitHub Pages following the checks described in README.
