import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";
import os from "node:os";

const initialReason =
  "اخترت البحث لاستهداف نية شراء واضحة، وأبقيت البريد لأنه أقل تكلفة شراء تاريخية مع تنويع القنوات.";
const revisedReason =
  "التزمت بسقف البريد الجديد وقللت إنفاق التواصل، مع الحفاظ على البحث وسأتابع تكلفة الشراء قبل التوسع.";
const answer =
  "سأقارن تكلفة الشراء وحجم المشتريات خلال فترة محددة، مع الانتباه لاختلاف الجمهور وحجم العينة قبل نسبة النتائج لتغيير الإنفاق وحده.";

async function start(page: Page) {
  await page.goto("/");
  await expect(page).toHaveTitle(/بُرهان/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("link", { name: "ابدأ محاكاة الوظيفة" }).click();
  await expect(
    page.getByRole("heading", { name: "لديك ميزانية. ولدينا مهمة." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ابدأ اتخاذ القرار" }).click();
}

async function fillBudget(
  page: Page,
  phase: "initial" | "revised",
  values: [number, number, number],
  reason: string,
) {
  for (const [index, id] of ["search", "social", "email"].entries())
    await page.locator(`#${phase}-${id}`).fill(String(values[index]));
  await page.locator(`#${phase}-rationale`).fill(reason);
}

async function complete(
  page: Page,
  first: [number, number, number],
  second: [number, number, number],
) {
  await start(page);
  await fillBudget(page, "initial", first, initialReason);
  await page.getByRole("button", { name: "احفظ القرار وتابع" }).click();
  await expect(page.getByText("رسالة من المدير الافتراضي")).toBeVisible();
  await fillBudget(page, "revised", second, revisedReason);
  await page.getByRole("button", { name: "احفظ التعديل وتابع" }).click();
  await expect(page.locator(".source-label")).toBeVisible({ timeout: 17_000 });
  await page.getByLabel("إجابتك على سؤال المتابعة").fill(answer);
  await page.getByRole("button", { name: "اعرض تقرير الأدلة" }).click();
  await expect(
    page.getByRole("heading", { name: "هذه قراراتك، وهذه أدلتها." }),
  ).toBeVisible();
}

test("الحالة العادية: رحلة كاملة، حفظ محلي، ومعاينة مسؤول التوظيف", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  let requests = 0;
  page.on("request", (request) => {
    if (
      request.url().includes("/api/interview-question") &&
      request.method() === "POST"
    )
      requests++;
  });
  await complete(page, [450, 350, 200], [400, 200, 100]);
  await expect(page.getByTestId("report-social")).toContainText("350");
  await expect(page.getByTestId("report-social")).toContainText("200");
  await expect(page.getByTestId("report-social")).toContainText("-150");
  await expect(page.getByTestId("report-rationale-first")).toHaveText(
    initialReason,
  );
  await expect(page.getByTestId("report-rationale-second")).toHaveText(
    revisedReason,
  );
  await expect(page.getByTestId("report-answer")).toHaveText(answer);
  await expect(page.locator(".check-list .passed")).toHaveCount(10);
  expect(requests).toBe(1);
  await page.reload();
  await expect(page.getByTestId("report-answer")).toHaveText(answer);
  await page.getByRole("link", { name: "معاينة مسؤول التوظيف" }).click();
  await expect(
    page.getByRole("heading", { name: "الأدلة أمامك. المراجعة لك." }),
  ).toBeVisible();
  await expect(
    page.getByText(/هوية المرشح ونزاهة أدائه غير متحقق منهما/),
  ).toBeVisible();
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: path.join(
      process.env.SCREENSHOT_DIR ?? os.tmpdir(),
      `burhan-report-${testInfo.project.name}.png`,
    ),
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("الحالة الحدية: قبول الصفر والسقوف الصحيحة", async ({ page }) => {
  await complete(page, [500, 250, 250], [500, 200, 0]);
  await expect(page.getByTestId("report-email")).toContainText("0");
  await expect(page.getByTestId("report-email")).toContainText("-250");
  await expect(page.locator(".check-list .passed")).toHaveCount(10);
});

test("إجمالي 1100 يمنع الانتقال ويحفظ المدخلات بعد إعادة التحميل", async ({
  page,
}) => {
  await start(page);
  await fillBudget(page, "initial", [450, 450, 200], initialReason);
  await page.getByRole("button", { name: "احفظ القرار وتابع" }).click();
  await expect(page.locator(".total-error")).toContainText(
    "الإجمالي الحالي 1100",
  );
  await expect(
    page.getByRole("heading", { name: "كيف ستوزّع الميزانية؟" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("#initial-search")).toHaveValue("450");
  await expect(page.locator("#initial-social")).toHaveValue("450");
  await expect(page.locator("#initial-email")).toHaveValue("200");
  await expect(page.locator("#initial-rationale")).toHaveValue(initialReason);
});

test("تعطل الاتصال بالسؤال يفعّل احتياطيًا صريحًا وتستمر الرحلة", async ({
  page,
}) => {
  await page.route("**/api/interview-question", (route) =>
    route.abort("failed"),
  );
  await complete(page, [450, 350, 200], [400, 200, 100]);
  await expect(
    page.getByText("سؤال احتياطي — خدمة الذكاء الاصطناعي غير متاحة"),
  ).toBeVisible();
  await expect(page.locator(".interview-question")).toContainText(
    "350 إلى 200",
  );
});

test("الصفحة العربية متجاوبة ولا تحتوي أخطاء وصول أساسية", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: path.join(
      process.env.SCREENSHOT_DIR ?? os.tmpdir(),
      `burhan-home-${testInfo.project.name}.png`,
    ),
    fullPage: true,
  });
  await start(page);
  await fillBudget(page, "initial", [450, 350, 200], initialReason);
  await page.screenshot({
    path: path.join(
      process.env.SCREENSHOT_DIR ?? os.tmpdir(),
      `burhan-budget-${testInfo.project.name}.png`,
    ),
    fullPage: true,
  });
});

test("التقرير الثابت موسوم ولا يُقدّم كمرشح حقيقي", async ({ page }) => {
  await page.goto("/review/sample");
  await expect(
    page.getByText("بيانات تجريبية — مثال ثابت للعرض."),
  ).toBeVisible();
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: "لم تكتمل محاكاة في هذا المتصفح بعد." }),
  ).toBeVisible();
});

test("يرفض الخادم ميزانية غير صالحة ومعرفات أدلة يفرضها العميل", async ({
  request,
}) => {
  const first = {
    allocation: { search: 450, social: 450, email: 200 },
    rationale: initialReason,
  };
  const second = {
    allocation: { search: 400, social: 200, email: 100 },
    rationale: revisedReason,
  };
  expect(
    (
      await request.post("/api/interview-question", { data: { first, second } })
    ).status(),
  ).toBe(400);
  first.allocation.social = 350;
  expect(
    (
      await request.post("/api/interview-question", {
        data: { first, second, evidence_ids: ["fake"] },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/interview-question", {
        headers: { origin: "https://untrusted.invalid" },
        data: { first, second },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/interview-question", {
        data: { first, second, padding: "أ".repeat(13_000) },
      })
    ).status(),
  ).toBe(413);
});
