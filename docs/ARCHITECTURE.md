# Architecture

React state in main.tsx owns a single workspace. CSS handles panel collapse. Vite resolves the Pages subpath, the PDF.js worker and local fonts. No router or backend is required. Refresh returns to the start screen.

domain.ts uses Zod to parse bundled research JSON. Product ID, dataset label and field ID identify a reading. Component names are stable keys within each product and also identify the Three.js groups. Normalization happens at comparison time. Missing records differ from null readings. The optional conflict flag and condition checks depend on supplied metadata. Provisional examples show raw arithmetic where comparability has not been established.

## Upload path and design decisions

The previous importer reduced PDF pages to searchable text. Confirming a family match opened the bundled Product with its prepared readings. The audit identified the Product interface, comparison classifier, scene component keys and jsPDF renderer as reusable. The new boundary is the creation of a Product from evidence before opening the workspace.

1. documents.ts uses PDF.js on local bytes. It retains page and positioned text items. intelligence.ts groups baselines within 3.2 PDF points and orders cells horizontally. A filename labels evidence only.
2. Deterministic rules classify content and locate identifiers, headers and technical labels. Table readers bind model rows to flow columns or power bins to STC subcolumns. Narrative rules match selected Porsche phrases. The parser can infer manufacturer from distinctive model context. A family hint alone leaves the file unresolved.
3. Each record owns its fields. Source snippets preserve original text, units and page context. Unit conversion is limited to known dimensions, power and energy. Conditions distinguish operating points. Conflicting readings require review. Missing counterparts provide no evidence for addition or removal. Explicit change notices support previous and updated columns or arrow syntax and explicit additions or removals.
4. main.tsx opens a single record or a compatible selection and lets users resolve mixed inputs. LONGi defaults to 635M and 660M when available. uploaded() reuses component and scene metadata while building datasets from the chosen records. The shared domain classifier feeds the inspector, navigation and report. Without a supported scene, the workspace shows structured evidence.
5. The viewer maps fan depth (10–30 mm), pump length (400–850 mm) and seal seat diameter (20–40 mm) within display bounds. These limits protect the scene. Unmapped or absent dimensions retain illustrative geometry and supply no inspector values. No CAD reconstruction is attempted.
6. Page previews render on demand. Upload state stays in browser memory and object URLs are released on exit. jsPDF exports locally. No document service, model download or persistent upload library is required. External source links open on request.

viewer.ts loads on demand. A single orthographic camera and OrbitControls share procedural assemblies built in models.ts. Selection, edge overlays and opacity are rendered on change. Disposal releases geometry, materials and the WebGL context. Direct Three.js and CSS keep the rendering lifecycle and styling explicit without Fiber, Drei or Tailwind. Run node tests/previews.mjs with the dev server on port 5173 to regenerate local WebP thumbnails.

## Pass 02 rendering

Blender 4.3 exports shell.glb from tools/body.py. GLTFLoader fetches it only for the vehicle. Procedural parts batch same-color meshes inside each component, retaining independent picking and visibility. Explicit rendering invalidations coalesce controls and camera changes. The studio environment is generated locally. A low-resolution PMREM and capped screen pixel ratio bound GPU work. The small shell uses ordinary GLB to avoid a decoder download. No external textures or HDRI.

One WebGL renderer uses two viewport passes for side-by-side and scissor regions for reveal. Both share the orthographic camera, controls and selection. Only the Noctua housing changes scale. The overlay uses feature edges and rear-plane witness marks. Wireframe uses depth-writing internal faces, translucent context and feature edges. The PDF renderer temporarily changes pixel ratio and display state, then restores the camera and view. DOM controls and callouts are omitted from captures. A selectable change caption accompanies each image when comparison is enabled.

## Adaptive comparison

The product ID and field ID identify a reading pair. The domain classifier checks evidence, compatible units, conditions and explicit kinds before recommending a view. Only a represented dimension enables geometric controls. For the fan, the authored frame uses 30 mm per scene unit and a shared front plane. The viewer scales its depth by the reference ratio. A missing reading alone cannot document a component removal.

The navigator, annotations, inspector and report share the selected field. Bars divide each normalized reading by the larger value and start at zero. Duration represents elapsed time across the stated interval. Voltage and current use direct readouts. Acoustic levels omit relative percentages. The first reading supplies the percentage denominator independently of which value a user may prefer.

## Dimensioned assemblies

The pump builder reads dimensions from the same fields as the inspector. Both groups use 0.008 scene units per millimetre. The common viewer selects the visible variant for each render pass and pick, with one camera for both halves. Overlay projects edges of the first component onto the second. The fan retains its simpler single-axis transform. Textual material and assembly values use descriptions with no numeric delta. The PDF, navigator and inspector share the same formatting and evidence.

## Pass 05.1 · Comparing different rating definitions

A common column reader uses the horizontal positions of identified headers and reorders values by role. Page boundaries clear header state. This keeps the two adaptor configurations, PWM duty and tolerance, and flow and pressure columns independent. Performance fields use neutral quantity names for pairing. Adaptor, pad, PWM and curve variants retain separate identifiers. General table headings supply their tolerance. The measurement note retains page evidence and contributes a separate testSetup value to comparison.

The shared comparator checks component, kind, test setup, units and rating conditions before arithmetic. Different conditions stay visible under each value. The comparison puts documented changes first, followed by paired readings needing review. Geometry still requires the nominal frame field. The model recognizer does not depend on filenames, page indices, expected measurements or fixture IDs.
