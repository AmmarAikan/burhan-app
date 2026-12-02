import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import {
  beginProject,
  fillProject,
  firstProject,
  reviseProject,
  projectKey,
  projectRoute,
} from "./project-ui";
import { completedProject, projectFixture } from "./project-fixture";
import { createAssessment } from "../src/lib/assessment/attempt";
import { emptyProject, projectTask } from "../src/lib/project-task/task";
test("Project: editable planner, errors, fixed baseline, crisis, revised schedule and report JSON", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await beginProject(page);
  await expect(
    page.getByRole("complementary", { name: "أزمة المشروع", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "افحص خطة المشروع", exact: true })
    .click();
  await page
    .getByRole("button", { name: "ثبّت الخطة الأولى واكشف الأزمة", exact: true })
    .click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "صحح الفحوص",
  );
  await fillProject(page);
  await page.getByRole("button", { name: "تحرير مهمة 1", exact: true }).click();
  await page.getByLabel("تعتمد على إطلاق الفعالية", { exact: true }).check();
  await expect(page.getByLabel("تشخيص قيود المشروع")).toContainText(
    "اعتماديات دائرية",
  );
  await page
    .getByRole("button", { name: "جدولة حسب الاعتماديات", exact: true })
    .click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "الدورات",
  );
  await page.getByLabel("تعتمد على إطلاق الفعالية", { exact: true }).uncheck();
  await page.getByRole("button", { name: "تحرير مهمة 6", exact: true }).click();
  await page.getByLabel("تعتمد على تدريب العمليات", { exact: true }).uncheck();
  await page.getByLabel("تعتمد على تحليل المتطلبات", { exact: true }).check();
  await expect(page.getByLabel("تشخيص قيود المشروع")).toContainText(
    "اربط جميع المخرجات الأساسية",
  );
  await page.getByLabel("تعتمد على تحليل المتطلبات", { exact: true }).uncheck();
  await page.getByLabel("تعتمد على تدريب العمليات", { exact: true }).check();
  await page.getByRole("button", { name: "تحرير مهمة 7", exact: true }).click();
  await page.getByLabel("بداية المهمة", { exact: true }).fill("2");
  await expect(page.getByLabel("تشخيص قيود المشروع")).toContainText(
    "تعارض موارد",
  );
  await page.getByLabel("بداية المهمة", { exact: true }).fill("5");
  await page
    .getByRole("button", { name: "ارفع المهمة 7", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "تحرير مهمة 6", exact: true }),
  ).toContainText("التحليلات");
  await page
    .getByRole("button", { name: "اخفض المهمة 6", exact: true })
    .click();
  await page.getByRole("button", { name: "أضف مهمة", exact: true }).click();
  await page.getByLabel("اسم المهمة", { exact: true }).fill("مهمة مؤقتة");
  await page
    .getByRole("button", { name: "احذف المهمة المحددة", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "تحرير مهمة 8", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "افحص خطة المشروع", exact: true })
    .click();
  await page.getByRole("button", { name: "تحرير مهمة 1", exact: true }).click();
  await page
    .getByLabel("المخرج المطلوب", { exact: true })
    .fill("وثيقة متطلبات التسجيل مع معايير قبول محدثة");
  await expect(
    page.getByRole("button", {
      name: "ثبّت الخطة الأولى واكشف الأزمة",
      exact: true,
    }),
  ).toBeDisabled();
  await firstProject(page);
  const original = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)!).artifacts[0],
    projectKey,
  );
  await expect(
    page.getByRole("complementary", { name: "أزمة المشروع", exact: true }),
  ).toContainText("3 ساعات");
  await reviseProject(page);
  await page
    .getByRole("button", { name: "افحص خطة المشروع", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "اعتمد الخطة المعدلة واعرض التقرير",
      exact: true,
    })
    .click();
  const report = page.getByRole("region", {
    name: "تقرير أدلة إدارة المشاريع",
    exact: true,
  });
  await expect(report).toBeVisible();
  await expect(report.getByLabel("مقارنة خطتي المشروع")).toContainText("5140");
  await expect(report.getByLabel("مقارنة خطتي المشروع")).toContainText("4740");
  const down = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .click();
  const json = JSON.parse(await readFile((await (await down).path())!, "utf8"));
  expect(json.plans[0].calculation.finish).toBe(16);
  expect(json.plans[1].calculation.finish).toBe(25);
  expect(json.reportChecks.reconstructable).toBe(true);
  expect(json.artifacts[0]).toEqual(original);
  expect(json.comparison.tasks.removed).toHaveLength(1);
  await page.reload();
  await expect(report).toBeVisible();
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
test("Project: negotiated deadline is a visible unapproved proposal", async ({
  page,
}) => {
  const draft = projectFixture(),
    rows = JSON.parse(draft.files.tasks);
  rows[5].start = 35;
  draft.files.tasks = JSON.stringify(rows);
  const a = {
    ...createAssessment(
      projectTask,
      emptyProject,
      crypto.randomUUID(),
      new Date().toISOString(),
    ),
    draft,
    rationale: draft.files.explanation,
  };
  await page.goto(projectRoute);
  await page.evaluate(
    ({ k, a }) => localStorage.setItem(k, JSON.stringify(a)),
    { k: projectKey, a },
  );
  await page.reload();
  await expect(page.getByLabel("تشخيص قيود المشروع")).toContainText(
    "موعد الراعي الأصلي غير محقق",
  );
  await page
    .getByLabel("حالة حدود الخطة", { exact: true })
    .selectOption("proposal");
  await page.getByLabel("الموعد المقترح", { exact: true }).fill("35");
  await page
    .getByLabel("طلب الموافقة والمبرر", { exact: true })
    .fill(
      "أطلب موافقة الراعي على تمديد معلن، وأوضح أثره ولا أعتبر الطلب موافقة فعلية.",
    );
  await page
    .getByRole("button", { name: "افحص خطة المشروع", exact: true })
    .click();
  await page
    .getByRole("button", { name: "ثبّت الخطة الأولى واكشف الأزمة", exact: true })
    .click();
  await expect(
    page.getByRole("complementary", { name: "أزمة المشروع", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("خطة مشروطة بطلب تغيير غير معتمد.", { exact: true }).last(),
  ).toBeVisible();
});
test("Project: corrupt local data preserved until explicit backed-up restart", async ({
  page,
}) => {
  await page.goto(projectRoute);
  await page.evaluate(
    (k) => localStorage.setItem(k, '{"schemaVersion":99}'),
    projectKey,
  );
  await page.reload();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "غير صالحة",
  );
  await page
    .getByRole("button", { name: "ابدأ تخطيط المشروع", exact: true })
    .click();
  expect(await page.evaluate((k) => localStorage.getItem(k), projectKey)).toBe(
    '{"schemaVersion":99}',
  );
  await page
    .getByLabel("أوافق على حفظ السابقة احتياطيًا وبدء خطة جديدة", {
      exact: true,
    })
    .check();
  await page
    .getByRole("button", { name: "ابدأ تخطيط المشروع", exact: true })
    .click();
  expect(
    await page.evaluate(
      () =>
        Object.keys(localStorage).filter((k) =>
          k.startsWith("burhan:restore-backup:project:"),
        ).length,
    ),
  ).toBe(1);
  await expect(
    page.getByRole("button", { name: "أضف مهمة", exact: true }),
  ).toBeVisible();
});
test("Project: storage failure retains editable in-memory answers", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw Error("blocked");
    };
    Storage.prototype.setItem = () => {
      throw Error("blocked");
    };
  });
  await beginProject(page);
  await page.getByRole("button", { name: "أضف مهمة", exact: true }).click();
  await page
    .getByLabel("اسم المهمة", { exact: true })
    .fill("تحليل محفوظ في ذاكرة الجلسة");
  await expect(page.getByLabel("اسم المهمة", { exact: true })).toHaveValue(
    "تحليل محفوظ في ذاكرة الجلسة",
  );
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "الذاكرة",
  );
});
test("Project: untrusted task/risk report text is inert", async ({ page }) => {
  await page.goto(projectRoute);
  const a = completedProject();
  for (const s of a.artifacts) {
    const rows = JSON.parse(s.artifact.files.tasks);
    rows[0].title =
      '<img src=x onerror="window.__projectInjected=1"><script>bad()</script>';
    s.artifact.files.tasks = JSON.stringify(rows);
  }
  a.draft = structuredClone(a.artifacts[1].artifact);
  await page.evaluate(
    ({ k, a }) => localStorage.setItem(k, JSON.stringify(a)),
    { k: projectKey, a },
  );
  await page.reload();
  await expect(
    page.getByRole("region", {
      name: "تقرير أدلة إدارة المشاريع",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("main img,main script,main iframe")).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(window, "__projectInjected")),
  ).toBeUndefined();
});
