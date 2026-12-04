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
    "أثبت مهارتك بعملك",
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
  await expect(cards.getByText("متاح", { exact: true })).toHaveCount(7);
  await expect(cards.getByText("قيد التطوير", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "مستقبل بُرهان", exact: true }).last(),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "التنقل الرئيسي" });
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "القائمة", exact: true }).click();
  for (const [label, href] of [
    ["المسارات", "/tracks"],
    ["تقرير تجريبي", "/review/sample"],
    ["العرض", "/demo"],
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
    .getByRole("article", { name: "تحليل البيانات", exact: true })
    .getByRole("link", { name: /استعرض المهمة/ })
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
