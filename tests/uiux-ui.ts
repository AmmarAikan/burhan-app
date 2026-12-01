import type { Page } from "@playwright/test";
import { uiuxWidgets, uiuxFlow, uiuxReason } from "./uiux-fixture";
export const uiuxRoute = "/tracks/design/tasks/event-registration";
export const uiuxKey = "burhan:assessment:uiux-event-registration:v1";
export async function beginUiux(page: Page, baseUrl?: string) {
  await page.goto(baseUrl ? new URL(uiuxRoute, baseUrl).href : uiuxRoute);
  await page
    .getByRole("button", { name: "ابدأ مهمة UI/UX", exact: true })
    .click();
}
export async function fillInitialUiux(page: Page) {
  await page.getByRole("button", { name: "أضف مشكلة", exact: true }).click();
  for (const [label, value] of [
    ["وصف المشكلة", "الحقول الإضافية ورسالة الخطأ المبهمة تعوق إكمال التسجيل."],
    ["احتياج المستخدم", "تسجيل قصير وفهم واضح لما يحتاج إلى تصحيح."],
    [
      "التحسين المقترح وسببه",
      "أطلب الاسم والبريد فقط وأربط الخطأ بحقل البريد لتقليل الغموض.",
    ],
    [
      "الافتراض المطلوب اختباره",
      "أختبر مع مستخدمين حقيقيين إن كانت البيانات المطلوبة مفهومة وكافية.",
    ],
  ])
    await page.getByLabel(label + " 1", { exact: true }).fill(value);
  for (const id of ["E2", "E4"])
    await page.getByLabel(`دليل ${id} للمشكلة 1`, { exact: true }).check();
  for (let i = 0; i < uiuxFlow.length; i++) {
    await page.getByRole("button", { name: "أضف خطوة", exact: true }).click();
    await page
      .getByLabel(`اسم خطوة ${i + 1}`, { exact: true })
      .fill(uiuxFlow[i].label);
    await page
      .getByLabel(`نوع خطوة ${i + 1}`, { exact: true })
      .selectOption(uiuxFlow[i].kind);
  }
  const ids = await page
    .getByRole("region", { name: "محرر User Flow", exact: true })
    .locator("legend code")
    .allTextContents();
  for (let i = 0; i < uiuxFlow.length; i++) {
    const n = uiuxFlow[i];
    if (n.next)
      await page
        .getByLabel(`التالي لخطوة ${i + 1}`, { exact: true })
        .selectOption(ids[uiuxFlow.findIndex((k) => k.id === n.next)]);
    if (n.alternate)
      await page
        .getByLabel(`البديل لخطوة ${i + 1}`, { exact: true })
        .selectOption(ids[uiuxFlow.findIndex((k) => k.id === n.alternate)]);
  }
  const types = {
    heading: "Heading",
    text: "Text",
    input: "Input",
    checkbox: "Checkbox",
    button: "Button",
    error: "Error Message",
    success: "Success Message",
  };
  for (let i = 0; i < uiuxWidgets.length; i++) {
    const w = uiuxWidgets[i];
    await page
      .getByRole("button", { name: "أضف " + types[w.type], exact: true })
      .click();
    await page
      .getByLabel(`تسمية العنصر ${i + 1}`, { exact: true })
      .fill(w.label);
    if (w.required)
      await page.getByLabel(`العنصر ${i + 1} مطلوب`, { exact: true }).check();
    if (w.type === "input")
      await page
        .getByLabel(`نوع حقل العنصر ${i + 1}`, { exact: true })
        .selectOption(w.inputType);
    await page
      .getByLabel(`عرض العنصر ${i + 1}`, { exact: true })
      .selectOption(w.width);
  }
  const fields = await page
    .getByRole("region", { name: "Wireframe Builder", exact: true })
    .locator("legend code")
    .allTextContents();
  await page
    .getByLabel("ربط خطأ العنصر 7", { exact: true })
    .selectOption(fields[3]);
  await page.getByLabel("تبرير التصميم", { exact: true }).fill(uiuxReason);
}
export async function firstUiux(page: Page) {
  await page.getByRole("button", { name: "افحص التصميم", exact: true }).click();
  await page
    .getByRole("button", {
      name: "اعتمد التصميم الأول واكشف المستجد",
      exact: true,
    })
    .click();
  await page
    .getByRole("complementary", { name: "مستجد UI/UX", exact: true })
    .waitFor();
}
export async function reviseUiux(page: Page) {
  for (const id of ["N1", "N2"])
    await page.getByLabel(`دليل ${id} للمشكلة 1`, { exact: true }).check();
  await page.getByLabel("أعمدة الهاتف", { exact: true }).selectOption("1");
  for (const i of [3, 4, 5, 6])
    await page
      .getByLabel(`ارتفاع العنصر ${i}`, { exact: true })
      .selectOption("comfortable");
  await page
    .getByLabel("تسمية العنصر 6", { exact: true })
    .fill("تأكيد التسجيل في الفعالية");
  await page
    .getByLabel("تسمية العنصر 7", { exact: true })
    .fill("أدخل بريدًا صحيحًا مثل name@example.test ثم أعد المحاولة");
  const before = await page
    .getByRole("region", { name: "محرر User Flow", exact: true })
    .locator("legend code")
    .allTextContents();
  await page.getByRole("button", { name: "أضف خطوة", exact: true }).click();
  await page
    .getByLabel("اسم خطوة 6", { exact: true })
    .fill("مراجعة التفاصيل قبل التأكيد");
  await page
    .getByLabel("التالي لخطوة 6", { exact: true })
    .selectOption(before[4]);
  const nodes = await page
    .getByRole("region", { name: "محرر User Flow", exact: true })
    .locator("legend code")
    .allTextContents();
  await page
    .getByLabel("التالي لخطوة 3", { exact: true })
    .selectOption(nodes[5]);
  await page
    .getByRole("button", { name: "ارفع الخطوة 6", exact: true })
    .click();
  await page
    .getByLabel("تبرير التصميم", { exact: true })
    .fill(
      uiuxReason +
        " استجبت إلى N1 وN2 بعمود واحد وأهداف لمس 48px ورسالة أوضح ومراجعة قبل التأكيد.",
    );
}
export async function finishUiux(page: Page) {
  await beginUiux(page);
  await fillInitialUiux(page);
  await firstUiux(page);
  await reviseUiux(page);
  await page.getByRole("button", { name: "افحص التصميم", exact: true }).click();
  await page
    .getByRole("button", {
      name: "اعتمد التصميم المعدل واعرض التقرير",
      exact: true,
    })
    .click();
  await page
    .getByRole("region", { name: "تقرير أدلة UI/UX", exact: true })
    .waitFor();
}
