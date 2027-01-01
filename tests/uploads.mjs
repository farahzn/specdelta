import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { jsPDF } from "jspdf";
import { execFileSync } from "node:child_process";
const root = process.env.SPECDELTA_FIXTURES;
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(45000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("request", (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith("http://localhost:4173/"))
    errors.push(r.url());
});
p.on("dialog", async (d) => {
  console.log(d.message());
  await d.dismiss();
});
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const shot = async (n) => {
  await p.waitForTimeout(300);
  await p.screenshot({ path: "docs/screens/upload-" + n + ".png" });
  console.log(n);
};
const upload = async (...files) => {
  await p.goto("http://localhost:4173/specdelta/");
  await p
    .locator("input[type=file]")
    .setInputFiles(
      await Promise.all(
        files.map(async (f, i) => ({
          name: "sheet-" + (i + 1) + ".pdf",
          mimeType: "application/pdf",
          buffer:
            typeof f === "string" ? await readFile(root + "/" + f + ".pdf") : f,
        })),
      ),
    );
  await p.locator(".sourceInfo").waitFor();
  if (await p.locator(".stage").count()) {
    await p.waitForSelector("canvas");
    await p.waitForSelector(".waiting", { state: "hidden" });
  }
  const text = await p.locator("body").innerText();
  console.log(text.slice(0, 115), await p.locator(".spec").count());
  return text;
};
async function pdf(path) {
  await click("Export report");
  const part = p.locator("input[name=part]");
  if (await part.count()) await part.uncheck();
  const result = p.waitForEvent("download", { timeout: 120000 });
  await click("Download PDF");
  await (await result).saveAs(path);
  return execFileSync("pdftotext", [path, "-"], { encoding: "utf8" });
}
function fixture(lines) {
  const doc = new jsPDF({ unit: "pt" });
  for (const [x, y, t] of lines) doc.text(t, x, y);
  return Buffer.from(doc.output("arraybuffer"));
}
try {
  if (process.argv.includes("--acceptance")) {
    for (const pair of [["slim","detailed"],["detailed","slim"]]) {
      const text=await upload(...pair);
      for(const value of ["NF-A12x15 PWM","NF-A12x25 PWM","1850 rpm","2000 rpm","94.2 m³/h","102.1 m³/h","23.9 dB(A)","22.6 dB(A)","1.53 mmH2O","2.34 mmH2O","General performance","Maximum · without adaptor","65% humidity","27 mm"])
        assert(text.includes(value),value);
      assert.equal(await p.locator(".spec").filter({hasText:"Not comparable"}).count(),4);
      await click("Side by side");
      if(pair[0]==="slim"){
        const report=await pdf(root+"/comparison.pdf");
        for(const value of ["1850 rpm","2000 rpm","Not comparable","+10 mm","65% humidity","2.34 mmH2O"])
          assert(report.includes(value),value);
      }
    }
    assert.deepEqual(errors,[]);
    console.log("Private uploads passed");
  } else if (root) {
    assert.match(await upload("n15"), /1850 rpm/);
    assert.equal(
      await p.getByRole("button", { name: "Compare", exact: true }).count(),
      0,
    );
    await shot("single");
    await p.locator(".citations summary").first().click();await p.getByRole("button",{name:"Preview page"}).first().click();await p.getByRole("button",{name:"Close preview"}).first().waitFor();
    assert.match(await upload("n15", "n25"), /2.34 mmH2O/);
    await click("Side by side");
    await shot("depth");
    await click("Performance comparison");
    await click("Next difference");
    await shot("fans");
    assert.match(await pdf("docs/upload.pdf"), /1850 rpm/);
    assert.match(await upload("pump"), /769 mm/);
    await click("Side by side");
    await shot("pump");
    await click("Performance comparison");
    await click("Next difference");
    await click("Next difference");
    await shot("head");
    assert.match(await p.locator(".reading").innerText(), /61 m/);
    assert.match(await upload("pv"), /53.92 V/);
    await click("Performance comparison");
    await shot("solar");
    assert.equal(await p.getByLabel("Source model").locator("option").count(),8);await p.getByLabel("Compare with").selectOption("3");await p.getByText("640 W",{exact:true}).first().waitFor();
    assert.match(await upload("t19", "t24"), /93.4 kWh/);
    await click("Performance comparison");
    await shot("car");
  }
  const fan = (name, speed) =>
    fixture([
      [30, 40, "Noctua " + name],
      [30, 70, "Specifications"],
      [200, 95, "w/o adaptor"],
      [320, 95, "with L.N.A."],
      [30, 120, "Max. rotational speed"],
      [200, 120, speed + " RPM"],
      [320, 120, "999 RPM"],
    ]);
  for (const speed of [1721, 1789]) {
    const text = await upload(
      fan("NF-A12x15 PWM", speed),
      fan("NF-A12x25 PWM", 2011),
    );
    assert(
      text.includes(speed + " rpm") &&
        text.includes("999 rpm") && text.includes("L.N.A.") &&
        !text.includes("94.2"),
    );
    assert.equal(await p.locator(".spec").count(), 2);
    const report = await pdf("/tmp/changed-" + speed + ".pdf");
    assert(
      report.includes(speed + " rpm") &&
        report.includes("+" + (2011 - speed) + " rpm") &&
        !report.includes("94.2"),
    );
  }
  const other = fixture([
    [30, 40, "Manufacturer: Example Works"],
    [30, 60, "Model: ABC-123"],
    [30, 80, "Rated voltage: 24 V"],
  ]);
  assert.match(await upload(other), /24 V/);
  assert.equal(await p.locator("canvas").count(), 0);
  const notice = fixture([
    [30, 40, "Engineering change notice"],
    [30, 60, "Model: ABC-123"],
    [30, 80, "Length: 10 cm -> 120 mm"],
    [30, 100, "Added component: Guard"],
  ]);
  assert.match(await upload(notice), /\+20 mm/);
  assert.match(await pdf("/tmp/notice.pdf"), /Guard/);
  assert.deepEqual(errors, []);
  console.log("Uploads passed");
} finally {
  await browser.close();
}
