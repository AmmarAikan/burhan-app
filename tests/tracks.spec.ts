import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("الكتالوج يعرض سبعة مسارات عملية متاحة", async ({ page }) => {
  await page.goto("/tracks");
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(8);
  await expect(
    cards.getByRole("link", { name: "استكشف مستقبل بُرهان" }),
  ).toHaveAttribute("href", "/future");
  await expect(page.getByRole("region", { name: "مسارات بُرهان" })).toHaveCSS(
    "display",
    "grid",
  );
  await expect(cards.first()).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  const marketing = page.getByRole("article", { name: "التسويق الرقمي" });
  const cyber = page.getByRole("article", {
    name: "الأمن السيبراني",
    exact: true,
  });
  await expect(cyber.getByText("متاح", { exact: true })).toBeVisible();
  await expect(cyber.getByRole("link")).toHaveAttribute(
    "href",
    "/tracks/cyber/tasks/soc-triage",
  );
  const web = page.getByRole("article", { name: "تطوير الويب", exact: true });
  const english = page.getByRole("article", {
    name: "اللغة الإنجليزية المهنية",
    exact: true,
  });
  await expect(english.getByText("متاح", { exact: true })).toBeVisible();
  await expect(english.getByRole("link")).toHaveAttribute(
    "href",
    "/tracks/english",
  );
  const data = page.getByRole("article", {
    name: "تحليل البيانات",
    exact: true,
  });
  await expect(data.getByText("متاح", { exact: true })).toBeVisible();
  await expect(data.getByRole("link")).toHaveAttribute(
    "href",
    "/tracks/data/tasks/operations-analysis",
  );
  await expect(web.getByText("متاح", { exact: true })).toBeVisible();
  await expect(web.getByRole("link")).toHaveAttribute(
    "href",
    "/tracks/web-development",
  );
  await expect(marketing.getByText("متاح", { exact: true })).toBeVisible();
  await expect(marketing.getByRole("link")).toHaveAttribute(
    "href",
    "/simulation",
  );
  const design = page.getByRole("article", {
    name: "التصميم وتجربة المستخدم",
    exact: true,
  });
  await expect(design.getByText("متاح", { exact: true })).toBeVisible();
  await expect(design.getByRole("link")).toHaveAttribute(
    "href",
    "/tracks/design/tasks/event-registration",
  );

  const projects = page.getByRole("article", {
    name: "إدارة المشاريع",
    exact: true,
  });
  await expect(projects.getByText("متاح", { exact: true })).toBeVisible();
  await expect(projects.getByRole("link")).toHaveAttribute(
    "href",
    "/tracks/projects/tasks/event-platform",
  );

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await marketing.getByRole("link").click();
  await expect(page).toHaveURL(/\/simulation$/);
  await expect(
    page.getByRole("heading", { name: "محاكاة العمل التكيفية" }),
  ).toBeVisible();
  await page.goto("/tracks/design");
  await expect(page.getByText("متاح", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "ابدأ مهمة UI/UX", exact: true })
    .click();
  await expect(page).toHaveURL(/\/tracks\/design\/tasks\/event-registration$/);
  await expect(
    page.getByRole("button", { name: "ابدأ مهمة UI/UX", exact: true }),
  ).toBeVisible();
});

test("تفاصيل إدارة المشاريع تفتح المخطط العملي", async ({ page }) => {
  await page.goto("/tracks/projects");
  await expect(page.getByText("متاح", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "ابدأ تخطيط المشروع", exact: true })
    .click();
  await expect(page).toHaveURL(/\/tracks\/projects\/tasks\/event-platform$/);
  await expect(
    page.getByRole("button", { name: "ابدأ تخطيط المشروع", exact: true }),
  ).toBeVisible();
});

test("تفاصيل التسويق تفتح المحاكاة الحالية والمسار المجهول يعيد 404", async ({
  page,
}) => {
  await page.goto("/tracks/marketing");
  await expect(
    page.getByRole("heading", { level: 1, name: "التسويق الرقمي" }),
  ).toBeVisible();
  await expect(page.getByText("متاح", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "ابدأ المحاكاة", exact: true }).click();
  await expect(page).toHaveURL(/\/simulation$/);

  const response = await page.goto("/tracks/not-a-track");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("404");
});
