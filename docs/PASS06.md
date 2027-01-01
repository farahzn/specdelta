# Pass 06 · Document analysis without a registered product

## Why the original upload failed

The 0.5.1 parser returned zero records for the [Delta Electronics approval specification](https://www.delta-fan.com/Download/Spec/AFB1212SH-R00.pdf). That result reaches the entry screen's former “Unsupported product” branch. PDF.js exposes usable text on pages 1 and 9. On pages 2–8 the apparent letters and drawings consist of vector paths. A search for separately embedded pictures finds only a small graphic on page 9. Exact matching against a known fan family would still leave the technical table unread.

The new workflow keeps the original pages, recognizes identity on the cover, and uses local English OCR on the first dense outlined page. The default view selects page 7 from its vector geometry. Use the page menu to inspect page 2 or the performance graph on page 6. Zoom and drag to inspect a region. Fit restores the page. The report preserves the complete selected page, including its context, independently of zoom. No dimensional model is generated.

## Primary acceptance evidence

File delta.pdf was fetched from the official link above and presented to Chromium as anonymous.pdf. The left column names the inspected source. The middle column is the expected reading from the PDF. The right column records the outcome. Counts refer to fields emitted by this build rather than extraction accuracy.

| Source | Expected | Result |
|---|---|---|
| Cover p. 1 | DELTA ELECTRONICS, INC., AFB1212SH-R00, REV. 00, DC FAN, sample issue FEB.18.2008 | Matched. The sample date is not a publication date. |
| Scope p. 2 | DC brushless axial flow fan | Axial cooling fan from local OCR |
| Rated voltage and operation range p. 2 | 12 VDC, 7.0–13.8 VDC | Both matched |
| Input current and power p. 2 | 0.53 A (0.80 max), 6.36 W (9.60 max) | Both retained as qualified text |
| Reference speed p. 2 | 3400 RPM (REF.) | Matched with reference qualifier |
| Maximum airflow p. 2 | 3.203 m³/min, minimum 2.883 at zero static pressure | Primary units and qualifier retained. 113.11 CFM and minimum 101.81 CFM remain in evidence. |
| Maximum air pressure p. 2 | 10.92 mm H₂O, minimum 8.85 at zero airflow | Missed. OCR damaged unit characters. No value substituted. |
| Average noise and insulation p. 2 | 46.5 dB-A (49.5 max), UL Class A | Both retained |
| Conditions p. 9 | Unless otherwise stated, 25 °C and 65% humidity for the fan | Source note retained across a split superscript |
| Drawing p. 7 | Dimensioned front and side views | Selected automatically. Dimensions remain on the original drawing. |

Eight fields, one exact identifier and an original drawing were available. OCR fields do not support calculated changes. The specification's remaining outlined pages are available for inspection only. No pressure–flow curve points were inferred.

## Other validation sources

All filenames below are private test aliases. No manufacturer PDF, page image, OCR output or user report belongs in the public build. The separate review files were generated from the local production preview. Source URLs are for manual fixture retrieval only.

| Fixture and official source | Expected versus observed | Visual and gaps |
|---|---|---|
| supply.pdf · [MEAN WELL LRS-350](https://www.meanwell.com/Upload/PDF/LRS-350/LRS-350-SPEC.PDF) | Eight p. 2 model columns recognized including a split LRS-350-36. Six rows per model. Selecting LRS-350-3.3 and LRS-350-12 yields 3.3/12 V, 60/29 A, 198/348 W and 79.5/85% typical efficiency. The voltage difference is +8.7 V. | Mechanical drawing p. 4. Maker left unset. Common input rows, split tolerance symbols and footnote associations are incomplete. |
| vicEV.pdf · [Victron Energy EV Charging Station NS](https://www.victronenergy.com/upload/documents/Datasheet-EV-Charging-Station-NS-EN-.pdf) | EVC200300200 and Victron Energy B.V. matched. 14 fields including 170–265 VAC, 32 A per phase, 22 kW nominal, IP44, 3 kg and 372 × 292 × 122 mm. | Product photos in the full p. 1 view. The single-phase 7.3 kW narrative is absent. |
| pump.pdf · [Pedrollo CP](https://www.pedrollo.com/wp-content/uploads/schede-tecniche/EN/CP_EN-datasheet_50Hz.pdf) | Family description only. Four p. 1 limits matched, including up to 160 l/min and 56 m. No claim these are simultaneous or describe one pump. | Performance page 2. Individual CP model rows, liquid temperature range and logo-only manufacturer missed. |
| gear.pdf · [Pololu 37D Metal Gearmotors](https://www.pololu.com/file/0J1736/pololu-37d-metal-gearmotors-rev-1-2.pdf) | Pololu Corporation and family title recovered. No exact gearbox or reliable individual ratings recovered from the dense catalogue. | P. 1 was tagged as a graph candidate from its text. Verify on the page. |

### First independent trials and corrections

These documents were initially withheld. Their observed errors informed subsequent changes, so their retests are development results.

- solar.pdf · [Victron BlueSolar](https://www.victronenergy.com/upload/documents/Datasheet-BlueSolar-Monocrystalline-Panels-EN.pdf). First pass treated a 305 W caption as a general field and missed the category. Retest retained maximum system voltage 1000 V and −40 to +85 °C, the family, manufacturer and image page. Individual module rows remain unresolved.
- board.pdf · [Arduino UNO R3](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf). Initial run missed SKU A000066 and misread “Changes” as a revision. Retest recovered the SKU, up to 16 MHz, the 7–12 V jack range and operating temperature. Product title remains incomplete.
- [Pololu-hosted module document](https://www.pololu.com/file/0J71/SY42STH47-1206A.pdf). The content describes an LCD despite the URL. The first run incorrectly used a pin description as a power supply identity and “History” as its revision. Retest withheld both. The full-width type code was missed.

### Final blind tests

The following two files were kept out of rule development. Results are reported as observed, including errors.

- step.pdf · [SY42STH38-1684A](https://www.pololu.com/file/0J714/SY42STH38-1684A.pdf). Expected 1.8° step, 2.8 V and 1.68 A. The motor category and wiring diagram page opened, but the paired two-column table with units inside headings produced zero fields. No model was assigned from the URL.
- pico.pdf · [Raspberry Pi Pico datasheet](https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf). Manufacturer Raspberry Pi Ltd and the 133 MHz upper bound were captured. The exact board identity was missed. Four candidate fields included three poor associations, covering a GPIO range, a 5 V instruction and a PLL change-log entry. Do not rely on these as board ratings.

## Reproduction

Use Node 24, Linux Chromium, Poppler and a production preview on port 4173. Set SPECDELTA_FIXTURES to the appropriate private directory for each suite. Set SPECDELTA_OUTPUT to a private directory outside the repository to retain native screenshots and exports.

- Run `npm ci`, `npm run lint`, `npm test`, `npm run build` and `npm run preview`.
- Without SPECDELTA_FIXTURES, `node tests/native.mjs` checks generated text-only inputs, an unrelated agenda, conflict handling, adding a second product, a report, a raster-only input and a narrow viewport.
- With the new private fixtures, `node tests/native.mjs delta supply vicEV pump solar step` checks original pages, local requests, pan, fit, graph selection, normalized readings, model selection and PDF export. The screen captures are private.
- Use the earlier [fixture register](MANUFACTURERS.md) for `node tests/manufacturer.mjs`, `node tests/uploads.mjs` and their `--acceptance` runs. The existing browser suites write screenshots under docs/screens. Run them in a disposable copy to preserve the published gallery.
