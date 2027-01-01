# Architecture

React state in main.tsx owns a single workspace. CSS handles panel collapse. Vite resolves the Pages subpath, the PDF.js worker and local fonts. No router or backend is required. Refresh returns to the start screen.

domain.ts uses Zod to parse bundled research JSON. Product ID, dataset label and field ID identify a reading. Component names are stable keys within each product and also identify the Three.js groups. Normalization happens at comparison time. Missing records differ from null readings. The optional conflict flag and condition checks depend on supplied metadata. Provisional examples show raw arithmetic where comparability has not been established.

documents.ts reads page text using PDF.js, records limited excerpts and passes text to deterministic matching. No data leaves the browser during parsing or export. External references open only on request. jsPDF embeds a higher-resolution render with selectable text and links.

viewer.ts loads on demand. A single orthographic camera and OrbitControls share procedural assemblies built in models.ts. Selection, edge overlays and opacity are rendered on change. Disposal releases geometry, materials and the WebGL context. Direct Three.js and CSS keep the rendering lifecycle and styling explicit without Fiber, Drei or Tailwind. Run node tests/previews.mjs with the dev server on port 5173 to regenerate local WebP thumbnails.
