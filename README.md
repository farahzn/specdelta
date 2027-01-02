# specdelta.

**See what changed.** 0.8.0-alpha · Visual engineering product intelligence

Upload specifications, drawings and 3D models. Understand the product. See what changed.

[Multi-format workspace, supported files and validation](docs/pass08.md) · Open a PDF, STL, OBJ, static GLB, PNG, JPEG or WebP. Use **Evidence** to confirm which files belong to each product. A filename match is only a suggestion. Confirm the units of STL and OBJ meshes to compare bounding boxes. Use **Pin for report** on a source page before returning to **3D model** to export both views.

[Interactive technical drawings and visual comparison](docs/pass07.md) · Choose **Visuals** to browse candidate pages. Use **Focus figure** or drag with **Select area**, then **Annotate**. Select a reading to inspect its source. Use **Source pages** to return to the comparison. PDF export can include the visible regions and your annotations. Uploaded files and notes remain in memory until you leave the project or reload.

[Identity, evidence and blind test results](docs/PASS062.md) · [PDF reliability and browser coverage](docs/RELIABILITY.md) · [Pass 06 trials and limitations](docs/PASS06.md) · [Pass 05.1 mixed-format acceptance and limitations](docs/MANUFACTURERS.md#pass-051--private-mixed-format-acceptance)

[Entry](docs/screens/entry.png) · [Taycan](docs/screens/taycan.png) · [Noctua](docs/screens/noctua.png) · [Hi-MO 9](docs/screens/longi.png) · [Pedrollo F](docs/screens/pump.png) · [Pump PDF](docs/pump.pdf) · [Example PDF](docs/example.pdf)

Drop one or more text-based product specification PDFs. Inspect a single model, compare compatible uploads or select two variants from a catalogue. Open Source text to check a reading against its page. Reports can include filenames and evidence excerpts. Only explicitly opened examples use prepared readings. Local presets apply to examples.

Extraction supports selected layouts and fields. Family names alone cannot supply specifications. Select a source page, zoom and pan to inspect drawings or images. Add files to an open upload. Local English OCR can inspect one full page and up to three additional headers. Select a linked reading to check its source. OCR values are provisional. Complex multi-page semiconductor tables can produce false identities and readings. Remove a file to cancel. Use Open document pages if recognition finds no technical information. Check every extracted reading against its source. See [validated documents and expected readings](docs/MANUFACTURERS.md), [workflow screenshots](docs/REVIEW.md), [sample upload report](docs/upload.pdf) and [data flow](docs/ARCHITECTURE.md).

Drag to orbit, right-drag to pan and scroll to zoom. Pick parts in the model or tree. Use the layer button to explode the assembly and the view menu for standard orientations. Compare changes in the inspector. Export solid, wireframe, X-ray or current layout views together as a PDF.

Curated geometry is illustrative. Imported models show the supplied surfaces with display colors. Differences describe the supplied numbers only. See [research](research) and [implementation status](docs/IMPLEMENTATION_STATUS.md) before interpreting them. Documents are processed in browser memory. One local preset per family stores selection, mode and comparison tab. Return home and use the trash button to delete it. Reports may contain the uploaded filename.

Use the arrows above the model to step through documented differences. The star marks the recommended view. Performance links a rating to its assembly and sources. Changes only highlights one field at a time. Noctua also offers equal-scale side-by-side views, a draggable reveal and an overlay for bare frame depth. Review the [qualification notes](docs/QUALIFICATION.md) and [visual comparisons](docs/REVIEW.md).

## Industrial machinery

Compare Pedrollo F 40/160A and F 50/200A at 50 Hz. Select Overall length to see the shared datum, Shaft for the seal seat, or Impeller for the material. The performance view compares head only at matching flow rates. [Qualification and manufacturer data](research/pump/sources.md) · [Visual review](docs/REVIEW.md).

## Run locally

Use Node 24, npm and a current browser with WebGL 2.

    npm ci
    npm run dev
    npm run lint
    npm run test
    npm run build
    npm run preview

Open /specdelta/ on the printed server URL. Stop each foreground server with Ctrl+C. See [QA](docs/TEST_REPORT.md), [architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN_SYSTEM.md) and [third-party notices](THIRD_PARTY_NOTICES.md).

## Repository owner deployment

1. In farahzn/specdelta open Settings → Pages → Build and deployment → Source → GitHub Actions. Allow GitHub Actions under Settings → Actions → General.
2. Review the pull request and checks. Only after approval, merge into main.
3. In Actions open Check and publish SpecDelta. Inspect check and deploy. To retry, choose Run workflow on main. The deploy job requires Pages write and OIDC token write. The github-pages environment may require owner approval.
4. Visit https://farahzn.github.io/specdelta/ after the deploy succeeds. Refresh, import a test PDF, check the worker and assets load under /specdelta/ and export a sketch.

## Authorship and license

**Created, designed and developed by Farah Zainab.**

AI-assisted software implementation using OpenAI Codex.

Copyright © 2027 Farah Zainab, subject to applicable third-party rights.

[Contribution record](CONTRIBUTIONS.md) covers product strategy, research, interaction design, architecture decisions, implementation direction, development, review and testing.

The repository is **publicly viewable, but not open source in the OSI sense**. It is distributed under the custom **SpecDelta Source-Available License v1.0** in [LICENSE](./LICENSE).

You may inspect and experiment with the code privately for personal, non-commercial purposes under the license. Independent public deployments, redistribution, and commercial use require prior written permission. GitHub platform permissions, third-party rights, and applicable law still apply.

This license is a draft and has not received independent legal review.

## Engineering disclaimer

SpecDelta is an exploratory design and engineering visualization project. It is not a certified technical verification system. Comparisons, illustrative geometries, and generated reports must not be used as sole evidence for safety, compatibility, procurement, or engineering approval.

---
Official repository: https://github.com/farahzn/specdelta
