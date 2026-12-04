import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
import path from "node:path";
const evidence = path.resolve("docs/validation/batch13");
const routes = [
  "/",
  "/tracks",
  "/tracks/web-development/tasks/registration",
  "/tracks/data/tasks/operations-analysis",
  "/tracks/english/tasks/four-skills",
  "/tracks/english/tasks/customer-email",
  "/tracks/cyber/tasks/soc-triage",
  "/tracks/design/tasks/event-registration",
  "/tracks/projects/tasks/event-platform",
  "/simulation",
  "/simulation/classic",
  "/review/sample",
  "/dashboard",
  "/future",
  "/demo",
  "/about",
  "/help",
  "/faq",
  "/certificates/preview",
];
test("Batch13 active data workspace: reference rail, inline errors and stale-check reset", async ({
  page,
}, info) => {
  await page.goto("/tracks/data/tasks/operations-analysis");
  await page
    .getByRole("button", { name: "ابدأ مهمة تحليل العمليات", exact: true })
    .click();
  if (info.project.name === "desktop") {
    const source = await page.locator("[data-reference]").boundingBox();
    const box = await page
      .locator("section")
      .filter({ has: page.locator("#data-analysis-title") })
      .boundingBox();
    expect(source).toBeTruthy();
    expect(box).toBeTruthy();
    expect(source!.x + source!.width).toBeLessThanOrEqual(box!.x + 1);
    expect(Math.abs(box!.y - source!.y)).toBeLessThan(200);
  }
  await page.screenshot({
    path: path.join(evidence, "after", `data-active-${info.project.name}.png`),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "افحص متطلبات التحليل", exact: true })
    .click();
  await expect(page.locator("#northNet")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.locator("#northNet-check-error")).toContainText(
    "راجع بيانات المرحلة",
  );
  await page.locator("#northNet").fill("114");
  await expect(page.locator("#northNet")).toHaveAttribute(
    "aria-invalid",
    "false",
  );
  await expect(page.locator("#northNet-check-error")).toHaveCount(0);
});
for (const width of [320, 360, 390, 768, 1280, 1440])
  test(`Batch13 responsive ${width}: every current entry and supporting page`, async ({
    page,
  }, info) => {
    test.skip(
      info.project.name !== "desktop",
      "Explicit widths checked once with Chromium",
    );
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 1000 });
    const metrics = [];
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const data = await page.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        title: document.title,
        font: getComputedStyle(document.body).fontFamily,
        nav: performance.getEntriesByType("navigation").map((n) => ({
          duration: n.duration,
          dom: (n as PerformanceNavigationTiming).domContentLoadedEventEnd,
        })),
      }));
      expect(data.scroll, route).toBeLessThanOrEqual(width + 1);
      metrics.push({ route, ...data });
      if (
        (width === 1440 || width === 390) &&
        [
          "/",
          "/tracks",
          "/review/sample",
          "/dashboard",
          "/future",
          "/demo",
          "/certificates/preview",
          "/tracks/data/tasks/operations-analysis",
        ].includes(route)
      ) {
        await fs.mkdir(path.join(evidence, "after"), { recursive: true });
        await page.screenshot({
          path: path.join(
            evidence,
            "after",
            (route === "/" ? "home" : route.slice(1).replaceAll("/", "-")) +
              `-${width}.png`,
          ),
          fullPage: true,
        });
      }
    }
    expect(errors).toEqual([]);
    await fs.writeFile(
      path.join(evidence, `responsive-${width}.json`),
      JSON.stringify(metrics, null, 2),
    );
  });
