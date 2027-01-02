# Pass 08 · Multi-format engineering workspace

The starting point was the reviewed Pass 07 merge `c7e5687` on main and the live 0.7.0-alpha site. The three panels, four illustrative examples, document intelligence, report engine, local OCR and Pages subpath remain in use.

## Workflow

Open one model to explore it immediately. With mixed files, use **Evidence** to put related files in A or B. **Confirm grouping** records your decision for this session. The app shows possible matches by filename stem or a printed identifier. A suggestion never attaches a file. You can move a file, leave it unassigned, remove it or add more. Each group can hold multiple models, images and PDFs. Choose the active specification for readings and the active model for geometry. Other PDFs remain in the page list. Ordinary PDF-only selections retain their automatic matching and catalogue pickers.

Use the view menu for orthographic views. Drag to orbit, right-drag to pan and scroll to zoom. Pick a surface by name or on the canvas. Isolate frames the selected surface. Fit and Reset do not change vertex coordinates. A user link records a personal association to a reading. The association is never used to calculate physical changes. Display colors distinguish meshes without asserting material properties.

**Pin for report** freezes the visible source page or focused region, including marks at that instant. Return to the model to include both. Unpin and pin again after editing. Reports use the current camera and visibility state, with full-model bounds. A partial view does not change those bounds. Disable the notes option to omit user annotations and component links. Changing the active group composition resets viewer settings and links. Source annotations use in-memory page coordinates. New project and reload clear session evidence. Locally downloaded reports can contain sensitive information.

## Format matrix

| Input | Handling | Boundaries |
| --- | --- | --- |
| PDF | PDF.js text, local English OCR, source pages, figures, annotations | Existing extraction and page limits. OCR stays provisional. |
| STL | ASCII or binary triangles via Three.js STLLoader | One surface. Confirm mm, cm, m or inches. |
| OBJ | Vertices, indexed faces including negative indices, object or group names | Confirm units. Use triangulated meshes. Fan triangulation assumes convex faces. No material loading, textures, curves or line-only files. |
| GLB | Static glTF 2 binary, embedded buffer, active scene transforms and node paths, triangle primitives | Metres per specification. Float positions and ordinary unsigned indices. No URI resources, skins, animation, sparse data, required extensions or compression. Materials and textures are ignored. |
| PNG, JPG/JPEG, WebP | Browser decoding, thumbnails and shared drawing tools | Reference views only. Standard headers, 16 MP and 16,384 px per side. Use still images. |
| STEP/STP, standalone glTF, DXF, SVG | Unsupported | No remote conversion or automatic fallback geometry. |

## Architecture and safeguards

- The existing file list holds privately scoped object URLs, cancellation and status. Media imports run in sequence. A dedicated worker validates and parses mesh data and transfers typed positions. Its 30-second budget, 24 MiB media cap, 400,000 triangles and 1,500 mesh limit apply per model. The session accepts up to 24 files and 256 MiB of input. Expanded scene memory may exceed input size. A new project aborts imports and revokes URLs.
- The evidence grouping module preserves source URLs, catalogue selections and one active readings set per group. Unsupported pairings produce unpaired evidence. The existing field comparison rules control numerical differences. Grouping alone does not establish equivalence.
- The lazy Three.js view renders on demand with orthographic cameras, disposal on unmount and a bounded pixel ratio. Linked orientation propagates subsequent rotations. Pan and zoom remain independent. Names represent imported surfaces and GLB paths, not a reconstructed mechanical assembly.
- XYZ spans are axis-aligned bounds of all supplied surfaces, including hidden ones. Unit confirmation only converts reported numbers. The inspector warns when an explicit millimetre overall length, width, height or depth misses every box axis by more than the larger of 0.1 mm or 0.1%. This is a review prompt, not tolerance analysis. Matches do not establish correspondence. No overlay, material inference, mesh deviation, calibration or certification is offered.
- PDF ranking now weights mechanical and assembly captions and long drawing strokes. The original page remains available. First focus can still include neighboring content. OCR warnings stay visible even when source details are collapsed. The report keeps source excerpts and deduplicates repeated identity details.
- [Dependency notices](../THIRD_PARTY_NOTICES.md) cover the existing libraries. No new package is shipped. A local Node evaluation of OCCT Import JS reached approximately 656 MB process RSS after one manufacturer STEP conversion and 808 MB after the second in the same process. These are process observations, not browser memory guarantees. The WASM binary alone was about 7.3 MiB. Direct STEP import was deferred pending memory and licensing distribution work.

