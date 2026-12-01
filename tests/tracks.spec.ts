import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const plannedTracks = [{ id: "projects", name: "إدارة المشاريع" }];

test("الكتالوج يعرض سبعة مسارات مع ستة مسارات عملية متاحة", async ({
  page,
}) => {
  await page.goto("/tracks");
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(7);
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

  for (const track of plannedTracks) {
    const card = page.getByRole("article", { name: track.name, exact: true });
    await expect(card.getByText("قيد التطوير", { exact: true })).toBeVisible();
    await expect(card.getByRole("link")).toHaveAttribute(
      "href",
      `/tracks/${track.id}`,
    );
    await expect(card.getByRole("paragraph")).not.toBeEmpty();
  }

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

test("المسار المخطط يعرض المتطلبات دون أدوات لتنفيذ مهمة", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  for (const track of plannedTracks) {
    await page.goto("/tracks");
    await page
      .getByRole("article", { name: track.name, exact: true })
      .getByRole("link")
      .click();
    await expect(page).toHaveURL(new RegExp(`/tracks/${track.id}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: track.name, exact: true }),
    ).toBeVisible();
    await expect(page).toHaveTitle(`${track.name} | بُرهان`);
    await expect(page.getByText("قيد التطوير", { exact: true })).toBeVisible();
    const requirements = page.getByRole("region", {
      name: "متطلبات المهمة المخطط لها",
    });
    await expect(requirements.getByRole("listitem")).toHaveCount(3);
    await expect(
      page.getByText(/المهمة العملية والتقييم غير متاحين حاليًا/),
    ).toBeVisible();
    await expect(
      page.locator("main input, main textarea, main button, main iframe"),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "جرّب محاكاة التسويق الرقمي" }),
    ).toHaveAttribute("href", "/simulation");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }

  expect(pageErrors).toEqual([]);
  await page.goto("/tracks/data");
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.getByRole("link", { name: "جميع المسارات" }).click();
  await expect(page).toHaveURL(/\/tracks$/);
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