test("Batch13 navigation, keyboard and accessible new surfaces", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "أثبت مهارتك بعملك",
  );
  if (info.project.name === "mobile") {
    const menu = page.locator("#menu-toggle");
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
    await menu.click();
  }
  await page
    .getByRole("navigation", { name: "التنقل الرئيسي" })
    .getByRole("link", { name: "المسارات", exact: true })
    .click();
  await expect(page.locator('nav a[aria-current="page"]')).toHaveText(
    "المسارات",
  );
  const results = [];
  for (const route of [
    "/",
    "/tracks",
    "/about",
    "/help",
    "/faq",
    "/certificates/preview",
    "/dashboard",
  ]) {
    await page.goto(route);
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    results.push({ route, violations: scan.violations });
    expect(scan.violations, route).toEqual([]);
  }
  await fs.writeFile(
    path.join(evidence, `axe-${info.project.name}.json`),
    JSON.stringify(results, null, 2),
  );
  await page.goto("/dashboard");
  const tab = page.getByRole("tab", { name: "شهاداتي", exact: true });
  await tab.click();
  await expect(
    page.getByRole("button", { name: "تنزيل شهادة الإتمام", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("tabpanel", { name: "شهاداتي" })).toContainText(
    "سجّل الدخول واحفظ المحاولة",
  );
});
test("Batch13 demo PDFs: stable reference, long/mixed names, recoverable error, no private writes", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/account/") && r.method() !== "GET")
      writes.push(r.url());
  });
  await page.goto("/certificates/preview");
  await fs.mkdir(path.join(evidence, "pdf"), { recursive: true });
  for (const [i, name] of [
    "عبدالله محمد عبدالرحمن أحمد سالم علي ".repeat(4),
    "Alexandra Elizabeth Morgan Smith",
    "عمار Ammar Aikan",
  ].entries()) {
    await page.getByLabel("اسم توضيحي في هذا الملف فقط").fill(name);
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "تنزيل نموذج PDF التوضيحي", exact: true })
      .click();
    const item = await download;
    expect(item.suggestedFilename()).toBe(
      "BURHAN-DEMO-completion-2026-12-04.pdf",
    );
    await item.saveAs(
      path.join(evidence, "pdf", `certificate-${info.project.name}-${i}.pdf`),
    );
    await expect(page.getByRole("status")).toContainText("لا توجد شهادة صادرة");
  }
  const repeat = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل نموذج PDF التوضيحي", exact: true })
    .click();
  await (
    await repeat
  ).saveAs(
    path.join(evidence, "pdf", `certificate-${info.project.name}-repeat.pdf`),
  );
  await page.route("**/brand/burhan-icon-512.png", (r) => r.abort());
  await page
    .getByRole("button", { name: "تنزيل نموذج PDF التوضيحي", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "تعذر تجهيز النموذج" }),
  ).toBeVisible();
  await page.unroute("**/brand/burhan-icon-512.png");
  const retry = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "إعادة محاولة تنزيل النموذج", exact: true })
    .click();
  await (
    await retry
  ).saveAs(
    path.join(evidence, "pdf", `certificate-${info.project.name}-retry.pdf`),
  );
  expect(writes).toEqual([]);
  expect(
    (
      await page.request.post("/api/account/certificates", {
        data: { progress: 100, eligible: true },
      })
    ).status(),
  ).toBe(401);
});
test("Batch13 favicon metadata and true alpha at all requested sizes", async ({
  page,
}, info) => {
  await page.goto("/");
  const hrefs = await page
    .locator('link[rel="icon"]')
    .evaluateAll((ns) => ns.map((n) => n.getAttribute("href")));
  expect(hrefs.some((h) => h?.includes("burhan-icon-32.png"))).toBe(true);
  await expect(
    page.locator('link[rel="apple-touch-icon"]').first(),
  ).toHaveAttribute("href", /apple-icon|burhan-icon-180/);
  const rows = [];
  for (const size of [16, 32, 48, 180]) {
    const row = await page.evaluate(async (size) => {
      const im = new Image();
      im.src = `/brand/burhan-icon-${size}.png`;
      await im.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(im, 0, 0);
      const pixels = ctx.getImageData(0, 0, size, size).data;
      return {
        size,
        width: im.naturalWidth,
        height: im.naturalHeight,
        corner: pixels[3],
        center:
          pixels[(Math.floor(size / 2) * size + Math.floor(size / 2)) * 4 + 3],
        opaque: Array.from(pixels)
          .filter((_, i) => i % 4 === 3)
          .some((a) => a === 255),
      };
    }, size);
    expect(row.width).toBe(size);
    expect(row.height).toBe(size);
    expect(row.corner).toBe(0);
    expect(row.opaque).toBe(true);
    rows.push(row);
  }
  await fs.writeFile(
    path.join(evidence, `favicon-${info.project.name}.json`),
    JSON.stringify({ hrefs, rows }, null, 2),
  );
});
