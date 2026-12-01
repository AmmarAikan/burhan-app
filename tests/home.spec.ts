import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("home: multi-track identity, honest availability, navigation, SEO and responsive layout", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page).toHaveTitle("بُرهان | منصة تقييم المهارات العملية");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "مهاراتك تُثبتها أعمالك",
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /متعددة المسارات/,
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    /Practical Skills Assessment Platform/,
  );
  await expect(
    page.locator('meta[name="twitter:description"]'),
  ).toHaveAttribute("content", /مجالات متعددة/);
  const cards = page
    .getByRole("region", { name: "مسارات بُرهان" })
    .getByRole("article");
  await expect(cards).toHaveCount(7);
  await expect(cards.getByText("متاح", { exact: true })).toHaveCount(6);
  await expect(cards.getByText("قيد التطوير", { exact: true })).toHaveCount(1);
  await expect(
    page.getByText(
      /لوحة الشركات وحسابات المؤسسات والمشاركة المصرح بها غير متاحة حاليًا/,
    ),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "التنقل الرئيسي" });
  for (const [label, href] of [
    ["المسارات", "/tracks"],
    ["المحاكاة", "/simulation"],
    ["تقرير تجريبي", "/review/sample"],
    ["الفيديو", "/demo"],
  ])
    await expect(
      nav.getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("href", href);
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath("home.png"), fullPage: true });
  await page
    .getByRole("link", { name: "ابدأ تجربة عملية", exact: true })
    .click();
  await expect(page).toHaveURL(/\/tracks\/data\/tasks\/operations-analysis$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "تحليل أداء الطلبات والمرتجعات",
  );
  await page.goto("/tracks/data");
  await expect(page.getByText("متاح", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "ابدأ مهمة تحليل العمليات", exact: true })
    .click();
  await expect(page).toHaveURL(/\/tracks\/data\/tasks\/operations-analysis$/);
  if (info.project.name === "mobile") {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});
