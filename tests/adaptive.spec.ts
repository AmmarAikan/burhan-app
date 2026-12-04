import { test, expect, type Page } from "@playwright/test";
import { campaignChannels, cases } from "../src/lib/adaptive/cases";

const variants = [
  {
    id: "riwaq",
    first: [450, 350, 200],
    second: [400, 200, 100],
    channel: "email",
    cap: 100,
  },
  {
    id: "madar",
    first: [240, 540, 420],
    second: [120, 400, 320],
    channel: "search",
    cap: 120,
  },
  {
    id: "siraj",
    first: [560, 280, 560],
    second: [420, 140, 420],
    channel: "social",
    cap: 140,
  },
] as const;
const url = "/api/adaptive-simulation";
const reason =
  "اعتمدت بيانات التحويلات السابقة لتوزيع الميزانية وقياس النتيجة بعد إطلاق الحملة.";
const answer =
  "سأراجع مؤشر التحويلات في نافذة قياس ثابتة، ثم أقارن أثر التعديل مع الحفاظ على شروط القياس.";

async function choose(
  page: Page,
  variant: (typeof variants)[number],
  failReveal = false,
) {
  await page.route("**" + url, async (route) => {
    const { action } = route.request().postDataJSON();
    if (action === "start")
      await route.fulfill({ json: { caseId: variant.id, version: 1 } });
    else if (action === "reveal" && failReveal) {
      failReveal = false;
      await route.abort();
    } else if (action === "question" && variant.id === "siraj") {
      await route.abort();
    } else await route.continue();
  });
  await page.goto("/");
  await page
    .getByRole("article", { name: "التسويق الرقمي", exact: true })
    .getByRole("link", { name: /ابدأ المحاكاة/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "محاكاة العمل التكيفية" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ابدأ المحاولة التكيفية" }).click();
  await expect(page.getByText(cases[variant.id].brief)).toBeVisible();
}

async function fill(page: Page, amounts: readonly number[], revised = false) {
  for (const [{ id }, spend] of campaignChannels.map(
    (channel, i) => [channel, amounts[i]] as const,
  )) {
    await page.locator(`#spend-${id}`).fill(String(spend));
    await page
      .locator(`#metric-${id}`)
      .selectOption(revised ? "cpa" : "conversions");
    await page.locator(`#target-${id}`).fill(revised ? "18.5" : "10");
    await page
      .locator(`#reference-${id}`)
      .selectOption(revised ? "cpa" : "conversions");
  }
  await page
    .getByLabel(revised ? "تبرير التعديل" : "تبرير الخطة", { exact: false })
    .fill(reason);
}

for (const variant of variants) {
  test(`تشغيل ${variant.id} من الخطة الأولى إلى التقرير`, async ({ page }) => {
    await choose(page, variant);
    await expect(page.getByLabel("مستجد الحملة")).toHaveCount(0);
    await fill(page, variant.first);
    await page.getByRole("button", { name: "احفظ الخطة الأولى" }).click();
    await expect(page.getByLabel("مستجد الحملة")).toContainText(
      String(variant.cap),
    );
    await page.reload();
    await expect(page.getByText(cases[variant.id].brief)).toBeVisible();
    await expect(page.getByLabel("مستجد الحملة")).toBeVisible();
    await fill(page, variant.second, true);
    await page.getByRole("button", { name: "احفظ الخطة المعدّلة" }).click();
    await page.getByRole("button", { name: "اعرض الأدلة الحالية" }).click();
    await expect(page.getByText(/محاولة غير مكتملة/)).toBeVisible();
    await page.getByRole("button", { name: "اعرض سؤال المتابعة" }).click();
    if (variant.id === "siraj")
      await expect(page.getByText(/سؤال احتياطي ·/)).toBeVisible();
    await page.getByLabel("إجابتك على سؤال المتابعة").fill(answer);
    await page
      .getByRole("button", { name: "أكمل المحاولة واعرض الأدلة" })
      .click();
    await expect(
      page.getByRole("heading", { name: "تقرير الأدلة" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "فحوص القواعد" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "المراجعة المهنية" }),
    ).toBeVisible();
    await expect(
      page.getByTestId(`adaptive-evidence-${variant.channel}`),
    ).toContainText("تكلفة التحويل");
    await expect(
      page.getByTestId(`adaptive-evidence-${variant.channel}`),
    ).toContainText("التحويلات السابقة");
    await page.reload();
    await expect(page.getByText(answer, { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

test("يبقي الإدخال المرفوض ويحفظ القرار المقبول عند انقطاع المستجد", async ({
  page,
}) => {
  await choose(page, variants[0], true);
  await fill(page, [510, 290, 200]);
  await page.getByRole("button", { name: "احفظ الخطة الأولى" }).click();
  await expect(page.getByText("السقف لهذه القناة 500 دولار.")).toBeVisible();
  await expect(page.getByLabel("مستجد الحملة")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#spend-search")).toHaveValue("510");
  await page.locator("#spend-search").fill("450");
  await page.locator("#spend-social").fill("350");
  await page.getByRole("button", { name: "احفظ الخطة الأولى" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "تعذّر تحميل المستجد" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "حُفظت الخطة الأولى" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "اعرض المستجد" }).click();
  await expect(page.getByLabel("مستجد الحملة")).toBeVisible();
  await fill(page, [389, 200, 111], true);
  await page.getByRole("button", { name: "احفظ الخطة المعدّلة" }).click();
  await expect(page.getByText("السقف لهذه القناة 100 دولار.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "سؤال متابعة" })).toHaveCount(
    0,
  );
});

test("تعيين الخادم يخلو من المستجد ويرفض نسخة غير معروفة وخطة متجاوزة", async ({
  request,
}) => {
  const started = await request.post(url, { data: { action: "start" } });
  expect(started.status()).toBe(200);
  const key = await started.json();
  expect(Object.keys(key).sort()).toEqual(["caseId", "version"]);
  expect(variants.map(({ id }) => id)).toContain(key.caseId);
  const invalid = {
    rows: Object.fromEntries(
      campaignChannels.map(({ id }) => [
        id,
        { spend: 999, metric: "conversions", target: 10, reference: "cpa" },
      ]),
    ),
    rationale: reason,
  };
  const stale = await request.post(url, {
    data: { action: "reveal", key: { ...key, version: 99 }, first: invalid },
  });
  expect(stale.status()).toBe(400);
  const refused = await request.post(url, {
    data: { action: "reveal", key, first: invalid },
  });
  expect(refused.status()).toBe(422);
  expect(await refused.json()).not.toHaveProperty("message");
});
