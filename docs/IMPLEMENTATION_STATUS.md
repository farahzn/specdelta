# Pass 01 scope

**Implemented and tested** — See [test report](TEST_REPORT.md). Family matching, prepared comparisons, WebGL assemblies, component selection, local display presets and sketch PDF export work in Chromium.

**Implemented with partial coverage** — Multiple uploads are independent. Snippets are regex context, never normalized user measurements. Camera gestures, visibility toggles, all report combinations, storage denial, accessibility and WebGL fallback need broader manual and device testing. Exports use standard PDF fonts with limited non-Latin coverage. Large documents can consume substantial memory. Removing a pending import discards its result but does not interrupt parsing.

**Illustrative** — All shapes, materials, counts and exploded positions are original approximations. Changing datasets changes the readings only. Isolation is per part. The preset does not save camera pose, visibility or imported content.

- [Porsche](../research/taycan/sources.md) supports the updated family figures at stated conditions. The 2023 and 2024 trim pair remains unverified. No charging time or drive rating assumed.
- [CHARX](../research/charx/sources.md) has no verified manufacturer source here. The earlier depth is unknown.
- [LONGi](../research/longi/sources.md) supports LR7-72HYD-650M STC power and LR7 size and mass. Other values remain provisional. The two variants do not establish chronology. Printed percent changes are illustrative, including when test conditions are unconfirmed.

**Not implemented** — OCR, general table understanding, date or revision validation, cross-document alignment, CAD reconstruction, dimensional overlays and engineering certification. Future work should first collect permitted source editions, verify configurations and conditions field by field, test genuine PDFs, then add structured extraction, conflict review and independent engineering validation.

**Release boundary** — Publication requires approved main and configured GitHub Pages. No public deployment was performed during development.
