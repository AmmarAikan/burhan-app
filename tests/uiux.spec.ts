import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { completedUiux } from "./uiux-fixture";
import {
  beginUiux,
  fillInitialUiux,
  firstUiux,
  reviseUiux,
  uiuxKey,
  uiuxRoute,
} from "./uiux-ui";

test("UI/UX: build and test flow/wireframe, freeze, revise, compare, JSON and reload", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await beginUiux(page);
  await expect(
    page.getByRole("complementary", { name: "مستجد UI/UX", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("figure", { name: "Wireframe الحالي", exact: true }),
  ).toContainText("مساحة فارغة");
  await page.getByRole("button", { name: "افحص التصميم", exact: true }).click();
  await page
    .getByRole("button", {
      name: "اعتمد التصميم الأول واكشف المستجد",
      exact: true,
    })
    .click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "أكمل الفحوص",
  );
  await fillInitialUiux(page);
  // Reordering and deleting edit only the candidate draft, preserving other rows.
  await page.getByRole("button", { name: "أضف مشكلة", exact: true }).click();
  await page
    .getByRole("button", { name: "ارفع المشكلة 2", exact: true })
    .click();
  await expect(page.getByLabel("وصف المشكلة 2", { exact: true })).toHaveValue(
    /الحقول الإضافية/,
  );
  await page
    .getByRole("button", { name: "احذف المشكلة 1", exact: true })
    .click();
  await page.getByRole("button", { name: "أضف Text", exact: true }).click();
  await page
    .getByLabel("تسمية العنصر 9", { exact: true })
    .fill("عنصر اختبار مؤقت");
  await page
    .getByRole("button", { name: "ارفع العنصر 9", exact: true })
    .click();
  await expect(page.getByLabel("تسمية العنصر 8", { exact: true })).toHaveValue(
    "عنصر اختبار مؤقت",
  );
  await page
    .getByRole("button", { name: "احذف العنصر 8", exact: true })
    .click();
  const preview = page.getByRole("region", {
    name: "معاينة التصميم الحالي",
    exact: true,
  });
  const flow = preview.getByRole("region", {
    name: "معاينة User Flow",
    exact: true,
  });
  await flow
    .getByRole("button", { name: "جرّب المسار من البداية", exact: true })
    .click();
  await flow
    .getByRole("button", { name: "انتقل: إدخال بيانات التسجيل", exact: true })
    .click();
  await flow
    .getByRole("button", { name: "انتقل: التحقق من البيانات", exact: true })
    .click();
  await flow
    .getByRole("button", {
      name: "مسار الخطأ: تصحيح الحقل وإعادة المحاولة",
      exact: true,
    })
    .click();
  await flow
    .getByRole("button", { name: "انتقل: إدخال بيانات التسجيل", exact: true })
    .click();
  const frame = page.getByRole("figure", {
    name: "Wireframe الحالي",
    exact: true,
  });
  await frame.getByRole("button", { name: "إرسال", exact: true }).click();
  await expect(frame.getByRole("alert")).toContainText("راجع بيانات البريد");
  await frame.getByRole("textbox", { name: /الاسم/ }).fill("مرشح اصطناعي");
  await frame
    .getByRole("textbox", { name: /البريد/ })
    .fill("candidate@example.test");
  await frame.getByRole("button", { name: "إرسال", exact: true }).click();
  await expect(frame.getByRole("status")).toContainText("تم استلام");
  await page
    .getByLabel("جهاز المعاينة", { exact: true })
    .selectOption("desktop");
  await expect(frame.locator("form")).toHaveAttribute("data-device", "desktop");
  await page
    .getByLabel("جهاز المعاينة", { exact: true })
    .selectOption("mobile");
  await page.getByRole("button", { name: "افحص التصميم", exact: true }).click();
  await page
    .getByLabel("تبرير التصميم", { exact: true })
    .fill(
      "تبرير بديل طويل مع مراجعة أدلة الاستخدام والافتراضات قبل اعتماد التصميم.",
    );
  await expect(
    page.getByRole("button", {
      name: "اعتمد التصميم الأول واكشف المستجد",
      exact: true,
    }),
  ).toBeDisabled();
  await firstUiux(page);
  const first = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)!).artifacts[0],
    uiuxKey,
  );
  await expect(
    page.getByRole("complementary", { name: "مستجد UI/UX", exact: true }),
  ).toContainText("72");
  await reviseUiux(page);
  await page.getByRole("button", { name: "افحص التصميم", exact: true }).click();
  await page
    .getByRole("button", {
      name: "اعتمد التصميم المعدل واعرض التقرير",
      exact: true,
    })
    .click();
  const report = page.getByRole("region", {
    name: "تقرير أدلة UI/UX",
    exact: true,
  });
  await expect(report).toBeVisible();
  const downloading = page.waitForEvent("download");
  await report
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .click();
  const json = JSON.parse(
    await readFile((await (await downloading).path())!, "utf8"),
  );
  expect(json.complete).toBe(true);
  expect(json.designs).toHaveLength(2);
  expect(json.artifacts[0]).toEqual(first);
  expect(json.designChanges.flow.added).toHaveLength(1);
  expect(json.designs[1].mobileColumns).toBe(1);
  await page.reload();
  await expect(report).toBeVisible();
  await page
    .getByLabel("جهاز معاينة التقرير", { exact: true })
    .selectOption("desktop");
  await page
    .getByLabel("جهاز معاينة التقرير", { exact: true })
    .selectOption("mobile");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  expect(errors).toEqual([]);
});

