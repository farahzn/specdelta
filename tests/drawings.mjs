// Local-only browser acceptance. Fixture names and sources in docs/pass07.md.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { jsPDF } from "jspdf";
const root = process.env.SPECDELTA_FIXTURES,
  out = process.env.SPECDELTA_OUTPUT,
  engine = process.argv[2] || "chromium";
const b = await (engine === "webkit"
  ? webkit.launch()
  : chromium.launch({
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox"],
    }));
const p = await b.newPage({ viewport: { width: 1500, height: 950 } });
const errors = [];
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => errors.push(e.message));
const button = (name) => p.getByRole("button", { name, exact: true }).first();
const click = (name) => button(name).click();
const ready = () =>
  p.waitForFunction(
    () =>
      document.querySelectorAll(".paperFrame canvas").length &&
      [...document.querySelectorAll(".paperFrame canvas")].every(
        (c) => c.width > 500,
      ) &&
      !document.body.innerText.includes("Rendering page…"),
  );
async function open(...paths) {
  await p.goto(
    process.env.SPECDELTA_BASE || "http://localhost:4173/specdelta/",
  );
  await p
    .locator("input[type=file]")
    .setInputFiles(
      paths.map((x) => (typeof x === "string" ? root + "/" + x + ".pdf" : x)),
    );
}
async function shot(name) {
  console.log(engine, name);
  if (out)
    await p.screenshot({ path: out + "/" + engine + "-" + name + ".png" });
}
async function report(name, notes = true) {
  await click("Export report");
  if (!notes) await p.locator("input[name=notes]").uncheck();
  const waiting = p.waitForEvent("download");
  await click("Download PDF");
  const d = await waiting;
  if (out) await d.saveAs(out + "/" + engine + "-" + name + ".pdf");
  return execFileSync("pdftotext", [await d.path(), "-"], { encoding: "utf8" });
}
async function drag(ax = 0.22, ay = 0.28, bx = 0.74, by = 0.7) {
  const box = await p.locator(".paperFrame canvas").first().boundingBox();
  await p.mouse.move(box.x + box.width * ax, box.y + box.height * ay);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width * bx, box.y + box.height * by, {
    steps: 5,
  });
  await p.mouse.up();
}
async function annotate(type) {
  await click("Annotate");
  await click(type);
  // Simulated user gesture on the reviewed test figure. No application mapping.
  if (type === "Dimension reference") await drag(0.14, 0.735, 0.43, 0.735);
  else await drag(0.153, 0.25, 0.49, 0.79);
  await p.getByLabel("Note", { exact: true }).fill("Review clearance");
  if (type === "Dimension reference") {
    const menu = p.getByLabel("Link reading");
    await menu.selectOption({
      label: await menu
        .locator("option")
        .filter({ hasText: "Length" })
        .first()
        .innerText(),
    });
  }
  await click("Save annotation");
  await click("Annotate 1");
}
try {
  await open("LRS-50", "LRS-150");
  await p.getByLabel("Source model").waitFor();
  await p.waitForFunction(
    () =>
      document.querySelectorAll(".picker select:first-child option").length ===
      12,
  );
  for (const [label, id] of [
    ["Source model", "LRS-50-12"],
    ["Compare with", "LRS-150-12"],
  ]) {
    const select = p.getByLabel(label);
    await select.selectOption(
      await select
        .locator("option")
        .filter({ hasText: id })
        .first()
        .getAttribute("value"),
    );
  }
  await ready();
  assert.equal(await p.locator(".paper").count(), 2);
  console.log(await p.locator(".compareBand").innerText());
  assert.match(await p.locator(".compareBand").innerText(), /\+60 mm/);
  await click("Next difference");
  assert.match(await p.locator(".compareBand").innerText(), /\+15 mm/);
  await click("Previous difference");
  await click("Sync navigation");
  await click("Zoom in");
  assert(
    await p
      .locator(".paperFrame canvas")
      .evaluateAll((cs) => cs.every((c) => c.style.transform.includes("1.4"))),
  );
  await click("Fit");
  for (const paper of await p.locator(".paper").all())
    await paper
      .getByRole("button", { name: "Focus figure", exact: true })
      .click();
  await annotate("Dimension reference");
  await shot("comparison");
  const text = await report("comparison");
  assert.match(text, /Review clearance/);
  assert.match(text, /\+60 mm/);
  assert.doesNotMatch(await report("clean", false), /Review clearance/);
  await p.locator(".compareBand button").filter({ hasText: "99 mm" }).click();
  await ready();
  await shot("source");
  await click("Source pages");
  await ready();
  await button("Annotate 1").waitFor();
  const first = p.locator(".paperFrame canvas").first();
  const width = await first.evaluate((c) => c.width);
  await click("Select area");
  await drag();
  await p.waitForFunction(
    (w) => document.querySelector(".paperFrame canvas").width < w * 0.6,
    width,
  );
  await button("Full page").waitFor();
  await click("Full page");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1500, height: 950 });
  await open("supply");
  await ready();
  await p.getByLabel("Compare with").selectOption("3");
  await ready();
  assert.equal(await p.locator(".paper").count(), 1);
  assert.match(await p.locator(".compareBand").innerText(), /8.7 V/);
  await click("Visuals");
  await p.waitForFunction(() =>
    [...document.querySelectorAll(".thumbs canvas")].every(
      (c) => c.width < 300,
    ),
  );
  await p.waitForTimeout(500);
  await shot("visuals");
  await click("Visuals");
  await click("Focus figure");
  await shot("shared");
  assert.match(await report("shared"), /8.7 V/);
  await open("hh");
  await ready();
  await p.locator(".paper select").selectOption("5");
  await ready();
  await click("Visuals");
  await p.waitForFunction(
    () => document.querySelector(".thumbs canvas")?.width < 300,
  );
  await shot("navigator");
  await click("Visuals");
  if (await button("Focus figure").count()) await click("Focus figure");
  else {
    await click("Select area");
    await drag();
  }
  await shot("focus");
  await annotate("Rectangle");
  const pixels = () =>
    p
      .locator(".paperFrame canvas")
      .evaluate((c) => c.toDataURL().slice(0, 200000));
  const reference = await pixels();
  await click("Zoom in");
  await drag();
  await click("Fit");
  assert.equal(await pixels(), reference);
  await click("Annotate 1");
  await shot("annotated");
  await p
    .getByText(/U1 · Rectangle/)
    .first()
    .click();
  await p.getByLabel("Note", { exact: true }).fill("Check mounting clearance");
  await click("Save annotation");
  assert.match(await report("fan"), /Check mounting clearance/);
  await p
    .getByText(/U1 · Rectangle/)
    .first()
    .click();
  await click("Delete");
  assert.equal(await p.getByText(/U1 · Rectangle/).count(), 0);
  const generated = (lines) => ({
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(new jsPDF().text(lines, 15, 20).output("arraybuffer")),
  });
  await open(
    generated([
      "Manufacturer: Test Instruments",
      "Category: Motor",
      "Model: Q11",
      "Length: 10 cm",
      "Power: 1 kW",
    ]),
  );
  await p.locator(".readings").waitFor();
  await shot("text");
  assert.match(await report("text"), /10 cm/);
  await p.locator(".inspector .sourceJump").first().click();
  await ready();
  await open(generated(["Meeting agenda", "Review next quarter"]));
  await click("Open document pages");
  await ready();
  await shot("fallback");
  assert.equal(await p.locator(".inspector .spec").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Passed", engine, b.version());
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(0, 800));
  await shot("error");
  throw e;
} finally {
  await b.close();
}
