import { chromium } from "@playwright/test";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome" }),
  page = await browser.newPage();
await page.goto("http://127.0.0.1:43213/");
for (const size of [16, 32, 48, 180, 512]) {
  const b64 = await page.evaluate(async (size) => {
    const im = new Image();
    im.src = "/brand/burhan-symbol.svg";
    await im.decode();
    const c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d").drawImage(im, 0, 0, size, size);
    return c.toDataURL("image/png").split(",")[1];
  }, size);
  fs.writeFileSync(
    "public/brand/burhan-icon-" + size + ".png",
    Buffer.from(b64, "base64"),
  );
}
fs.copyFileSync("public/brand/burhan-icon-180.png", "src/app/apple-icon.png");
// ICO embeds PNG entries as supported by modern native browsers; transparent alpha retained.
const sizes = [16, 32, 48],
  pngs = sizes.map((s) =>
    fs.readFileSync("public/brand/burhan-icon-" + s + ".png"),
  );
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const at = 6 + i * 16;
  head[at] = head[at + 1] = s;
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(pngs[i].length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += pngs[i].length;
});
fs.writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...pngs]));
await browser.close();
console.log("exported transparent PNG16/32/48/180/512 and ICO");
