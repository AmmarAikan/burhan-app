import { expect, type Page } from "@playwright/test";
import { socWork } from "./soc-fixtures";
import { ids } from "../src/lib/soc-task/task";

export const socRoute = "/tracks/cyber/tasks/soc-triage";
export async function fillSoc(page: Page, revised = false) {
  const f = socWork(revised).files;
  for (const id of ids(f.evidence))
    await page
      .getByRole("checkbox", { name: `اختيار ${id}`, exact: true })
      .check();
  await page
    .getByRole("button", {
      name: "أضف الأدلة المختارة للخط الزمني",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "رتّب حسب وقت الحدث", exact: true })
    .click();
  await page.getByLabel("ملاحظات مساحة العمل", { exact: true }).fill(f.notes);
  const claims = JSON.parse(f.claims) as {
    kind: string;
    text: string;
    evidenceIds: string[];
  }[];
  for (const [i, c] of claims.entries()) {
    await page
      .getByLabel(`نوع العبارة ${i + 1}`, { exact: true })
      .selectOption(c.kind);
    await page.getByLabel(`نص العبارة ${i + 1}`, { exact: true }).fill(c.text);
    const group = page.getByRole("group", {
      name: `مراجع العبارة ${i + 1}`,
      exact: true,
    });
    for (const box of await group.getByRole("checkbox").all())
      await box.setChecked(
        c.evidenceIds.includes(
          (await box.getAttribute("aria-label")) ??
            (await box.locator("..").innerText()).trim(),
        ),
      );
  }
  await page.getByLabel("جهاز النطاق 1", { exact: true }).selectOption("WS-27");
  await page
    .getByLabel("حساب النطاق 1", { exact: true })
    .selectOption("lab.noura");
  await page
    .getByRole("group", { name: "مراجع النطاق 1", exact: true })
    .getByRole("checkbox", { name: "EVT-004", exact: true })
    .check();
  for (const [label, value] of [
    ["تصنيف ALERT-101", f.primaryVerdict],
    ["تصنيف ALERT-102", f.backupVerdict],
    ["خطورة الحالة", f.severity],
  ])
    await page.getByLabel(label, { exact: true }).selectOption(value);
  for (const [label, value] of [
    ["أدلة تصنيف ALERT-101", f.primaryEvidence],
    ["أدلة تصنيف ALERT-102", f.backupEvidence],
    ["أدلة خطة الاستجابة", f.responseEvidence],
  ]) {
    const group = page.getByRole("group", { name: label, exact: true });
    for (const box of await group.getByRole("checkbox").all())
      await box.setChecked(
        ids(value).includes((await box.locator("..").innerText()).trim()),
      );
  }
  for (const [label, value] of [
    ["تبرير التصنيف والخطورة", f.reason],
    ["خطة الاحتواء أو التصعيد", f.response],
    ["المعلومات الناقصة قبل الجزم", f.missing],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  if (revised)
    await page
      .getByLabel("ما الذي تغيّر ولماذا راجعت القرار؟", { exact: true })
      .fill(f.change);
}
export async function completeSoc(page: Page) {
  await page.goto(socRoute);
  await page
    .getByRole("button", { name: "ابدأ تحقيق SOC", exact: true })
    .click();
  await fillSoc(page);
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await expect(page.getByTestId("soc-check-evidence")).toContainText("اجتاز");
  await page
    .getByRole("button", {
      name: "اعتمد التحقيق الأول وأظهر المستجد",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("region", { name: "مستجد تحقيق SOC", exact: true }),
  ).toBeVisible();
  await fillSoc(page, true);
  await page
    .getByRole("button", { name: "افحص متطلبات التحقيق", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "اعتمد التحقيق المعدل واعرض التقرير",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "تقرير أدلة تحقيق SOC", exact: true }),
  ).toBeVisible();
}
