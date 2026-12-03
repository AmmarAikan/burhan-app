import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
const phase = process.argv[2] ?? "before";
const origin = process.env.BASE_URL ?? "http://127.0.0.1:3210";
const out = path.resolve("docs/validation/batch12", phase);
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const routes = [
  "/",
  "/tracks",
  "/dashboard",
  "/simulation",
  "/simulation/classic",
  "/tracks/web-development",
  "/tracks/web-development/tasks/registration",
  "/tracks/english/tasks/customer-email",
  "/tracks/english/tasks/four-skills",
  "/tracks/data/tasks/operations-analysis",
  "/tracks/cyber/tasks/soc-triage",
  "/tracks/design/tasks/event-registration",
  "/tracks/projects/tasks/event-platform",
  "/review/sample",
  ...(phase === "after" ? ["/future"] : []),
];
const metrics = [];
for (const width of [320, 390, 768, 1280, 1440]) {
  await page.setViewportSize({ width, height: 1000 });
  for (const route of routes) {
    const response = await page.goto(origin + route);
    await page.evaluate(() => document.fonts.ready);
    await page.getByText('جارٍ قراءة تقدم الجهاز…',{exact:true}).first().waitFor({state:'hidden'});
    await page.getByText('جارٍ تحميل بيانات الرحلة…',{exact:true}).first().waitFor({state:'hidden'});
    await page.getByRole("main").waitFor();
    const measure = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth > innerWidth,
      title: document.title,
      meaningful: document.querySelector("main")?.textContent.length > 40,
      overlay: !!document.querySelector("nextjs-error-overlay"),
    }));
    metrics.push({ route, width, status: response.status(), ...measure });
    if ([390, 1440].includes(width))
      await page.screenshot({
        path: path.join(
          out,
          (route === "/" ? "home" : route.slice(1).replaceAll("/", "-")) +
            "-" +
            width +
            ".png",
        ),
        fullPage: true,
      });
  }
}
await fs.writeFile(
  path.join(out, "metrics.json"),
  JSON.stringify({ origin, metrics, errors }, null, 2),
);
console.log(
  JSON.stringify(
    {
      phase,
      pages: metrics.length,
      errors,
      overflow: metrics.filter((m) => m.overflow),
      bad: metrics.filter(
        (m) => m.status !== 200 || !m.meaningful || m.overlay,
      ),
    },
    null,
    2,
  ),
);
await browser.close();
