import { chromium } from "@playwright/test";
import fs from "node:fs";
const b = await chromium.launch({ channel: "chrome" }),
  page = await b.newPage({ viewport: { width: 1440, height: 1000 } });
fs.mkdirSync("docs/validation/batch13/after", { recursive: true });
for (const [name, route] of [
  ["home", "/"],
  ["tracks", "/tracks"],
  ["dashboard", "/dashboard"],
  ["certificate", "/certificates/preview"],
]) {
  await page.goto("http://127.0.0.1:43213" + route);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "docs/validation/batch13/after/" + name + "-1440.png",
    fullPage: true,
  });
}
await page.goto("http://127.0.0.1:43213/tracks/data/tasks/operations-analysis");
await page
  .getByRole("button", { name: "ابدأ مهمة تحليل العمليات", exact: true })
  .click();
await page.screenshot({
  path: "docs/validation/batch13/after/data-active-1440.png",
  fullPage: true,
});
await page.setViewportSize({ width: 320, height: 740 });
await page.screenshot({
  path: "docs/validation/batch13/after/data-active-320.png",
  fullPage: true,
});
const pictures = [16, 32, 48, 180]
  .map(
    (s) =>
      `<div><img src="http://127.0.0.1:43213/brand/burhan-icon-${s}.png" width="${s}" height="${s}"><p>${s} × ${s}</p></div>`,
  )
  .join("");
const html = `<!doctype html><html><head><meta charset="utf-8"><title>BURHAN icon comparison</title></head><body style="font:16px Arial;margin:0"><section style="display:flex;align-items:center;justify-content:space-around;height:320px;background:#fff;color:#062A52">${pictures}</section><section style="display:flex;align-items:center;justify-content:space-around;height:320px;background:#101923;color:white">${pictures}</section></body></html>`;
fs.writeFileSync("docs/validation/batch13/icon-light-dark.html", html);
await page.setViewportSize({ width: 1000, height: 640 });
await page.setContent(html);
await page.locator("img").last().waitFor();
await page.screenshot({ path: "docs/validation/batch13/icon-light-dark.png" });
await b.close();
console.log("after and icon comparison captured");