test("UI/UX: invalid storage is preserved and untrusted labels stay inert", async ({
  page,
}) => {
  await page.addInitScript(
    (key) => localStorage.setItem(key, '{"taskVersion":999}'),
    uiuxKey,
  );
  await page.goto(uiuxRoute);
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "غير صالحة",
  );
  expect(await page.evaluate((k) => localStorage.getItem(k), uiuxKey)).toBe(
    '{"taskVersion":999}',
  );
  await page
    .getByRole("button", { name: "ابدأ مهمة UI/UX", exact: true })
    .click();
  await expect(page.locator("main").getByRole("alert").last()).toContainText(
    "وافق",
  );
  await page
    .getByRole("checkbox", {
      name: "أوافق على بدء نسخة جديدة مع حفظ السابقة احتياطيًا",
      exact: true,
    })
    .check();
  await page
    .getByRole("button", { name: "ابدأ مهمة UI/UX", exact: true })
    .click();
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).some(
        (k) =>
          k.startsWith("burhan:restore-backup:uiux:") &&
          localStorage.getItem(k) === '{"taskVersion":999}',
      ),
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "أضف Heading", exact: true }).click();
  const attack =
    '<img src=x onerror="window.uiuxInjected=true"><script>window.uiuxInjected=true</script>';
  await page.getByLabel("تسمية العنصر 1", { exact: true }).fill(attack);
  await expect(
    page.getByRole("figure", { name: "Wireframe الحالي", exact: true }),
  ).toContainText(attack);
  expect(await page.locator('main img[src="x"]').count()).toBe(0);
  expect(
    await page.evaluate(
      () => (window as unknown as { uiuxInjected?: boolean }).uiuxInjected,
    ),
  ).toBeUndefined();
});

test("UI/UX: blocked text storage keeps the working session and warns about reload", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) {
      if (k === key) throw new DOMException("blocked", "SecurityError");
      return read.call(this, k);
    };
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException("quota", "QuotaExceededError");
      return original.call(this, k, v);
    };
  }, uiuxKey);
  await beginUiux(page);
  await page.getByRole("button", { name: "أضف Heading", exact: true }).click();
  await page
    .getByLabel("تسمية العنصر 1", { exact: true })
    .fill("مسودة باقية في الجلسة");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "الذاكرة",
  );
  await expect(
    page.getByRole("figure", { name: "Wireframe الحالي", exact: true }),
  ).toContainText("مسودة باقية");
});

test("UI/UX: untrusted saved design is rendered as inert text in the report", async ({
  page,
}) => {
  const a = completedUiux();
  const attack =
    '<img src=x onerror="window.uiuxInjected=true"><script>window.uiuxInjected=true</script>';
  const widgets = JSON.parse(a.artifacts[0].artifact.files.wireframe);
  widgets[0].label = attack;
  a.artifacts[0].artifact.files.wireframe = JSON.stringify(widgets);
  await page.addInitScript(
    ({ key, a }) => localStorage.setItem(key, JSON.stringify(a)),
    { key: uiuxKey, a },
  );
  await page.goto(uiuxRoute);
  await expect(
    page.getByRole("figure", { name: "Wireframe الأول", exact: true }),
  ).toContainText(attack);
  expect(await page.locator('main img[src="x"]').count()).toBe(0);
  expect(
    await page.evaluate(
      () => (window as unknown as { uiuxInjected?: boolean }).uiuxInjected,
    ),
  ).toBeUndefined();
});
