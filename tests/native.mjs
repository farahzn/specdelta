// Run with the production preview. Original PDFs stay outside the repository.
import { chromium } from "playwright";
import { jsPDF } from "jspdf";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const base = "http://localhost:4173/specdelta/";
const root = process.env.SPECDELTA_FIXTURES;
const out = process.env.SPECDELTA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(120000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("request", (r) => {
  if (
    /^https?:/.test(r.url()) &&
    (!r.url().startsWith(base) || r.method() !== "GET")
  )
    errors.push(r.url());
});
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const file = (buffer, name = "anonymous.pdf") => ({
  name,
  mimeType: "application/pdf",
  buffer,
});
const generated = (lines) => {
  const d = new jsPDF();
  d.text(lines, 15, 20);
  return file(Buffer.from(d.output("arraybuffer")));
};
const add = async (...files) =>
  p.locator("input[type=file]").setInputFiles(files);
async function open(...files) {
  await p.goto(base);
  await add(...files);
}
async function ready() {
  await p.locator(".native").waitFor();
  await p
    .getByText("Rendering page…", { exact: true })
    .first()
    .waitFor({ state: "hidden" });
  assert.equal(await p.getByText(/Page unavailable/).count(), 0);
  return p.locator("body").innerText();
}
async function exportFile(id) {
  await click("Export report");
  const promise = p.waitForEvent("download");
  await click("Download PDF");
  const d = await promise;
  if (out) await d.saveAs(join(out, id + ".pdf"));
  return execFileSync("pdftotext", [await d.path(), "-"], { encoding: "utf8" });
}
async function capture(id) {
  if (out) await p.screenshot({ path: join(out, id + ".png") });
}
try {
  if (root) {
    for (const id of process.argv.slice(2)) {
      await open(file(await readFile(join(root, id + ".pdf"))));
      const text = await ready();
      const selector = p.locator(".paper select").first();
      const active = (await selector.count())
        ? await selector.inputValue()
        : "readings";
      console.log(id, active, await p.locator(".inspector .spec").count());
      await capture(id);
      const report = await exportFile(id);
      if (active !== "readings") assert.match(report, /Original document/);
      if (id === "delta") {
        for (const s of [
          "AFB1212SH-R00",
          "DELTA ELECTRONICS",
          "Axial cooling fan",
          "12 VDC",
          "3400 R.P.M.",
          "65%",
          "Local OCR",
        ])
          assert(text.includes(s) && report.includes(s), s);
        assert.equal(active, "6");
        await click("Zoom in");
        const box = await p.locator(".paperFrame").boundingBox();
        const x = box.x + box.width / 2,
          y = box.y + box.height / 2;
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(x + 55, y + 20);
        await p.mouse.up();
        assert.match(
          await p.locator(".paperFrame canvas").getAttribute("style"),
          /55px/,
        );
        await capture("pan");
        await click("Fit");
        await selector.selectOption("5");
        await ready();
        await capture("curve");
        await click("Readings");
        await capture("ratings");
      }
      if (id === "supply") {
        assert.equal(
          await p.locator(".picker select").first().locator("option").count(),
          8,
        );
        await p.getByLabel("Compare with").selectOption("3");
        await click("Readings");
        await p.getByText("+8.7 V", { exact: false }).first().waitFor();
        await capture("comparison");
      }
    }
  } else {
    const motor = (id, ...values) =>
      generated([
        "Manufacturer: Test Instruments",
        "Category: Motor",
        "Model: " + id,
        ...values,
      ]);
    await open(motor("Q11", "Length: 10 cm", "Power: 1 kW"));
    await ready();
    assert.equal(await p.locator(".native canvas").count(), 0);
    await add(motor("Q11", "Length: 120 mm", "Material: Copper"));
    await p
      .getByText(/differing evidence/)
      .first()
      .waitFor();
    assert((await p.locator("body").innerText()).includes("Copper"));
    await add(motor("Q12", "Length: 13 cm", "Power: 1300 W"));
    await p
      .getByText(/\+300 W/)
      .first()
      .waitFor();
    const report = await exportFile("synthetic");
    assert(
      report.includes("Conflicting evidence") && report.includes("+300 W"),
    );
    await open(generated(["Meeting agenda", "Review next quarter"]));
    await p.getByText(/No clear technical evidence/).waitFor();
    const image = await p.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 500;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 800, 500);
      ctx.fillStyle = "black";
      ctx.font = "26px sans-serif";
      ctx.fillText("Image only", 15, 50);
      return c.toDataURL("image/jpeg");
    });
    const scan = new jsPDF();
    scan.addImage(image, "JPEG", 5, 15, 180, 112);
    await open(file(Buffer.from(scan.output("arraybuffer"))));
    assert.match(await ready(), /No reliable readings/);
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Specifications");
    await p.locator(".inspector").waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Native checks passed");
} finally {
  await browser.close();
}
