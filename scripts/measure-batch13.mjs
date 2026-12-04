import { chromium } from "@playwright/test";
import fs from "node:fs";
const b = await chromium.launch({ channel: "chrome" }),
  rows = [];
for (const width of [320, 360, 390, 768, 1280, 1440]) {
  const context = await b.newContext({ viewport: { width, height: 1000 } }),
    p = await context.newPage();
  await p.addInitScript(() => {
    window.__perf = { cls: 0, lcp: 0 };
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        if (!e.hadRecentInput) window.__perf.cls += e.value;
      }),
    ).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => {
      window.__perf.lcp = l.getEntries().at(-1).startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await p.goto("http://127.0.0.1:43213/", { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  rows.push(
    await p.evaluate(() => ({
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      heading: getComputedStyle(document.querySelector("h1")).fontSize,
      primaryTop: document
        .querySelector("main a.button.primary")
        .getBoundingClientRect().top,
      primaryBottom: document
        .querySelector("main a.button.primary")
        .getBoundingClientRect().bottom,
      ...window.__perf,
      paint: performance
        .getEntriesByType("paint")
        .map((e) => ({ name: e.name, ms: e.startTime })),
      navigation: performance
        .getEntriesByType("navigation")
        .map((e) => ({
          load: e.loadEventEnd,
          dom: e.domContentLoadedEventEnd,
          transfer: e.transferSize,
        })),
    })),
  );
  await context.close();
}
fs.writeFileSync(
  "docs/validation/batch13/performance.json",
  JSON.stringify(
    {
      method:
        "Local production Chrome, fresh context per width, normal network, networkidle + font readiness; laboratory sample, not field percentiles.",
      rows,
    },
    null,
    2,
  ),
);
await b.close();
console.log(
  rows.map((r) => ({
    width: r.width,
    height: r.height,
    lcp: r.lcp,
    cls: r.cls,
    primaryBottom: r.primaryBottom,
  })),
);