## Private manufacturer validation

| Product | Specification | Original manufacturer model | Converted test geometry |
| --- | --- | --- | --- |
| Arduino UNO R4 WiFi, ABX00087 | [PDF](https://docs.arduino.cc/resources/datasheets/ABX00087-datasheet.pdf) | [STEP archive](https://docs.arduino.cc/resources/models/ABX00087-step.zip) | 348 surfaces, 193,785 triangles |
| Arduino Nano ESP32, ABX00083 | [PDF](https://docs.arduino.cc/resources/datasheets/ABX00083-datasheet.pdf) | [STEP archive](https://docs.arduino.cc/resources/models/ABX00083-step.zip) | 261 surfaces, 54,740 triangles |

These are separate board configurations. The app extracted both SKU values. The name and manufacturer descriptions above come from a manual check of the source documents. It did not establish a common comparable electrical rating for these inputs. Model comparisons use only independently confirmed units. Approximate spans in file axes are 70.54 × 53.34 × 14.5 and 44.292 × 17.7801 × 11.7 mm. Envelopes include protrusions. Do not equate them to PCB dimensions or infer revision history.

For private reproduction save each SKU as SKU.pdf and SKU.obj. Convert the STEP files offline with OCCT Import JS 0.0.23 ReadStepFile, millimetres and angular deflection 0.6. Write each mesh as a named OBJ object with five-decimal vertex coordinates and one-based indexed triangles. Use the Nano geometry for board.stl (binary, mm) and board.glb (one embedded triangle mesh in metres). For remote.glb add an external buffer URI to exercise rejection. Render Nano page 17 as board.png, board.jpg and board.webp. Supply the [MEAN WELL catalogue](https://www.meanwell.com/Upload/PDF/LRS-350/LRS-350-SPEC.PDF) as supply.pdf. Keep these files outside Git.

With a production preview on port 4173 set SPECDELTA_FIXTURES to the private folder and optionally SPECDELTA_OUTPUT to a private destination. Run `node tests/multiformat.mjs chromium` and `node tests/multiformat.mjs webkit`. Playwright, Chromium, WebKit and pdftotext are required. The test deliberately assigns an arbitrary user link to check labeling and export. This does not verify a relationship. See [drawing checks](pass07.md) for additional fixtures.

## Verification for review

- Production build, lint and 62 tests passed under Node 24. Chromium 156 and Playwright WebKit 27.2 completed local multi-format tests at the Pages subpath. No external file requests were observed by those tests. Native Safari and physical iOS devices were unavailable.
- The model workflow checked both genuine conversions, movement between groups, choosing a second active model, unit conversion, orientation sync, isolation, source jumps, immutable pinned snapshots, user links and export. The standalone STL and GLB came from the Nano mesh. The image sequence covered PNG, JPEG, WebP and all five annotation tools. The error case rejected a broken STL and external-buffer GLB while leaving an unrelated board unassigned and the PDF usable.
- Both browser engines passed drawing and PDF reliability checks including local OCR, corrupt and unsupported files, worker failure recovery, the Delta and MEAN WELL examples, side-by-side documents, region selection and report checks. The compact inspector initially hid a method label and conflict information. The local OCR warning now remains visible, and conflicting evidence expands. Chromium passed the additional synthetic conflict test and six private native document cases.
- Chromium exercised Porsche Taycan, Noctua, LONGi and Pedrollo, including overlay and reveal where supported, isolation, performance, responsive layouts and export. Both original Noctua upload orders passed. The private manufacturer check returned 14 readings for the slim fan and 31 for the detailed specification.
- Manual inspection covered the loading indicator, panel layout, mobile bounds, isolated mesh framing, group labels, Delta focus and rendered PDF pages. Delta AFB1212HH selected page 6 and the first focus region contained the dimensioned drawing. Visual scoring remains heuristic. The uncalibrated PDF figures are never treated as measured surfaces.
- In the shared Linux environment with other tests running, the four-file workflow reached grouping in roughly 9–15 seconds. The paired screenshot followed explicit test actions, so its timestamp is not a pure render benchmark. The production geometry worker was about 120 kB uncompressed, separate from the lazily loaded viewer and its shared Three.js code. Model rendering needs WebGL 2. Large assemblies can be slow on software graphics or memory-constrained devices.

Private screenshots, test files and report samples are kept outside the repository. This branch is for review only. The existing workflow checks the pull request and skips publication.
