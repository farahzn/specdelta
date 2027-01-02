// Private engineering fixtures. See docs/pass08.md.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
const base = process.env.SPECDELTA_BASE || "http://localhost:4173/specdelta/",
  root = process.env.SPECDELTA_FIXTURES,
  out = process.env.SPECDELTA_OUTPUT,
  engine = process.argv[2] || "chromium";
if (out) await mkdir(out, { recursive: true });
const b = await (engine === "webkit"
  ? webkit.launch()
  : chromium.launch({
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
    }));
const p = await b.newPage({ viewport: { width: 1500, height: 960 } });
p.setDefaultTimeout(90000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("request", (r) => {
  if (
    /^https?:/.test(r.url()) &&
    (!r.url().startsWith(base) || r.method() !== "GET")
  )
    errors.push(r.url());
});
const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click(),
  sel = (label, v) => p.getByLabel(label, { exact: true }).selectOption(v);
const add = (...names) =>
  p
    .locator("input[type=file]")
    .first()
    .setInputFiles(
      names.map((n) => (typeof n === "string" ? root + "/" + n : n)),
    );
async function open(...names) {
  await p.goto(base);
  await add(...names);
}
const shot = async (n) => {
  console.log(engine, n, Math.round(performance.now()));
  if (out) await p.screenshot({ path: out + "/" + engine + "-" + n + ".png" });
};
const mesh = async (n = 1) => {
  await p.waitForFunction(
    (n) =>
      document.querySelectorAll(".meshHost canvas").length === n &&
      [...document.querySelectorAll(".meshHost canvas")].every(
        (c) => c.width > 100,
      ),
    n,
  );
  await p.waitForTimeout(300);
};
async function report(name) {
  await click("Export report");
  const promise = p.waitForEvent("download");
  await click("Download PDF");
  const d = await promise;
  if (out) await d.saveAs(out + "/" + engine + "-" + name + ".pdf");
  return execFileSync("pdftotext", [await d.path(), "-"], { encoding: "utf8" });
}
async function group(names, value) {
  for (const name of names) await sel("Group " + name, value);
}
const A = ["ABX00087.pdf", "ABX00087.obj"],
  B = ["ABX00083.pdf", "ABX00083.obj"];
try {
  await open(...A, ...B);
  await p.getByText("Product evidence", { exact: true }).waitFor();
  const select = p.getByLabel("Group " + A[1], { exact: true });
  assert.equal(await select.inputValue(), "");
  await group(A, "A");
  await group(B, "B");
  await shot("groups");
  await click("Confirm grouping");
  await mesh(2);
  assert.match(
    await p.locator(".inspector").innerText(),
    /Unknown physical scale/,
  );
  for (const id of [A[1], B[1]]) await sel("Units " + id, "mm");
  await p.getByLabel("Sync orientation").check();
  await sel("View ABX00087", "Front");
  await sel("View ABX00087", "Isometric");
  await shot("pair");
  const text = await report("pair");
  for (const s of [
    ...A,
    ...B,
    "Imported model",
    "User-confirmed",
    "difference",
  ])
    assert(text.includes(s), s);
  await click("Manage evidence");
  await group([B[1]], "A");
  await click("Confirm grouping");
  await p.getByLabel("Active model").waitFor();
  await p.getByLabel("Active model").selectOption("1");
  await mesh();
  await click("Manage evidence");
  await group(B, "");
  await click("Confirm grouping");
  await mesh();
  await sel("Units " + A[1], "mm");
  await shot("combined");
  assert.match(await report("combined"), /Imported model/);
  await p.locator(".inspector .spec .sourceJump").first().click();
  await p.locator(".linked").waitFor();
  await p.getByText("Rendering page…").first().waitFor({ state: "hidden" });
  await shot("evidence");
  await click("Pin for report");
  await click("3D model");
  await mesh();
  assert.match(await report("source-model"), /Original document · Pinned/);
  await p.locator(".parts button").nth(1).click();
  await click("Isolate");
  await p.getByLabel("User link " + A[1]).selectOption({ index: 1 });
  await shot("isolate");
  const pinned = await report("linked");
  assert.match(pinned, /Pinned source snapshot/);
  assert.match(pinned, /User link/);
  assert.match(pinned, /Imported model/);
  await click("Show all");
  await open("board.stl");
  await mesh();
  assert.equal(await p.locator(".parts button").count(), 1);
  await sel("Units board.stl", "in");
  assert.match(await p.locator(".bounds").innerText(), /User-confirmed in/);
  await sel("Units board.stl", "mm");
  await click("Wireframe");
  await shot("wire");
  await click("X-ray");
  await click("Solid");
  await click("Fit");
  await click("Reset");
  const box = await p.locator(".meshHost canvas").boundingBox();
  for (const button of ["left", "right"]) {
    await p.mouse.move(box.x + 180, box.y + 200);
    await p.mouse.down({ button });
    await p.mouse.move(box.x + 240, box.y + 250, { steps: 4 });
    await p.mouse.up({ button });
  }
  await p.mouse.wheel(0, -110);
  await shot("standalone");
  await open("board.glb");
  await mesh();
  assert.match(await p.locator(".bounds").innerText(), /GLB metres/);
  await shot("glb");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("phone");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1500, height: 960 });
  await open("board.png", "board.jpg", "board.webp");
  await group(["board.png", "board.jpg", "board.webp"], "A");
  await click("Confirm grouping");
  await p.locator(".paperFrame canvas").waitFor();
  await click("Visuals");
  await p.waitForTimeout(400);
  await shot("photos");
  await click("Visuals");
  for (const index of [1, 2, 0]) {
    await p.locator(".paper select").selectOption(String(index));
    await p.waitForFunction(
      () => document.querySelector(".paperFrame canvas")?.width > 400,
    );
  }
  for (const type of [
    "Point",
    "Rectangle",
    "Text note",
    "Reference line",
    "Dimension reference",
  ]) {
    await p.getByRole("button", { name: /^Annotate/ }).click();
    await click(type);
    const c = await p.locator(".paperFrame canvas").boundingBox();
    await p.mouse.move(c.x + c.width * 0.24, c.y + c.height * 0.3);
    await p.mouse.down();
    await p.mouse.move(c.x + c.width * 0.52, c.y + c.height * 0.5);
    await p.mouse.up();
    await p.getByLabel("Note", { exact: true }).fill(type + " test");
    await click("Save annotation");
    await p.getByRole("button", { name: /^Annotate/ }).click();
  }
  assert.match(await report("image"), /User annotation U5/);
  await open("supply.pdf");
  await p.locator(".native").waitFor();
  await add(
    ...(await Promise.all(
      ["remote.glb", "bad.stl", "board.stl"].map(async (name) => ({
        name,
        mimeType: "application/octet-stream",
        buffer:
          name === "bad.stl"
            ? Buffer.from("invalid")
            : await readFile(root + "/" + name),
      })),
    )),
  );
  await p.getByText("Product evidence", { exact: true }).waitFor();
  assert.equal(await p.getByLabel("Group board.stl").inputValue(), "");
  assert.match(await p.locator("dialog").innerText(), /self-contained/);
  await shot("blocked");
  await group(["remote.glb", "bad.stl", "board.stl"], "remove");
  await click("Confirm grouping");
  await p.locator(".inspector .spec").first().waitFor();
  assert.equal(await p.locator(".meshHost").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Passed", engine, b.version());
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(0, 1000));
  await shot("error");
  throw e;
} finally {
  await b.close();
}
