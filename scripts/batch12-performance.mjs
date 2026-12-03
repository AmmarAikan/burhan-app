import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const origin = process.env.BASE_URL ?? "http://127.0.0.1:43211";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [],
  accountRequests = [],
  posts = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (r.url().includes("/api/account/"))
    accountRequests.push(new URL(r.url()).pathname);
  if (r.method() === "POST" && !r.url().includes("/__nextjs"))
    posts.push(new URL(r.url()).pathname);
});
await page.goto(origin);
await page.evaluate(() => document.fonts.ready);
await page.getByText('جارٍ قراءة تقدم الجهاز…',{exact:true}).first().waitFor({state:'hidden'});
const home = await page.evaluate(() => ({
  height: document.documentElement.scrollHeight,
  resources: performance
    .getEntriesByType("resource")
    .filter((r) => r.name.includes("/_next/static/"))
    .map((r) => ({
      path: new URL(r.name).pathname,
      encodedBytes: r.encodedBodySize,
      decodedBytes: r.decodedBodySize,
    })),
}));
await page.goto(origin + "/dashboard");
await page.getByRole("tab", { name: "نظرة عامة", exact: true }).focus();
await page.keyboard.press("ArrowLeft");
const keyboardNext = await page
  .getByRole("tab", { name: "مساراتي", exact: true })
  .getAttribute("aria-selected");
await page.keyboard.press("Home");
const keyboardHome = await page
  .getByRole("tab", { name: "نظرة عامة", exact: true })
  .getAttribute("aria-selected");
await page.emulateMedia({ reducedMotion: "reduce" });
await page.goto(origin + "/review/sample");
const before = new Set(
  await page.evaluate(() =>
    performance.getEntriesByType("resource").map((r) => r.name),
  ),
);
const started = Date.now();
const download = page.waitForEvent("download");
await page.getByRole("button", { name: "تنزيل PDF", exact: true }).click();
const pdf = await download;
const pdfMs = Date.now() - started;
await pdf.saveAs("docs/validation/batch12/pdf/sample-production.pdf");
const exportResources = await page.evaluate(
  (before) =>
    performance
      .getEntriesByType("resource")
      .filter((r) => !before.includes(r.name))
      .map((r) => ({
        path: new URL(r.name).pathname,
        encodedBytes: r.encodedBodySize,
        decodedBytes: r.decodedBodySize,
      })),
  [...before],
);
const result = {
  origin,
  home,
  pdfMs,
  exportResources,
  keyboardNext: keyboardNext === "true",
  keyboardHome: keyboardHome === "true",
  errors,
  accountRequests,
  posts,
};
await fs.writeFile(
  "docs/validation/batch12/performance.json",
  JSON.stringify(result, null, 2),
);
console.log(
  JSON.stringify(
    {
      ...result,
      home: {
        height: home.height,
        resourceCount: home.resources.length,
        encodedBytes: home.resources.reduce((s, r) => s + r.encodedBytes, 0),
      },
    },
    null,
    2,
  ),
);
await browser.close();
if (
  errors.length ||
  posts.length ||
  keyboardNext !== "true" ||
  keyboardHome !== "true"
)
  process.exitCode = 1;
