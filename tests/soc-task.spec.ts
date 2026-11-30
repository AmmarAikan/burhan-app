import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { socRoute, fillSoc } from "./soc-ui";
import { socStorageKey } from "../src/lib/soc-task/task";

test("SOC: investigate, filter, revise, export and restore locally with no executable input", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/tracks/cyber");
  await page.getByRole("link", { name: "ابدأ تحقيق SOC", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(socRoute + "$"));
  await page
    .getByRole("button", { name: "ابدأ تحقيق SOC", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "اختيار NEW-003", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await expect(page.getByTestId("soc-check-evidence")).toContainText("لم يجتز");
  await page
    .getByRole("button", {
      name: "اعتمد التحقيق الأول وأظهر المستجد",
      exact: true,
    })
    .click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "20 حرفًا",
  );
  await page
    .getByLabel("بحث في السجلات", { exact: true })
    .fill("<script>alert(1)</script>");
  await expect(
    page.getByText("لا سجلات مطابقة.", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "إلغاء تصفية السجلات", exact: true })
    .click();
  await page
    .getByLabel("مصدر السجل", { exact: true })
    .selectOption("Windows Security");
  await page.getByLabel("اسم الجهاز", { exact: true }).selectOption("WS-27");
  await page.getByLabel("نوع الحدث", { exact: true }).selectOption("4624");
  await page.getByLabel("من الوقت (UTC)", { exact: true }).fill("09:01:00");
  await page.getByLabel("إلى الوقت (UTC)", { exact: true }).fill("09:02:00");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page
    .getByRole("button", { name: "تفاصيل EVT-004", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "تفاصيل السجل EVT-004", exact: true }),
  ).toContainText("0x7A31");
  await page
    .getByRole("button", { name: "إلغاء تصفية السجلات", exact: true })
    .click();
  await page
    .getByRole("button", { name: "إغلاق التفاصيل", exact: true })
    .click();
  await fillSoc(page);
  await page
    .getByRole("button", { name: "تأخير EVT-001", exact: true })
    .click();
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await expect(page.getByTestId("soc-check-timeline-order")).toContainText(
    "لم يجتز",
  );
  await page
    .getByRole("button", { name: "رتّب حسب وقت الحدث", exact: true })
    .click();
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await expect(page.locator('[data-testid^="soc-check-"]')).toHaveCount(11);
  await expect(
    page.locator('[data-testid^="soc-check-"]').filter({ hasText: "لم يجتز" }),
  ).toHaveCount(0);
  await page
    .getByLabel("المعلومات الناقصة قبل الجزم", { exact: true })
    .fill(
      "أحتاج التحقق من محتوى الملف واعتماد التغيير وهوية الجلسة قبل الجزم بالحكم.",
    );
  await expect(
    page.getByRole("button", {
      name: "اعتمد التحقيق الأول وأظهر المستجد",
      exact: true,
    }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "اعتمد التحقيق الأول وأظهر المستجد",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("region", { name: "مستجد تحقيق SOC", exact: true }),
  ).toBeVisible();
  const initial = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).artifacts[0],
    socStorageKey,
  );
  await fillSoc(page, true);
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await expect(
    page.locator('[data-testid^="soc-check-"]').filter({ hasText: "لم يجتز" }),
  ).toHaveCount(0);
  await expect(page.locator('[data-testid^="soc-check-"]')).toHaveCount(12);
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", {
      name: "اعتمد التحقيق المعدل واعرض التقرير",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("soc-report-versions")).toContainText("اجتاز");
  await expect(
    page.getByRole("region", { name: "مراجعة القرار", exact: true }),
  ).toContainText("مرتفعة");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .click();
  const json = JSON.parse(
    await readFile((await (await download).path())!, "utf8"),
  );
  expect(json.investigations).toHaveLength(2);
  expect(json.artifacts[0]).toEqual(initial);
  expect(json.decisionChange.backup).toEqual({
    before: "inconclusive",
    after: "benign",
  });
  expect(json.investigations[1].files.notes).toContain("<img");
  expect(
    await page.evaluate(() =>
      Boolean((window as unknown as { socInjected?: boolean }).socInjected),
    ),
  ).toBe(false);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "تقرير أدلة تحقيق SOC", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "افحص متطلبات التحقيق", exact: true }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("SOC invalid local data requires consent and preserves other tracks", async ({
  page,
}) => {
  await page.goto(socRoute);
  await page.evaluate((key) => {
    localStorage.setItem(key, '{"bad":"<svg onload=alert(1)>"}');
    localStorage.setItem("burhan:test-preserved", "other-track");
  }, socStorageKey);
  await page.reload();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "لم تُستبدل تلقائيًا",
  );
  await page
    .getByRole("button", { name: "ابدأ تحقيق SOC", exact: true })
    .click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), socStorageKey),
  ).toContain('"bad"');
  await page
    .getByRole("button", { name: "إلغاء البدء الجديد", exact: true })
    .click();
  await page
    .getByRole("button", { name: "ابدأ تحقيق SOC", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "أوافق على بدء محاولة SOC جديدة",
      exact: true,
    })
    .click();
  expect(
    await page.evaluate(() => localStorage.getItem("burhan:test-preserved")),
  ).toBe("other-track");
  await expect(
    page.getByRole("heading", { name: "مستكشف السجلات", exact: true }),
  ).toBeVisible();
});
