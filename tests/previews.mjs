import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await b.newPage();
page.on("pageerror", console.log);
await page.goto("http://localhost:5173/specdelta/");
for (const id of ["taycan", "noctua", "longi", "pump"]) {
  const data = await page.evaluate(async (id) => {
    const { create } = await import("/specdelta/src/viewer.ts");
    const host = document.createElement("div");
    host.style = "width:820px;height:420px";
    document.body.append(host);
    const v = await create(host, id, () => {});
    const result = host.querySelector("canvas").toDataURL("image/webp", 0.97);
    v.destroy();
    return result.split(",")[1];
  }, id);
  const fs = await import("node:fs");
  fs.writeFileSync("public/" + id + ".webp", Buffer.from(data, "base64"));
}
await b.close();
