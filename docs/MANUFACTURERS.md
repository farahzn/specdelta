# Manufacturer PDF validation

Retrieved 1 January 2027 in the development environment. All six links returned PDFs. Documents stayed in a private fixture folder. The repository includes test expectations and original viewer renders only. Manufacturer PDFs, photos, drawings and page previews are excluded. Publication dates, PDF creation metadata and product generations are distinct.

## Sources and scope

| Local test name | Manufacturer document | Version and relevant pages |
|---|---|---|
| n15.pdf | [Noctua NF-A12x15 PWM infosheet EN](https://cdn.noctua.at/media/noctua_nf_a12x15_pwm_infosheet_en_web.pdf) | PDF created 22 July 2025. Page 1 of 1, right-hand specifications. |
| n25.pdf | [Noctua NF-A12x25 PWM infosheet EN](https://cdn.noctua.at/media/noctua_nf_a12x25_pwm_infosheet_en_web.pdf) | PDF created 22 July 2025. Page 1 of 1. No revision inferred for either fan. |
| pump.pdf | [Pedrollo F centrifugal pumps standardized according to EN733](https://www.pedrollo.com/wp-content/uploads/schede-tecniche/EN/F_EN-datasheet_50Hz.pdf) | English 50 Hz, 18 pages. PDF created 20 November 2026. Performance on pp. 5 and 8, exploded assembly and grouped seal schedule on p. 16, drawing and merged length cells on p. 17. |
| pv.pdf | [LONGi Hi-MO 9 LR7-72HYD 625–660M, 30-30 and 15 frame](https://static.longi.com/L_Gi_LE_PM_T_PMD_059_F167_LR_7_72_HYD_625_660_M_V1_30_30_and_15_Frame_V1_0_EN_2d8c840e8e.pdf) | V1.0 EN per metadata. Listed 11 August 2025 in [Downloads](https://www.longi.com/en/download/?categoryId=28&productClassificationId=263). Electrical Characteristics p. 2 of 2. |
| t19.pdf | [Porsche technical data, Taycan Turbo S](https://newsroom.porsche.com/dam/jcr:9ca8d085-14c8-4016-a865-ad0d8d29edc1/PAG_TaycanTurboS_EN.pdf) | Linked from [2019 launch](https://newsroom.porsche.com/en/2019/products/porsche-taycan-world-premiere-live-all-electric-sports-car-18445.html). PDF created May 2021. Drive system p. 1 of 4. No model year assigned from the filename. |
| t24.pdf | [The new Porsche Taycan, improved in almost every discipline](https://newsroom.porsche.com/pdf/83b34aeb-fa6d-4cf5-ac2b-795d4bd74aaf?print) | [Newsroom](https://newsroom.porsche.com/en/2024/products/porsche-the-new-taycan-35190.html) printable release dated 7 February 2024. Date p. 1 and performance paragraphs p. 2 of 5. A standalone matching technical sheet was unavailable from that release. |

Noctua download tabs were reached via the [15 mm](https://noctua.at/en/nf-a12x15-pwm/specification) and [25 mm](https://noctua.at/en/nf-a12x25-pwm/specification) specifications. The [LONGi overview](https://www.longi.com/en/products/modules/hi-mo-9/) differs in scope from the linked sheet. Its prepared example remains unchanged.

## Expected versus extracted

Each cell below gives the expected and returned value together where identical. All 100 individual checks passed. [Executable expectations](../tests/manufacturer.mjs) compare every reading, including bins and flow columns outside the default comparison. This is coverage of a defined set of readings, not a document-wide accuracy score.

| Noctua parameter | NF-A12x15 PWM | NF-A12x25 PWM |
|---|---:|---:|
| Width × height × depth (mm) |120 × 120 × 15|120 × 120 × 25|
| Maximum input (W), supply (V) |1.56, 12|1.68, 12|
| Speed (rpm), ±10% |1850|2000|
| Airflow (m³/h) |94.2|102.1|
| Acoustic noise (dB(A)) |23.9|22.6|
| Static pressure (mmH2O) |1.53|2.34|

The standard column excludes the low-noise adaptor. Packaging and example ratings are excluded. The extracted speed difference is +150 rpm (+8.11%). Percentage change in decibels is suppressed.

| Pedrollo parameter | F 40/160A | F 50/200A |
|---|---:|---:|
| Motor P2 (kW) |4|18.5|
| Head (m) at 24, 36, 48 m³/h |33.5, 26, 13|61, 61, 60.5|
| Overall length f (mm) |473|769|
| Shaft at seal (mm) |24|32|
| Seal |FN-24|FN-32 NU|

The two power tables use different flow increments. At 50 Hz and HS = 0 m, the matched head differences are +27.5, +35 and +47.5 m. Nine additional 40/160A points and six additional 50/200A points have no counterpart. No interpolation. Curve tolerance is EN ISO 9906 Grade 3B. The maker is attributed from the model and catalogue context because the logo supplies no reliable text. Only these two rows are mapped in this catalogue.

| LONGi LR7-72HYD | Pmax W | Voc V | Isc A | Vmp V | Imp A | Efficiency % |
|---|---:|---:|---:|---:|---:|---:|
|625M|625|53.72|14.73|44.37|14.09|23.1|
|630M|630|53.82|14.81|44.47|14.17|23.3|
|635M|635|53.92|14.89|44.57|14.25|23.5|
|640M|640|54.02|14.98|44.67|14.33|23.7|
|645M|645|54.12|15.06|44.77|14.41|23.9|
|650M|650|54.22|15.14|44.87|14.49|24.1|
|655M|655|54.32|15.22|44.97|14.57|24.2|
|660M|660|54.42|15.30|45.07|14.65|24.4|

STC columns use AM1.5, 1000 W/m² and 25 °C. Pmax test uncertainty ±3%. Efficiency spans both subcolumns per bin. The 635M to 660M efficiency difference is +0.9 percentage points. No NOCT mixing, physical change or yield prediction.

| Porsche parameter | Technical data | 2024 release |
|---|---:|---:|
| Performance Battery Plus (kWh) |93.4|105|
| Turbo S launch output (kW) |560|700|
| Family DC peak (kW) |No paired reading|320|

The sheet lists battery capacity without the explicit gross qualifier used in the release. The comparison uses the listed Performance Battery Plus figures. Verify the measurement basis before relying on the delta. The release's rounded historical 93 kWh and incremental 140 kW are excluded. Its family-wide charging figure is separate from trim-specific output. Narrative parsing covers only these phrases.

## Pass 05 acceptance · Detailed fan specification

Also tested Chromium A4 PDF prints of the [official NF-A12x25 PWM specification page](https://www.noctua.at/en/products/nf-a12x25-pwm/specifications) with the extended tables collapsed and expanded. These are local prints of manufacturer HTML. No separately supplied detailed PDF was available for byte-for-byte testing.

The expanded print returned the same nine selected readings as n25.pdf. The collapsed print returned eight. Typical input of 1.2 W is excluded from maximum input. Only the expanded electrical table supplies 1.68 W. The nominal 25 mm depth excludes pads (27 mm fitted). LNA speed of 1700 rpm is separate from the 2000 rpm maximum. The printed speed does not state the same tolerance as the short sheet, so the mixed-format pair retains both readings without deriving a matched speed change. Other exports may wrap labels differently or omit collapsed text.

## Pass 05.1 · Private mixed-format acceptance

The primary fixtures are the original one-page NF-A12x15 PWM infosheet and the eight-page NF-A12x25 PWM Product specifications (YST edition 2.0, 20 June 2018), supplied by the tester. Keep local copies outside the repository as slim.pdf and detailed.pdf. The previous website prints remain secondary checks. These are different models, not revisions.

| Reading | Slim infosheet p. 1 | Detailed specification | Interpretation |
|---|---|---|---|
| Nominal size (mm) | 120 × 120 × 15 | 120 × 120 × 25, p. 2 | +10 mm depth. The slim sheet lists product dimensions without specifying pad state. Compare published form factors only. |
| Bearing | SSO2 | SSO2, p. 3 | Same designation |
| Speed (rpm) | 1850 ±10% | 2000, p. 7 | Maximum without adaptor versus general performance |
| Airflow (m³/h) | 94.2 | 102.1, p. 7 | Same distinction |
| Acoustic noise (dB(A)) | 23.9 | 22.6, p. 7 | Same distinction |
| Static pressure (mm H₂O) | 1.53 | 2.34, p. 7 | Same distinction |
| Input (W) | Maximum 1.56 | Rated 1.68 ±10%, p. 4 | Separate parameters |

The general table heading states ±10%. Page 8 specifies five minutes of operation at 25 °C and 65% humidity, mounted vertically in free air. The slim sheet does not establish a matching test setup. The inspector pairs the four performance metrics for review and suppresses numerical changes. Only nominal depth drives the comparison controls.

- Slim p. 1 keeps the L.N.A. column separate (1400 rpm, 70.8 m³/h, 16.8 dB(A), 0.90 mm H₂O). Packaging is excluded.
- Detailed p. 2 records the padded envelope separately (27 mm depth). Page 3 associates PBT ABS GF30 with the frame and LCP GF30 with the impeller. Page 4 preserves motor configuration, voltage range, starting voltage, rated voltage, current and power.
- Page 6 retains stop and the five numeric PWM speeds with tolerances. Page 7 yields five paired curve points from the numeric table. Chart ticks are excluded. There is no curve interpolation.
- Both private documents have a text layer. No OCR or manufacturer file redistribution. The parser covers selected English label patterns, aligned cells and section headers. It does not interpret arbitrary drawings, digitize charts or extract every safety and environmental statement.

Set SPECDELTA_FIXTURES to the private folder. Run `node tests/manufacturer.mjs --acceptance` for field, page and comparison assertions. With a production preview on port 4173 run `node tests/uploads.mjs --acceptance` for Chromium checks and a local comparison.pdf in that folder. Tests use anonymous filenames. Values in the test suite serve only as expectations.
