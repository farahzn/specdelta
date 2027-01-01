# Prototype QA

Node 24.22.3, Linux Chromium (SwiftShader), local production preview under /specdelta/.

- npm run lint passed. npm test passed 17 cases covering units, signed arithmetic, zero, null, conflicts, conditions, reference classification, recognition and presets.
- npm run build passed including strict TypeScript. Build warnings include ignored Lucide client directives and large chunks. The lazy viewer chunk is approximately 593 kB before compression and the local PDF worker about 1.27 MB. No hardware FPS benchmark.
- With npm run preview on port 4173 and /usr/bin/chromium, run node tests/check.mjs. This regenerates the screenshots and report. Passed all three scenes, picking, modes, zoom, fit, reset, top view, expand, explode, dataset toggling, battery isolation, preset reload and deletion, generated text PDF imports, unknown, ambiguous, empty, corrupt, password-protected and incorrect-format cases, and PDF download. No failed HTTP assets or uncaught page errors observed.
- Inspected [entry](screens/entry.png), [solid](screens/taycan.png), [wireframe](screens/wireframe.png), [X-ray](screens/xray.png), [socket](screens/charx.png) and [panel](screens/longi.png) at 1440 × 900. Reviewed additional vehicle layouts at 1920 × 1080, 1280 × 720, 1024 × 768 and 390 × 844. Refined lighting, edges, wheel-area detailing and report framing. Verified the sample PDF by rendering and inspecting text and embedded image.
- No live Pages, full keyboard or assistive technology audit, real mobile GPU, browser matrix or manufacturer PDF corpus validation.
