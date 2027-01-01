import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await b.newPage();
page.setDefaultTimeout(120000);
page.on("pageerror", console.log);
import { jsPDF } from "jspdf";
import assert from "node:assert/strict";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
const show = async (name) => {
  await page.waitForTimeout(300);
  await page.screenshot({ path: "docs/screens/" + name + ".png" });
  console.log(name);
};
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const home = () => page.locator(".brand").click();
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto("http://localhost:4173/specdelta/");
await page.waitForSelector(".thumb");
await show("entry");
for (const [i, id] of ["taycan", "noctua", "longi"].entries()) {
  const start = Date.now();
  await page.locator(".examples button").nth(i).click();
  await page.waitForSelector("canvas");
  await page.waitForSelector(".waiting", { state: "hidden" });
  console.log("ready ms", Date.now() - start);
  await show(id);
  console.log("through screenshot ms", Date.now() - start);
  assert.equal((await page.locator(".spec").count()) >= 6, true);
  assert.equal(
    await page.getByRole("button", { name: "Overlay", exact: true }).count(),
    i === 1 ? 1 : 0,
  );
  const visibility = page.locator(".node button[aria-label]").first();
  await visibility.click();
  await visibility.click();
  await page.locator("canvas").click();
  await page.waitForSelector(".node.active");
  await click("Restore assembly");
  await click(i === 2 ? "635M" : i ? "A12x15" : "Gen 1");
  await click("Compare");
  if (i === 1) {
    await page.getByLabel("Dimensions", { exact: true }).uncheck();
    await page.getByLabel("Dimensions", { exact: true }).check();
  } else {
    assert.equal(await page.getByRole("button", { name: "Reveal" }).count(), 0);
    await page.waitForSelector(".reading");
  }
  await click("Performance comparison");
  await show(id + "-performance");
  await click(i ? "Next difference" : "Next change");
  await show(id + "-next");
  await click(i ? "Previous difference" : "Previous change");
  await click("Model");
  await click("Zoom in");
  await click("Zoom out");
  await click("Expand");
  await click("Expand");
  if (i) {
    await click("Wireframe");
    await show(id + "-wireframe");
    await click("X-ray");
    await show(id + "-xray");
    await click("Solid");
    if (i === 1) {
      for (const name of [
        "Side by side",
        "Reveal",
        "Overlay",
        "Changes only",
      ]) {
        await click(name);
        if (name === "Reveal")
          await page.getByLabel("Reveal divider").fill("56");
        if (name === "Overlay")
          await page.getByLabel("Overlay opacity").fill("85");
        await show(name.replaceAll(" ", "-"));
      }
      await click("Model");
      await click("Reset view");
      await click("Export report");
      const download = page.waitForEvent("download", { timeout: 150000 });
      await click("Download PDF");
      await (await download).saveAs("docs/frame-comparison.pdf");
    }
  }
  if (!i) {
    await click("Wireframe");
    await show("wireframe");
    await click("X-ray");
    await show("xray");
    await click("Battery Δ");
    await show("selection");
    await click("Isolate");
    await show("battery");
    await click("Restore assembly");
    await click("Solid");
    await click("Changes only");
    await show("changes");
    await click("Performance comparison");
    await click("Export report");
    const dl = page.waitForEvent("download", { timeout: 150000 });
    await click("Download PDF");
    await (await dl).saveAs("docs/example.pdf");
  }
  await click("Restore assembly");
  await click("Exploded view");
  await show(id + "-exploded");
  await page.selectOption("select", "Top");
  await click("Fit");
  await page.selectOption("select", "Front");
  await page.selectOption("select", "Side");
  await click("Reset view");
  await home();
}
await page.reload();
await page.waitForSelector(".recent");
assert.equal(await page.locator(".recent").count(), 3);
await page.getByLabel("Delete project").first().click();
await page.reload();
await page.waitForSelector(".recent");
assert.equal(await page.locator(".recent").count(), 2);
function file(text, name = "taycan.pdf") {
  const pdf = new jsPDF();
  pdf.text(text, 10, 20);
  return {
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf.output("arraybuffer")),
  };
}
const locked = new jsPDF({
  encryption: { userPassword: "example", ownerPassword: "another" },
});
await page
  .locator("input")
  .setInputFiles([
    { ...file(""), buffer: Buffer.alloc(0) },
    { ...file(""), buffer: Buffer.from(locked.output("arraybuffer")) },
    file("Porsche Taycan 2024 105 kWh"),
    file("An unrelated document"),
    file("Taycan Hi-MO 9"),
    file("test", "other.txt"),
    { ...file(""), buffer: Buffer.from("bad") },
  ]);
for (const text of [
  "Password protected",
  "Empty file",
  "Identified",
  "Unsupported product",
  "Multiple possible matches",
  "Unsupported format",
  "Unable to read PDF",
])
  await page.getByText(text).first().waitFor({ timeout: 8000 });
await page.locator("article button:not(.close)").first().click();
await page
  .getByText(/p. 1 ·/)
  .first()
  .waitFor();
await home();
for (const [width, height] of [
  [1920, 1080],
  [1280, 720],
  [1024, 768],
  [390, 844],
]) {
  await page.setViewportSize({ width, height });
  await page.reload();
  await page.locator(".examples button").first().click();
  await page.waitForSelector("canvas");
  await page.waitForSelector(".waiting", { state: "hidden" });
  await show("size" + width);
  await click("Performance comparison");
  await show("performance" + width);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await home();
}
await b.close();
assert.deepEqual(errors, []);
