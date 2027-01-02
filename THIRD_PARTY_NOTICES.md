# Third-party notices

© 2027 Farah Zainab applies to original project work under LICENSE. Dependencies retain their own licenses. The production build includes third-party-licenses.md with dependency attribution and license text. See package-lock.json for exact versions.

- React and React DOM, Three.js and its addons, Zod and jsPDF — MIT.
- PDF.js (pdfjs-dist including local worker) — Apache-2.0.
- Lucide React — ISC with inherited Feather notices.
- Inter Variable from Fontsource — SIL Open Font License 1.1.
- Development tools include Vite, Vitest, ESLint, typescript-eslint and Prettier (MIT), TypeScript and Playwright (Apache-2.0).

The delta mark, procedural models and rendered previews originate in this project. Product names and marks belong to their owners. No manufacturer CAD, illustrations or source documents are bundled. Evidence registers in research identify the factual references and unresolved leads.

## Pass 02 assets

- Vehicle shell (public/shell.glb) generated for SpecDelta by Codex from the original tools/body.py script using Blender 4.3.2 and its bundled glTF exporter. No Blender program code, sample model or purchased geometry is distributed. Blender is a GPL-licensed authoring tool from the Blender Foundation (https://www.blender.org/).
- Automotive internals, Noctua fan, solar layers and preview images are project-specific geometry and renders produced by Codex in src/models.ts and tests/previews.mjs. They retain Farah Zainab attribution and the repository's existing private-use and redistribution restrictions. No third-party model was modified.
- GLTFLoader, RoomEnvironment and BufferGeometryUtils are used unmodified from the existing Three.js package (Three.js contributors, https://github.com/mrdoob/three.js). MIT permits modification and redistribution with the license and copyright notice retained in the generated license file. No new runtime package or third-party media was added.

## Pass 06 local text recognition

- [Tesseract.js](https://github.com/naptha/tesseract.js) 6.0.1 and [tesseract.js-core](https://github.com/naptha/tesseract.js-core) 6.1.2 are Apache-2.0. The worker, original bundled worker notices, LSTM core and license files are copied without edits into the generated ocr directory.
- [@tesseract.js-data/eng](https://www.npmjs.com/package/@tesseract.js-data/eng) 1.0.0 lists MIT for the package. Only the decompressed 4.0.0_best_int English language data is shipped. The [Tesseract language data](https://github.com/tesseract-ocr/tessdata_fast) is Apache-2.0. The Apache license is included in the generated distribution.
- No new third-party product graphics, CAD files or datasheets are included. Page views and exports render documents supplied by the user. Original document rights remain with their holders.

## Pass 06.1 compatibility

The application and local PDF.js worker import the Promise.withResolvers polyfill from [core-js](https://github.com/zloirock/core-js) (MIT). Its license is included in the generated third-party-licenses.md. PDF.js uses the compatibility build of the existing Apache-2.0 package. No manufacturer files or derived review captures were added to the distribution.

## Pass 08 · Imported surfaces

STLLoader and OrbitControls are used from the existing Three.js distribution under its MIT license. Its copyright and license remain in the generated third-party notices. OBJ and the static GLB subset use project code and Three.js math. No new runtime package or externally hosted model service is required.

[OCCT Import JS](https://github.com/kovacsv/occt-import-js) 0.0.23 (LGPL-2.1, with Open CASCADE notices in the package) was evaluated separately for local test conversion only. No OCCT code or binaries are included. Arduino and other manufacturer files, derived test meshes and private evidence captures are excluded from the repository. Their respective owners retain applicable rights.
