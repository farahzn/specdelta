# Product identity and evidence · Pass 06.2

Review candidate based on `2bc0a6f2df9371f8803cf7915bdb8bfd083ef01d`. The two reference workflows passed. A separate semiconductor trial failed and is detailed below. This release does not establish general engineering accuracy.

## Reproduction and decisions

The starting point was the previous production captures and the two official documents. No new screenshots from the Safari session were attached. The prior application rendered the correct pages but skipped OCR during identity collection. It accepted some damaged text as a compound rating whenever it contained a minimum or maximum pattern. The prior title combined a readable heading and letter-spaced series name. A maker in a sales contact sentence was missed.

The generic reader now records identity facts independently from readings. Facts retain the page, line, method, value, status, competing labels and local source URL. Repeated OCR model labels must agree as complete strings on distinct pages. A contradictory cover label remains visible for review. A printed model column is its own evidence. The sales contact heuristic uses the printed name, independent of domain, filename or download location. A shared model prefix is an inferred family and is marked accordingly. Aligned values stay under their model headings. Incomplete or ambiguous rows are skipped. A common note requires explicit language about all parameters.

One full OCR page at 2400 pixels on the long edge may trigger up to three additional upper-quarter scans. Candidates include the strongest visual and early outlined pages. This samples repeated headers, including the tested drawing header. It can miss bottom title blocks and mixed image/text pages. The existing serial queue, local English assets, deadlines, cancellation and cleanup remain. Repeated OCR can still repeat the same mistake.

OCR ratings must match a complete expression with compatible label and unit, consistent range order and plausible minimum or maximum order. Ambiguous decimals and substitutions are withheld. Compound ratings preserve the printed text and parsed components without scalar arithmetic. The parser does not infer a corrected number. The inspector separates provisional readings and excluded snippets. Review notes are temporary, separate from the source, excluded from export and never applied to calculations or geometry. Text-layer extraction has broader coverage and weaker validation.

Click a linked value in the document workspace. The viewer selects the matching file and page and highlights the text cell or OCR line. Selecting another source page prioritizes its readings when available. The highlight is a source locator, not a dimension marker. No component is inferred from drawing location. Coordinates may be approximate for rotated text, grouped runs or unusual fonts. The current visible page can be captured in a report. A source image can contain information excluded from the extracted specifications.

## Reference results

| Input | Expected from inspection | Observed |
| --- | --- | --- |
| [Delta AFB1212HH](https://www.delta-fan.com/Download/Spec/AFB1212HH.pdf) | Delta Electronics, Inc., AFB1212HH, DC brushless axial flow fan | Manufacturer and category from page 1. Complete model on pages 2, 3 and 6. Drawing on page 6. Six provisional readings. |
| [MEAN WELL LRS-350](https://www.meanwell.com/Upload/PDF/LRS-350/LRS-350-SPEC.PDF) | MEAN WELL, LRS-350, switching power supply, eight variants | All eight model labels and 48 cells matched six page 2 rows. Mechanical drawing on page 4. Selected 3.3 V and 12 V variants differ by 8.7 V. |

Delta page 1 readings were manually checked against the rendered original. All remain marked provisional in the app. Page 7 supplies the general ambient test conditions. The pressure row is deliberately withheld even though the original is legible to a person.

| Label | Outcome |
| --- | --- |
| Rated voltage | 12 VDC |
| Operating voltage | 7.0–13.8 VDC |
| Input current | 0.33 A, maximum 0.50 A |
| Speed | 2800 rpm, reference |
| Maximum airflow | 2.694 m³/min, minimum 2.425, at zero static pressure |
| Average acoustical noise | 41.5 dB-A, maximum 44.5 |
| Model on cover | Excluded conflicting OCR token AFBi228H |
| Pressure | Excluded damaged number, unit and merged continuation |
| Input power | Excluded stray leading digit |
| Insulation | Excluded corrupted material text |

The LRS title was normalized to “350W Single Output Switching Power Supply”. The selected variant retains its own DC voltage, rated current, current range, rated power, adjustment range and typical efficiency. The common page 2 qualification covers 230 VAC input, rated load and 25 °C ambient unless otherwise specified. Shared defaults do not fill missing values. Fingerprints for both originals are in [the reliability report](RELIABILITY.md).

## Blind validation

Two additional official catalogues were reserved before development. Both were opened only for evaluation after freezing extraction, under an anonymous filename. The files came from the same vendor, so the results mainly test layout transfer. An additional ST document tested a different vendor and format. No extraction rules were tuned after opening these files. Comparison used independent Poppler text and page layout inspection. A range counts as one reading. The six catalogue parameters above define the coverage denominator, not every number in a PDF.

| Measure | [HDR-60](https://www.meanwell.com/Upload/PDF/HDR-60/HDR-60-SPEC.PDF) | [LRS-100](https://www.meanwell.com/Upload/PDF/LRS-100/LRS-100-SPEC.PDF) | [ST L78](https://www.st.com/resource/en/datasheet/l78.pdf) · additional trial |
| --- | --- | --- | --- |
| Manufacturer correct | 1/1 | 1/1 | 0/1 |
| Model identifiers recovered | 5/5 | 7/7 | 0/16 electrical table headings |
| Usable readings | 5/30 target cells | 42/42 target cells | 2/15 emitted candidates |
| Invalid or insufficiently scoped among emitted | 0/5 | 0/42 | 13/15, including 7 marked conflicts |
| Correct model assignment | 5/5 | 42/42 | No assignments, 0 models identified |
| Traceable original value and source page | 5/5 | 42/42 | 15/15, including incorrectly interpreted lines |
| Relevant diagram selected | 1/1 p. 4 | 1/1 p. 4 | 1/1 p. 3 pin diagram |

HDR-60 recovered DC voltage only. It omitted 25 target cells and did not establish the category. LRS-100 matched the complete target table. The L78 reader misinterpreted an output-current row ending in “Internally limited” as a company name. It failed to separate successive model tables, test conditions, graph labels and ratings. Only the family current ceiling and storage temperature range were counted as usable. Do not rely on the L78 summary or use its candidate readings for engineering decisions. Correct page links alone do not validate interpretation.

SHA-256 of private fixtures, in table order

- `4af7626ce92441bb4806c4d3c47eef0345d1cc45091523ecca1cb70fae6ad80d`
- `cf8537d3816e179442721d907034053942545ce0c44701cb2a70477f81acbd87`
- `ccba643d1b7ced872f7048c58d32edf23cc165febedc984a8592254c47b0ca1a`

## Verification

Run the [reliability suite](RELIABILITY.md#repeat-locally) with the two official documents. Its fixture mode checks the identity, blocked OCR fragments, selected variants, step from drawing to evidence, and exported reports. The generated inputs cover unavailable workers, cancellation, partial pages and other recovery paths. The unit suite includes separate tests for conflicting candidates, repeated headers, malformed bounds, unsupported units, model alignment and operating conditions.

The tested production builds ran locally under /specdelta/ in Chromium 156 and Playwright WebKit 27.2 on Linux. Native macOS Safari was unavailable. The test data, derived screenshots and sample PDFs are kept outside the public repository. Existing Pages deployment and restrictive license remain unchanged.
