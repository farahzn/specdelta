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
assert.equal(await page.locator(".examples button").count(), 4);
await page.locator(".examples button").last().click();
await page.waitForSelector("canvas");
await page.waitForSelector(".waiting", { state: "hidden" });
await show("pump");
await click("F 40/160A");
await show("pump-small");
await click("Compare");
await show("pump-pair");
await click("Next difference");
await click("Overlay");
await page.getByLabel("Overlay opacity").fill("85");
await show("pump-overlay");
await click("Previous difference");
await click("Reveal");
await page.getByLabel("Reveal divider").fill("65");
await show("pump-reveal");
await click("Model");
await click("Reset view");
for (const mode of ["Wireframe", "X-ray", "Solid"]) {
  await click(mode);
  if (mode !== "Solid") await show("pump-" + mode.toLowerCase());
}
await click("Exploded view");
await show("pump-exploded");
await click("Restore assembly");
await click("Impeller Δ");
await click("Changes only");
await show("pump-material");
await click("Isolate component");
await click("Fit");
await show("pump-isolated");
await click("Restore assembly");
await click("Shaft Δ");
await click("Changes only");
await show("pump-shaft");
await click("Performance comparison");
await click("Next difference");
await show("pump-performance");
assert.match(await page.locator(".reading").innerText(), /61 m/);
await click("Export report");
await page.locator("input[name=part]").uncheck();
const download = page.waitForEvent("download", { timeout: 150000 });
await click("Download PDF");
await (await download).saveAs("docs/pump.pdf");
await home();
const doc = new jsPDF();
doc.text("Pedrollo F 40/160A", 10, 20);
await page.locator("input").setInputFiles({
  name: "pump.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from(doc.output("arraybuffer")),
});
await page
  .getByText("Identified", { exact: true })
  .first()
  .waitFor({ timeout: 15000 });
await page.locator("article button:not(.close)").first().click();
await page
  .getByText(/p. 1 ·/)
  .first()
  .waitFor();
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForSelector("canvas");
await page.waitForSelector(".waiting", { state: "hidden" });
await click("Performance comparison");
await show("pump-mobile");
assert(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
);
await b.close();
assert.deepEqual(errors, []);
