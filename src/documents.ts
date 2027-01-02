import { differences } from "./imports";
import { inspectPage } from "./pages";
import type { Sheet } from "./open";
// © 2027 Farah Zainab
import { analyze, type Cell, type RecordSet } from "./intelligence";
import { identify, format, type Product } from "./domain";
import { Trace, withPdf } from "./pdf";
export type DocumentResult = {
  media?: import("./imports").Media;
  group?: string;
  key: string;
  name: string;
  size: number;
  message: string;
  result?: ReturnType<typeof identify>;
  records?: RecordSet[];
  fallback?: RecordSet;
  url: string;
  done?: boolean;
  file: File;
  controller: AbortController;
};
export async function read(
  file: File,
  url: string,
  progress: (change: Partial<DocumentResult>) => void,
  signal: AbortSignal,
) {
  if (!file.size)
    return progress({ message: "Empty file. Choose a PDF with content." });
  if (!/\.pdf$/i.test(file.name))
    return progress({ message: "Unsupported format. Choose a PDF." });
  const trace = new Trace();
  try {
    trace.stage = "file";
    if (file.size > 128 * 1024 * 1024) throw new RangeError();
    const bytes = await file.arrayBuffer();
    await withPdf(bytes, trace, signal, async (pdf) => {
      const pages: Cell[][] = [],
        sheets: Sheet[] = [],
        issues: string[] = [];
      const note = (e: unknown) => {
        signal.throwIfAborted();
        issues.push(trace.issue(e));
      };
      const count = Math.min(pdf.numPages, 300);
      if (count < pdf.numPages)
        issues.push(
          "Only the first 300 pages were processed. Open the original for remaining pages.",
        );
      for (let i = 1; i <= count; i++) {
        signal.throwIfAborted();
        trace.page = i;
        progress({ message: "Reading page " + i + " of " + count });
        const sheet = {
          file: file.name,
          url,
          page: i,
          label: "Source page",
          score: 0,
        };
        sheets.push(sheet);
        pages.push([]);
        trace.stage = "page";
        let page;
        try {
          page = await pdf.getPage(i);
        } catch (e) {
          note(e);
          sheet.label = "Unavailable · page";
          sheet.score = -1;
          continue;
        }
        try {
          trace.stage = "text";
          try {
            const content = await page.getTextContent();
            pages[i - 1] = content.items.flatMap((t) =>
              "str" in t && t.str.trim()
                ? [
                    {
                      text: t.str.trim(),
                      x: t.transform[4],
                      y: t.transform[5],
                      h: t.height,
                      w: t.width,
                    },
                  ]
                : [],
            );
          } catch (e) {
            note(e);
          }
          if (i <= 24) {
            trace.stage = "operators";
            progress({
              message: "Finding visuals · page " + i + " of " + count,
            });
            try {
              sheets[i - 1] = await inspectPage(
                page,
                pages[i - 1],
                file.name,
                url,
                trace,
              );
            } catch (e) {
              note(e);
            }
          }
        } finally {
          page.cleanup();
        }
      }
      trace.page = undefined;
      progress({ message: "Matching model labels and table columns…" });
      const text = pages
        .flat()
        .map((c) => c.text)
        .join(" ");
      let result,
        records: RecordSet[] = [];
      trace.stage = "identity";
      try {
        result = identify(text);
      } catch (e) {
        note(e);
      }
      trace.stage = "extraction";
      try {
        records = analyze(pages, file.name, url);
      } catch (e) {
        note(e);
      }
      const target = sheets.find((s) => s.ocr);
      if (
        target &&
        !records.some(
          (r) =>
            r.asset ||
            (r.fields.length &&
              (r.model !== "Unidentified product" || target.page !== 1)),
        )
      ) {
        trace.page = target.page;
        progress({
          message: "Local OCR · page " + target.page + " · remove to cancel",
        });
        try {
          trace.stage = "ocr-init";
          const { recognize } = await import("./recognize");
          trace.stage = "page";
          const words = await recognize(
            await pdf.getPage(target.page),
            trace,
            signal,
          );
          trace.stage = "extraction";
          pages[target.page - 1] = records.some((r) => r.fields.length)
            ? words.map((c) => ({ ...c, identityOnly: true }))
            : words;
          const scanned = [target.page];
          if (
            words.some((c) =>
              /model|specification|description|part no/i.test(c.text),
            ) &&
            !records.some((r) => r.model !== "Unidentified product")
          ) {
            const more = sheets.filter((s) => s.ocr && s !== target);
            const drawing = more.slice().sort((a, b) => b.score - a.score)[0];
            for (const sheet of new Set(
              [drawing, ...more].filter(Boolean).slice(0, 4),
            )) {
              if (scanned.length >= 4) break;
              trace.page = sheet.page;
              progress({
                message:
                  "Checking identity · page " +
                  sheet.page +
                  " · remove to cancel",
              });
              try {
                trace.stage = "page";
                pages[sheet.page - 1] = await recognize(
                  await pdf.getPage(sheet.page),
                  trace,
                  signal,
                  true,
                );
                scanned.push(sheet.page);
              } catch (e) {
                note(e);
              }
            }
          }
          trace.page = undefined;
          trace.stage = "extraction";
          const revised = analyze(pages, file.name, url);
          if (revised.length) records = revised;
          issues.push(
            "Local OCR on p. " +
              target.page +
              (scanned.length > 1
                ? " · identity headers on pp. " + scanned.slice(1).join(", ")
                : "") +
              ". Provisional readings. Check the original.",
          );
        } catch (e) {
          note(e);
          issues.push(
            "PDF opened. Text recognition is incomplete. Inspect the original pages.",
          );
        }
      }
      signal.throwIfAborted();
      trace.page = undefined;
      trace.stage = "workspace";
      const fallback: RecordSet = {
        file: file.name,
        url,
        asset: "",
        model: "Unidentified product",
        maker: "",
        category: "",
        family: "",
        type: "Visual document",
        version: "",
        fields: [],
        sheets,
        ambiguities: [
          "No reliable readings. Inspect the original pages.",
          ...issues,
        ],
      };
      progress({ message: "Preparing workspace…" });
      for (const r of records) {
        r.sheets = sheets;
        r.ambiguities.push(...issues);
      }
      if (
        !records.length &&
        (issues.length ||
          (sheets.some((s) => s.score > 0) &&
            (!text ||
              /schematic|diagram|drawing|datasheet|technical specification/i.test(
                text,
              ))))
      )
        records = [fallback];
      const message = records.length
        ? records
            .map((r) => r.model + " · " + r.fields.length + " readings")
            .join(" / ")
        : (result?.matches.length ?? 0) > 1
          ? "Multiple possible matches"
          : result?.matches.length
            ? "Family only · exact model or readings uncertain"
            : "No clear technical evidence. Inspect the source pages.";
      progress({
        result,
        records,
        fallback,
        message: [message, ...issues].join(" "),
      });
    });
  } catch (e) {
    if (!signal.aborted) progress({ message: trace.issue(e) });
  }
}
export async function report(
  p: Product,
  part: string,
  context: string,
  views: { mode: string; image: string }[],
  comparison: boolean,
  evidence: boolean,
  activeField?: string,
  native: import("./visual").Capture[] = [],
  details: string[] = [],
  pinned: import("./visual").Capture[] = [],
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ compress: true, unit: "pt", format: "a4" });
  const date = new Date().toISOString().slice(0, 10);
  const footer = () => {
    pdf
      .setFontSize(9)
      .setTextColor("#526077")
      .text("Generated with SpecDelta   /   © 2027 Farah Zainab", 40, 806)
      .text(date, 480, 806);
  };
  footer();
  let y = 48;
  function room(h: number) {
    if (y + h > 780) {
      pdf.addPage();
      footer();
      y = 48;
    }
  }
  function line(text: string, size = 11, bold = false, color = "#222d40") {
    pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    for (const row of pdf.splitTextToSize(text, 512)) {
      room(size + 6);
      pdf.setFontSize(size).setTextColor(color).text(row, 40, y);
      y += size + 6;
    }
  }
  line("specdelta.    /    TECHNICAL ANALYSIS", 11, true, "#315ce5");
  line(
    native.some((x) => x.imported) && p.labels.length === 2
      ? p.labels.join(" / ")
      : p.name,
    18,
    true,
  );
  line(
    p.subtitle +
      "   /   " +
      p.labels.join("  vs  ") +
      "   /   " +
      p.relationship,
  );
  line(context.slice(0, 160));
  if (native.length === 2) {
    room(340);
    line(
      "Visual comparison / independent scales, no calibrated alignment",
      11,
      true,
    );
    const top = y;
    native.forEach((item, i) => {
      const { width, height } = pdf.getImageProperties(item.image);
      const scale = Math.min(248 / width, 268 / height);
      pdf.addImage(
        item.image,
        "JPEG",
        40 + 262 * i + (248 - width * scale) / 2,
        top,
        width * scale,
        height * scale,
      );
    });
    y += 280;
    line("Left / " + native[0].label, 9, true);
    line("Right / " + native[1].label, 9, true);
  }
  if (native.some((v) => v.imported)) {
    line(
      "Imported geometry / independent camera fit. Display colors only. Full-model bounds follow file axes. No alignment or certified inspection.",
      10,
    );
    if (native.length === 2)
      for (const d of differences(native[0].extent, native[1].extent))
        line(d.replace("→", "to").replace("Δ", "difference"), 10, true);
  } else if (native.length)
    line(
      "Original document or image at display scale. Visual labels are estimates. User marks (U) are references only and do not establish physical measurements.",
      9,
    );
  if (pinned.length)
    line(
      "Pinned source snapshot / marks reflect the time of pinning and are user references only.",
      9,
    );
  for (const item of [...native, ...pinned]) {
    const { width, height } = pdf.getImageProperties(item.image);
    const scale = Math.min(510 / width, 560 / height);
    room(height * scale + 112);
    line(
      (item.imported ? "Imported model · " : "Original document · ") +
        (pinned.includes(item) ? "Pinned / " : "") +
        item.label,
      10,
      true,
    );
    room(height * scale + 24);
    pdf.addImage(
      item.image,
      "JPEG",
      (595 - width * scale) / 2,
      y,
      width * scale,
      height * scale,
    );
    y += height * scale + 20;
    for (const note of item.legend)
      line(
        (item.imported ? "" : "User annotation ") + note,
        10,
        true,
        "#215be2",
      );
  }
  for (const detail of new Set(details)) line(detail, 9);
  const upload = !p.url;
  const rows = p.rows.filter(
    (r) =>
      (!part || r.component === part) &&
      (comparison || !upload || !!(p.labels.length === 1 ? r.before : r.after)),
  );
  const delta =
    rows.find((r) => r.documented && r.id === activeField) ??
    rows.find((r) => r.documented);
  for (const { image, mode } of views) {
    const { width, height } = pdf.getImageProperties(image);
    const scale = Math.min(510 / width, 262 / height);
    room(325);
    pdf.addImage(
      image,
      "PNG",
      (595 - width * scale) / 2,
      y,
      width * scale,
      height * scale,
    );
    y += height * scale + 17;
    line(
      (mode === "Wireframe" ? "Technical sketch" : mode) +
        "   /   " +
        (part || "Complete product") +
        "   /   Illustrative geometry",
      10,
      true,
    );
    y += 12;
    if (mode === "Geometry")
      line(p.labels.join("   /   ") + " · equal scale", 10);
    else if (delta && comparison)
      line(
        delta.component +
          " / " +
          delta.parameter +
          "   " +
          format(delta.before) +
          " to " +
          format(delta.after) +
          "   " +
          delta.change,
        10,
        false,
        "#2856da",
      );
  }
  if (comparison && delta) {
    room(126);
    line(delta.kind + " · " + delta.parameter, 13, true);
    line(delta.conditions ?? delta.component, 10);
    const bars = delta.visual === "Bars" || delta.visual === "Duration";
    for (const [i, f] of [delta.before, delta.after].entries()) {
      if (bars) {
        pdf.setFillColor("#eaf0f6").rect(215, y - 8, 322, 8, "F");
        pdf
          .setFillColor(i ? "#2856da" : "#687c96")
          .rect(215, y - 8, 322 * delta.scale[i], 8, "F");
      }
      line(p.labels[i] + "   " + format(f), 11, true);
    }
    line(
      p.term + " · " + delta.change + (bars ? "   /   Zero baseline" : ""),
      10,
      true,
      "#2856da",
    );
  }
  room(85);
  line(
    upload
      ? rows.some((r) =>
          [r.before, r.after].some((f) => f?.source?.method === "Local OCR"),
        )
        ? "Extracted specifications · OCR provisional"
        : "Extracted specifications"
      : "Reference specifications",
    14,
    true,
  );
  if (!rows.length) line("No specifications available for this component.");
  if (comparison && rows.length) {
    const table = (values: string[]) => {
      pdf.setFontSize(9);
      const wrapped = values.map(
        (v, i) => pdf.splitTextToSize(v, [128, 79, 79, 194][i]) as string[],
      );
      const height = 12 * Math.max(...wrapped.map((c) => c.length)) + 11;
      room(height);
      wrapped.forEach((v, i) =>
        pdf.setFontSize(9).text(v, [40, 176, 265, 354][i], y),
      );
      y += height;
    };
    const header = () => table(["Parameter", ...p.labels, p.term]);
    room(48);
    header();
    for (const r of rows) {
      if (y > 750) {
        room(50);
        header();
      }
      pdf.setDrawColor("#d2dbe4").line(40, y - 15, 555, y - 15);
      table([
        r.parameter,
        r.before ? format(r.before) : "—",
        r.after ? format(r.after) : "—",
        r.change,
      ]);
    }
  } else
    for (const r of rows)
      line(
        r.parameter +
          " · " +
          p.labels.at(-1) +
          " · " +
          format(p.labels.length === 1 ? r.before : r.after),
      );
  if (upload) {
    line(
      "Extracted from uploaded documents · verify against original pages",
      11,
      true,
    );
    for (const row of rows) {
      const readings = comparison
        ? [row.before, row.after]
        : [p.labels.length === 1 ? row.before : row.after];
      for (const field of readings) {
        if (!field?.source) continue;
        const src = field.source;
        room(45);
        line(
          [
            field.model,
            field.parameter,
            format(field),
            field.kind,
            field.validation,
            field.conditions,
            field.testSetup,
            field.conflict ? "Conflicting evidence" : "",
          ]
            .filter(Boolean)
            .join(" · "),
          10,
          true,
        );
        line(
          src.title + " / " + src.page + " · " + src.text.replaceAll("₂", "2"),
          9,
        );
      }
    }
    line(p.conditions, 9);
    line(
      views.length
        ? "Illustrative asset. Only cited readings come from the upload. Verify before engineering use."
        : "Check extracted readings and original document pages before use.",
    );
    pdf.save("specdelta-upload-" + date + ".pdf");
    return;
  }
  if (comparison)
    for (const r of rows)
      if (r.before?.source)
        line(
          r.kind +
            " · " +
            r.parameter +
            " · " +
            r.before.status +
            " / " +
            r.after?.status +
            " · " +
            r.before.source.page +
            (r.after?.source?.page !== r.before.source.page
              ? " / " + r.after?.source?.page
              : ""),
          9,
        );
  line(p.conditions);
  if (evidence) {
    line("Evidence register · Manufacturer sources", 10, true);
    for (const ref of p.references) {
      room(20);
      pdf
        .setFontSize(9)
        .setTextColor("#315ce5")
        .textWithLink(ref.url, 40, y, { url: ref.url });
      y += 17;
    }
    room(16);
    pdf
      .setFontSize(9)
      .setTextColor("#315ce5")
      .textWithLink(p.url, 40, y, { url: p.url });
    y += 22;
  }
  line(
    "Uploaded text does not establish a revision. Geometry is illustrative and is not manufacturer CAD. Independently verify before any engineering, compatibility or safety decision.",
    10,
  );
  pdf.save("specdelta-" + p.id + "-analysis-" + date + ".pdf");
}
