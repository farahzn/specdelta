# Architecture

React state in main.tsx owns a single workspace. CSS handles panel collapse. Vite resolves the Pages subpath, the PDF.js worker and local fonts. No router or backend is required. Refresh returns to the start screen.

domain.ts uses Zod to parse bundled research JSON. Product ID, dataset label and field ID identify a reading. Component names are stable keys within each product and also identify the Three.js groups. Normalization happens at comparison time. Missing records differ from null readings. The optional conflict flag and condition checks depend on supplied metadata. Provisional examples show raw arithmetic where comparability has not been established.

documents.ts reads page text using PDF.js, records limited excerpts and passes text to deterministic matching. No data leaves the browser during parsing or export. External references open only on request. jsPDF embeds a higher-resolution render with selectable text and links.

viewer.ts loads on demand. A single orthographic camera and OrbitControls share procedural assemblies built in models.ts. Selection, edge overlays and opacity are rendered on change. Disposal releases geometry, materials and the WebGL context. Direct Three.js and CSS keep the rendering lifecycle and styling explicit without Fiber, Drei or Tailwind. Run node tests/previews.mjs with the dev server on port 5173 to regenerate local WebP thumbnails.

## Pass 02 rendering

Blender 4.3 exports shell.glb from tools/body.py. GLTFLoader fetches it only for the vehicle. Procedural parts batch same-color meshes inside each component, retaining independent picking and visibility. Explicit rendering invalidations coalesce controls and camera changes. The studio environment is generated locally. A low-resolution PMREM and capped screen pixel ratio bound GPU work. The small shell uses ordinary GLB to avoid a decoder download. No external textures or HDRI.

One WebGL renderer uses two viewport passes for side-by-side and scissor regions for reveal. Both share the orthographic camera, controls and selection. Only the Noctua housing changes scale. The overlay uses feature edges and rear-plane witness marks. Wireframe uses depth-writing internal faces, translucent context and feature edges. The PDF renderer temporarily changes pixel ratio and display state, then restores the camera and view. DOM controls and callouts are omitted from captures. A selectable change caption accompanies each image when comparison is enabled.

## Adaptive comparison

The product ID and field ID identify a reading pair. The domain classifier checks evidence, compatible units, conditions and explicit kinds before recommending a view. Only a represented dimension enables geometric controls. For the fan, the authored frame uses 30 mm per scene unit and a shared front plane. The viewer scales its depth by the reference ratio. A missing reading alone cannot document a component removal.

The navigator, annotations, inspector and report share the selected field. Bars divide each normalized reading by the larger value and start at zero. Duration represents elapsed time across the stated interval. Voltage and current use direct readouts. Acoustic levels omit relative percentages. The first reading supplies the percentage denominator independently of which value a user may prefer.

## Dimensioned assemblies

The pump builder reads dimensions from the same fields as the inspector. Both groups use 0.008 scene units per millimetre. The common viewer selects the visible variant for each render pass and pick, with one camera for both halves. Overlay projects edges of the first component onto the second. The fan retains its simpler single-axis transform. Textual material and assembly values use descriptions with no numeric delta. The PDF, navigator and inspector share the same formatting and evidence.
