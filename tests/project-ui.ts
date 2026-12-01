import type { Page } from "@playwright/test";
import { projectFixture, projectRows, projectRisks } from "./project-fixture";
export const projectKey = "burhan:assessment:project-event-platform:v1",
  projectRoute = "/tracks/projects/tasks/event-platform";
export async function beginProject(page: Page, baseUrl?: string) {
  await page.goto(baseUrl ? new URL(projectRoute, baseUrl).href : projectRoute);
  await page
    .getByRole("button", { name: "ابدأ تخطيط المشروع", exact: true })
    .click();
}
export async function fillProject(page: Page) {
  for (const t of projectRows) {
    await page.getByRole("button", { name: "أضف مهمة", exact: true }).click();
    await page.getByLabel("اسم المهمة", { exact: true }).fill(t.title);
    await page
      .getByLabel("المخرج المطلوب", { exact: true })
      .fill(t.deliverable);
    await page
      .getByLabel("مرحلة المهمة", { exact: true })
      .selectOption(t.phase);
    await page
      .getByLabel("مسؤول المهمة", { exact: true })
      .selectOption(t.owner);
    if (t.milestone)
      await page
        .getByLabel("معلم رئيسي (صفر مدة وتكلفة)", { exact: true })
        .check();
    for (const [label, n] of [
      ["بداية المهمة", t.start],
      ["مدة المهمة بالأيام", t.days],
      ["ساعات المهمة يوميًا", t.hours],
      ["مصروف المهمة الثابت USD", t.fixedCost],
    ] as const)
      await page.getByLabel(label, { exact: true }).fill(String(n));
    await page.getByLabel("نطاق المهمة", { exact: true }).selectOption(t.scope);
    if (t.supplier)
      await page
        .getByLabel("تعتمد على توفر المورد التقني", { exact: true })
        .check();
    for (const id of t.dependencies)
      await page
        .getByLabel(
          "تعتمد على " + projectRows.find((r) => r.id === id)!.title,
          { exact: true },
        )
        .check();
  }
  await page.getByRole("button", { name: "أضف خطرًا", exact: true }).click();
  const r = projectRisks[0];
  await page.getByLabel("وصف الخطر 1", { exact: true }).fill(r.title);
  await page
    .getByLabel("احتمالية الخطر 1", { exact: true })
    .fill(String(r.probability));
  await page
    .getByLabel("تأثير الخطر 1", { exact: true })
    .fill(String(r.impact));
  await page.getByLabel("استجابة الخطر 1", { exact: true }).fill(r.response);
  await page.getByLabel("تبرير الخطر 1", { exact: true }).fill(r.rationale);
  await page
    .getByLabel("الخطر 1 مرتبط بـ تطوير المنصة", { exact: true })
    .check();
  const f = projectFixture().files;
  for (const [label, key] of [
    ["افتراضات الخطة", "assumptions"],
    ["قرارات النطاق", "scopeChanges"],
    ["تبرير الخطة والمفاضلات", "explanation"],
  ])
    await page.getByLabel(label, { exact: true }).fill(f[key]);
}
export async function firstProject(page: Page) {
  await page
    .getByRole("button", { name: "افحص خطة المشروع", exact: true })
    .click();
  await page
    .getByRole("button", { name: "ثبّت الخطة الأولى واكشف الأزمة", exact: true })
    .click();
  await page
    .getByRole("complementary", { name: "أزمة المشروع", exact: true })
    .waitFor();
}
export async function reviseProject(page: Page) {
  await page.getByLabel("قدرة developer اليومية", { exact: true }).fill("3");
  for (const [index, start] of [
    [3, 8],
    [4, 20],
    [5, 23],
    [6, 25],
  ]) {
    await page
      .getByRole("button", { name: `تحرير مهمة ${index}`, exact: true })
      .click();
    await page.getByLabel("بداية المهمة", { exact: true }).fill(String(start));
    if (index === 3) {
      await page.getByLabel("مدة المهمة بالأيام", { exact: true }).fill("12");
      await page.getByLabel("ساعات المهمة يوميًا", { exact: true }).fill("3");
    }
  }
  await page.getByRole("button", { name: "تحرير مهمة 7", exact: true }).click();
  await page
    .getByRole("button", { name: "احذف المهمة المحددة", exact: true })
    .click();
  await page.getByLabel("احتمالية الخطر 1", { exact: true }).fill("4");
  await page.getByLabel("تأثير الخطر 1", { exact: true }).fill("5");
  const f = projectFixture(true).files;
  await page
    .getByLabel("استجابة الخطر 1", { exact: true })
    .fill(JSON.parse(f.risks)[0].response);
  await page.getByLabel("قرارات النطاق", { exact: true }).fill(f.scopeChanges);
  await page
    .getByLabel("تبرير الخطة والمفاضلات", { exact: true })
    .fill(f.explanation);
}
export async function finishProject(page: Page) {
  await beginProject(page);
  await fillProject(page);
  await firstProject(page);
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
  await page
    .getByRole("region", { name: "تقرير أدلة إدارة المشاريع", exact: true })
    .waitFor();
}
