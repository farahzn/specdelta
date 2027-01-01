# specdelta.

**See what changed.**

A visual engineering intelligence workspace for exploring technical specifications and product changes through interactive 3D models.

> **Status:** Research and rapid-prototype planning. No functional application or validated engineering analysis has been released yet.

## What we're building

SpecDelta aims to let users upload technical documents, identify supported products and component revisions, inspect a 3D product model, understand documented changes, and export an evidence-backed report with an annotated technical sketch.

The interface is **model-first**: a spacious 3D workspace with a small component navigator, contextual specification inspector, and revision controls. Visualization modes will include **wireframe**, **solid**, and **X-ray/cutaway**. Users should be able to orbit, zoom, select, highlight, isolate, and inspect components.

### Initial supported case studies

1. **Automotive — Porsche Taycan:** A documented battery/powertrain generation comparison (2023–2024). Product anatomy and internal geometry will be illustrative unless independently verified.
2. **EV charging — Phoenix Contact CHARX:** Charging socket generational changes, focusing on documented installation-depth differences.
3. **Solar — LONGi Hi-MO 9:** Photovoltaic module variants, cell architecture, and electrical-performance comparisons.

These are initial research targets. Manufacturer documentation, exact model pairs, technical source values, individual datasheets, and permitted reusable assets must be independently verified and tracked before being represented as confirmed engineering facts.

### Intended user journey

1. Upload one or more technical specification documents.
2. Extract text and technical fields **on the user's device** where feasible.
3. Attempt to identify a known product, component, and revision; ask for confirmation on uncertainty.
4. Open an interactive 3D anatomy and specification workspace.
5. Explore documented differences, values, evidence, and unknowns.
6. Download a PDF report with captured model sketch, comparisons, citations, and limitations.

### Rapid prototype vs. full functionality

The **rapid prototype** will demonstrate the complete journey using three explicitly supported document families, pre-structured evidence, procedural/simplified 3D models, and clearly labeled unsupported/uncertain states. It must not pretend to have extracted information it did not actually extract.

The later functional implementation will add real document parsing, robust recognition, provenance per field, rules-based comparisons, and validation against genuine manufacturer PDFs. Automatic generation of accurate 3D geometry from arbitrary PDFs is **not** promised. Illustrative geometry must be visibly distinguished from verified manufacturer geometry.

## Planned technology

- React, TypeScript, Vite, Tailwind CSS
- Three.js, React Three Fiber, Drei; procedural geometry and optionally Blender-built GLB assets
- Browser-based PDF processing, local project storage, and PDF report generation
- Static deployment using **GitHub Pages** at the proposed URL: https://farahzn.github.io/specdelta/
- Local-first processing; no paid AI API, user account, or remote document upload required for the initial version

The Pages URL is not yet a deployed application.

## Development principles

- **Visual-first, evidence-first:** the 3D model is the center of the experience, but source-backed data drives the analysis.
- **Never fabricate measurements:** unknown, unavailable, inferred, and measured values are distinguished.
- **Human review:** no automatic engineering safety or compatibility certification.
- **Small scope:** only the three initial examples until the workflow is validated.
- **Privacy:** design for browser-side document handling.
- **Accessible and performant:** desktop-first with responsive fallback.

## Project stages

- [ ] Research packages: exact document versions, parameter values, source URLs, change evidence, asset permissions
- [ ] Interactive three-case-study 3D prototype
- [ ] Upload and supported-case identification flow
- [ ] Component inspector, change comparison, and uncertainty annotations
- [ ] PDF export with a captured sketch and citations
- [ ] Real PDF extraction and evidence verification
- [ ] GitHub Pages deployment and technical QA
- [ ] User research and validation

## Authorship and license

**Created by Farah Zainab.** Copyright © 2027 Farah Zainab.

The repository is **publicly viewable, but not open source in the OSI sense**. It is distributed under the custom **SpecDelta Source-Available License v1.0** in [LICENSE](./LICENSE).

You may inspect and experiment with the code privately for personal, non-commercial purposes under the license. Independent public deployments, redistribution, and commercial use require prior written permission. GitHub platform permissions, third-party rights, and applicable law still apply.

This license is a draft and has not received independent legal review.

## Engineering disclaimer

SpecDelta is an exploratory design and engineering visualization project. It is not a certified technical verification system. Comparisons, illustrative geometries, and generated reports must not be used as sole evidence for safety, compatibility, procurement, or engineering approval.

---
Official repository: https://github.com/farahzn/specdelta
