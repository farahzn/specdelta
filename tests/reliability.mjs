// Run against npm run preview. Optional private fixtures: hh.pdf and supply.pdf.
import { chromium, webkit } from "playwright";
import { jsPDF } from "jspdf";
import { readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const engine = process.argv[2] || "chromium";
const browser = await (engine === "webkit"
  ? webkit.launch()
  : chromium.launch({
      executablePath:
        engine === "chromium" ? "/usr/bin/chromium" : chromium.executablePath(),
      args: ["--no-sandbox"],
    }));
console.log(engine, browser.version());
const base = process.env.SPECDELTA_BASE || "http://localhost:4173/specdelta/",
  root = process.env.SPECDELTA_FIXTURES,
  out = process.env.SPECDELTA_OUTPUT;
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(120000);
const errors = [],
  assets = new Map();
p.on("pageerror", (e) => errors.push(e.name));
p.on("request", (r) => {
  if (
    /^https?:/.test(r.url()) &&
    (!r.url().startsWith(base) || r.method() !== "GET")
  )
    errors.push("nonlocal request");
});
p.on("response", (r) => {
  if (r.status() !== 304 && /pdf-|ocr\//.test(r.url()))
    assets.set(r.url().slice(base.length), [
      r.status(),
      r.headers()["content-type"],
    ]);
});
p.on("requestfailed", (r) =>
  console.log("request failed", r.url().split("/").pop().slice(0, 40)),
);
await p.addInitScript(() => {
  window.issues = [];
  const warn = console.warn;
  console.warn = (...args) => {
    if (args[0] === "SpecDelta PDF") window.issues.push(args[1]);
    warn(...args);
  };
});
const file = (buffer) => ({
  buffer,
  name: "private.pdf",
  mimeType: "application/pdf",
});
const generated = (d) => file(Buffer.from(d.output("arraybuffer")));
async function open(...files) {
  await p.goto(base);
  await p.locator("input[type=file]").first().setInputFiles(files);
}
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const body = () => p.locator("body").innerText();
const ready = async () => {
  await p.locator(".paperFrame canvas").first().waitFor();
  await p
    .getByText("Rendering page…", { exact: true })
    .first()
    .waitFor({ state: "hidden" });
  assert.doesNotMatch(
    await body(),
    /Page unavailable|damaged PDF|could not be opened/,
  );
  assert(
    await p
      .locator(".paperFrame canvas")
      .first()
      .evaluate((c) => c.width > 500 && c.height > 500),
  );
};
const shot = async (id) => {
  if (out) {
    await mkdir(out, { recursive: true });
    await p.screenshot({ path: out + "/" + engine + "-" + id + ".png" });
  }
};
try {
  if (root) {
    if (process.argv.includes("--compat"))
      await p.addInitScript(() => {
        delete Promise.withResolvers;
        delete Promise.try;
      });
    for (const id of ["supply", "hh"]) {
      await open(file(await readFile(root + "/" + id + ".pdf")));
      await ready();
      const select = p.locator(".paper select").first();
      assert.equal(await select.locator("option").count(), id === "hh" ? 7 : 4);
      const text = await body();
      console.log(
        id,
        await select.inputValue(),
        await p.locator(".inspector .spec").count(),
        await p.evaluate(() => window.issues),
      );
      assert.deepEqual(await p.evaluate(() => window.issues), []);
      if (id === "hh") {
        assert.match(text, /Local OCR/);
        await select.selectOption("5");
        await ready();
        await shot("drawing");
        assert.match(text, /AFB1212HH/);
        assert.match(text, /DELTA ELECTRONICS/i);
        assert.match(text, /Axial cooling fan/);
        assert.doesNotMatch(
          await p
            .locator(".inspector .spec")
            .allInnerTexts()
            .then((a) => a.join(" ")),
          /113 f|mmHz0|1 3.96/,
        );
        await click("Export report");
        const downloading = p.waitForEvent("download");
        await click("Download PDF");
        const hh = await downloading;
        if (out) await hh.saveAs(out + "/" + engine + "-fan.pdf");
        const contents = execFileSync("pdftotext", [await hh.path(), "-"], {
          encoding: "utf8",
        });
        assert.match(contents, /AFB1212HH/);
        assert.match(contents, /provisional/i);
        assert.doesNotMatch(contents, /113 f|mmHz0|1 3.96/);
        await p
          .locator(".inspector .sourceJump")
          .filter({ hasText: "12 VDC" })
          .first()
          .click();
        await p.waitForFunction(
          () => document.querySelector(".paper select")?.value === "0",
        );
        await ready();
        await shot("table");
        await p.locator(".review summary").click();
        await shot("review");
      } else {
        assert.equal(
          await p.locator(".picker select").first().locator("option").count(),
          8,
        );
        assert(!Array.from(assets.keys()).some((k) => k.startsWith("ocr/")));
        await p.getByLabel("Compare with").selectOption("3");
        await ready();
        await shot(id);
        await click("Export report");
        const download = p.waitForEvent("download");
        await click("Download PDF");
        const d = await download;
        if (out) await d.saveAs(out + "/" + engine + "-sample.pdf");
        const report = execFileSync("pdftotext", [await d.path(), "-"], {
          encoding: "utf8",
        });
        assert.match(report, /Original document/);
        assert.match(report, /LRS-350-12/);
        assert.match(report, /MEAN WELL/);
        assert.match(text, /230VAC input/);
        await p
          .locator(".inspector .sourceJump")
          .filter({ hasText: "12 V" })
          .first()
          .click();
        await p.waitForFunction(
          () => document.querySelector(".paper select")?.value === "1",
        );
        await ready();
        await shot("linked");
      }
    }
    console.log([...assets]);
    for (const match of [
      /^assets\/pdf-worker-/,
      /^assets\/pdf-(?!worker)/,
      /ocr\/worker.min.js/,
      /ocr\/core.js/,
      /ocr\/eng.traineddata/,
    ]) {
      const item = [...assets].find(([url]) => match.test(url));
      assert(item, String(match));
      assert.equal(item[1][0], 200);
      if (item[0].endsWith(".js")) assert.match(item[1][1], /javascript/);
    }
  } else {
    const agenda = generated(new jsPDF().text("Meeting agenda", 20, 20));
    const locked = generated(
      new jsPDF({
        encryption: { userPassword: "secret", ownerPassword: "example" },
      }),
    );
    await open(file(Buffer.alloc(0)), file(Buffer.from("bad")), locked, agenda);
    for (const re of [
      /Empty file/,
      /Invalid or damaged/,
      /Password protected/,
      /No clear technical/,
    ])
      await p.getByText(re).first().waitFor();
    await click("Open document pages");
    await ready();
    const large = new jsPDF();
    for (let i = 0; i < 300; i++) large.addPage();
    await open(generated(large));
    await ready();
    assert.match(await body(), /first 300 pages/);
    console.log("negative and page limit passed");
    const worker = "**/assets/pdf-worker-*.js";
    await p.route(worker, (r) => r.abort());
    await open(agenda);
    await p.getByText(/PDF worker could not start/).waitFor();
    await p.unroute(worker);
    await click("Retry analysis");
    await click("Open document pages");
    await ready();
    const doc = new jsPDF().text(["Voltage: 12 V", "Power: 23 W"], 15, 20);
    doc.addPage().text("Footer", 20, 20);
    // Inject faults only in the test browser's copy of PDF.js.
    const chunk = /\/assets\/pdf-(?!worker)[^/]+\.js$/;
    await p.route(chunk, async (r) => {
      const response = await r.fetch(),
        js = await response.text();
      const body = js
        .replace(
          /getPage\((\w+)\)\{return this\._transport.getPage/,
          'getPage($1){if($1===2)throw new Error("private-path");return this._transport.getPage',
        )
        .replace(
          /getOperatorList\(\{intent:([^}]+)\}=\{\}\)\{/,
          '$&throw new Error("private-path");',
        );
      await r.fulfill({
        response,
        headers: { ...response.headers(), "cache-control": "no-store" },
        body,
      });
    });
    await open(generated(doc));
    await p.locator(".native").waitFor();
    assert.match(await body(), /23 W/);
    assert.match(await body(), /Unidentified product/);
    const issues = await p.evaluate(() => window.issues);
    console.log(issues);
    assert.deepEqual(
      issues.map((x) => x.stage),
      ["operators", "page"],
    );
    assert(!JSON.stringify(issues).includes("private-path"));
    await p.unroute(chunk);
    // Fail only the second preview. Page one remains selectable and renders again.
    const two = new jsPDF().text("Meeting agenda", 20, 20);
    two.addPage().text("Discussion", 20, 20);
    await open(generated(two));
    await click("Open document pages");
    await ready();
    await p.evaluate(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (...args) {
        if (this.closest(".paperFrame")) throw new Error("private-path");
        return get.apply(this, args);
      };
      window.restore = () => (HTMLCanvasElement.prototype.getContext = get);
    });
    const pages = p.locator(".paper select");
    await pages.selectOption("1");
    await p.getByText(/Page unavailable/).waitFor();
    assert(
      await p.evaluate(() =>
        window.issues.some((x) => x.stage === "render" && x.page === 2),
      ),
    );
    await p.evaluate(() => window.restore());
    await pages.selectOption("0");
    await ready();
    const scan = new jsPDF();
    const image = await p.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 500;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 800, 500);
      ctx.fillStyle = "black";
      ctx.font = "40px sans-serif";
      ctx.fillText("Image only", 25, 120);
      return c.toDataURL("image/jpeg");
    });
    scan.addImage(image, "JPEG", 5, 15, 180, 112);
    const script = "**/ocr/worker.min.js";
    await p.route(script, (r) => r.abort());
    await open(generated(scan));
    await ready();
    assert.match(await body(), /Text recognition is incomplete/);
    assert(
      await p.evaluate(() =>
        window.issues.some((x) => x.rendered && x.stage === "ocr-worker"),
      ),
    );
    await shot("recovery");
    await p.unroute(script);
    // A worker that loads but rejects the recognition job.
    await p.route(script, (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: 'onmessage=({data:{action}})=>postMessage({action,status:action==="recognize"?"reject":"resolve"})',
      }),
    );
    await open(generated(scan));
    await ready();
    assert(
      await p.evaluate(() =>
        window.issues.some((x) => x.rendered && x.stage === "recognition"),
      ),
    );
    await p.unroute(script);
    await p.route(script, (r) =>
      r.fulfill({ contentType: "text/javascript", body: "onmessage=()=>{}" }),
    );
    await p.addInitScript(() => {
      window.stopped = 0;
      window.Worker = class extends Worker {
        constructor(url, options) {
          super(url, options);
          this.ocr = String(url).endsWith("worker.min.js");
        }
        terminate() {
          if (this.ocr) window.stopped++;
          super.terminate();
        }
      };
    });
    const started = p.waitForRequest(script);
    await open(generated(scan));
    await started;
    await click("Remove file");
    await p.waitForFunction(() => window.stopped === 1);
    assert.equal(await p.locator("article").count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log("Reliability passed");
} finally {
  await browser.close();
}
