import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { analysisFiles, dataRationale } from "./data-fixtures";
const url = "/tracks/data/tasks/operations-analysis",
  key = "burhan:assessment:operations-analysis:v1";
async function fill(page: Page, revised = false) {
  const files = analysisFiles(revised);
  for (const field of [
    "northNet",
    "northRate",
    "centralNet",
    "centralRate",
    "southNet",
    "southRate",
    "weightedRate",
    "recommendation",
    "limitations",
  ] as const)
    await page.locator("#" + field).fill(files[field]);
  await page.locator("#priority").selectOption(files.priority);
  await page.locator("#data-rationale").fill(dataRationale);
}
async function check(page: Page) {
  await page
    .getByRole("button", { name: "افحص متطلبات التحليل", exact: true })
    .click();
}
test("data: catalog to two source versions, corrected priority, recovery, diff and JSON", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/tracks");
  await page.evaluate(() => {
    localStorage.setItem(
      "burhan:assessment:professional-english:v1",
      "english-sentinel",
    );
    localStorage.setItem(
      "burhan:assessment:web-registration:v1",
      "web-sentinel",
    );
    localStorage.setItem("burhan:adaptive:attempt:v1", "marketing-sentinel");
  });
  await page
    .getByRole("article", { name: "تحليل البيانات", exact: true })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(new RegExp(url + "$"));
  await expect(
    page.getByRole("region", { name: "مستجد البيانات" }),
  ).toHaveCount(0);
  await expect(page.getByText(/كانت 12 طلبًا/)).toHaveCount(0);
  const sourceDownload = page.waitForEvent("download");
  await page.getByRole("link", { name: "تنزيل مصدر البيانات CSV" }).click();
  const csv = await sourceDownload;
  const source = await readFile((await csv.path())!, "utf8");
  expect(source).toContain("الشمال,120,6");
  expect(source).not.toContain("الشمال,120,12");
  await page
    .getByRole("button", { name: "ابدأ مهمة تحليل العمليات", exact: true })
    .click();
  await check(page);
  await expect(page.getByTestId("data-check-recommendation")).toContainText(
    "لم يجتز",
  );
  await page
    .getByRole("button", { name: "اعتمد التحليل الأول وأظهر المستجد" })
    .click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "20 حرفًا",
  );
  await fill(page);
  await page.locator("#northRate").fill("٥");
  await check(page);
  await expect(
    page.getByText("10 من 10 فحوص ناجحة؛ جودة التوصية للمراجعة البشرية.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.locator("#weightedRate").fill("6.33");
  await expect(
    page.getByRole("button", { name: "اعتمد التحليل الأول وأظهر المستجد" }),
  ).toBeDisabled();
  await check(page);
  await expect(page.getByTestId("data-check-weighted-rate")).toContainText(
    "لم يجتز",
  );
  await fill(page);
  await check(page);
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("data-workspace.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "اعتمد التحليل الأول وأظهر المستجد" })
    .click();
  await expect(
    page.getByRole("region", { name: "مستجد البيانات" }),
  ).toContainText("كانت 12");
  await expect(
    page.getByRole("row", { name: "الشمال 120 12", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("#weightedRate")).toHaveValue("7");
  await check(page);
  await expect(page.getByTestId("data-check-priority")).toContainText(
    "لم يجتز",
  );
  await page.getByRole("button", { name: "عرض تقرير التحليل الحالي" }).click();
  await expect(page.getByTestId("data-report-check-versions")).toContainText(
    "لم يجتز",
  );
  await page.getByRole("button", { name: "العودة إلى إعادة التحليل" }).click();
  await fill(page, true);
  await page.locator("#weightedRate").fill("٨٫٥");
  await check(page);
  await expect(page.getByTestId("data-check-weighted-rate")).toContainText(
    "اجتاز",
  );
  await page
    .getByRole("button", { name: "اعتمد التحليل المعدل واعرض التقرير" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "تقرير أدلة تحليل البيانات",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "تغير الأولوية", exact: true }),
  ).toContainText("تغيرت الأولوية");
  await expect(page.getByTestId("diff-priority")).toContainText("north");
  await expect(page.getByTestId("data-report-check-replay")).toContainText(
    "اجتاز",
  );
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .click();
  const download = await downloading;
  const report = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(report.complete).toBe(true);
  expect(report.artifacts).toHaveLength(2);
  expect(report.evidence).toHaveLength(20);
  expect(report.sourceData[0].rows[0].returns).toBe(6);
  expect(report.sourceData[1].rows[0].returns).toBe(12);
  expect(report.priorityChange).toEqual({
    before: "central",
    after: "north",
    changed: true,
  });
  expect(
    report.artifacts[0].checks.every((c: { passed: boolean }) => c.passed),
  ).toBe(true);
  expect(
    report.artifacts[1].checks.every((c: { passed: boolean }) => c.passed),
  ).toBe(true);
  expect(report.humanReview.status).toBe("required");
  expect(report.notice).toContain("غير مراقبة");
  for (const { file, lines } of report.differences) {
    expect(
      lines
        .filter((l: { kind: string }) => l.kind !== "added")
        .map((l: { text: string }) => l.text)
        .join("\n"),
    ).toBe(report.artifacts[0].artifact.files[file]);
    expect(
      lines
        .filter((l: { kind: string }) => l.kind !== "removed")
        .map((l: { text: string }) => l.text)
        .join("\n"),
    ).toBe(report.artifacts[1].artifact.files[file]);
  }
  expect(
    await page.evaluate(() => [
      localStorage.getItem("burhan:assessment:professional-english:v1"),
      localStorage.getItem("burhan:assessment:web-registration:v1"),
      localStorage.getItem("burhan:adaptive:attempt:v1"),
    ]),
  ).toEqual(["english-sentinel", "web-sentinel", "marketing-sentinel"]);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "تقرير أدلة تحليل البيانات",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  expect(await page.locator("html").getAttribute("dir")).toBe("rtl");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("heading", { name: "تقرير أدلة تحليل البيانات", exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("data-report.png") });
  expect(errors).toEqual([]);
});
test("data: invalid and blank values, stored failures and literal text", async ({
  page,
}) => {
  await page.goto(url);
  await page
    .getByRole("button", { name: "ابدأ مهمة تحليل العمليات", exact: true })
    .click();
  await fill(page);
  await page.locator("#northNet").fill("-1");
  await page.locator("#weightedRate").fill("Infinity");
  await page.locator("#recommendation").fill(" ");
  await check(page);
  for (const id of ["north-net", "weighted-rate", "recommendation"])
    await expect(page.getByTestId("data-check-" + id)).toContainText("لم يجتز");
  await page
    .locator("#limitations")
    .fill("<script>window.dataCompromised=true</script>");
  await check(page);
  await page
    .getByRole("button", { name: "اعتمد التحليل الأول وأظهر المستجد" })
    .click();
  await page.getByRole("button", { name: "عرض تقرير التحليل الحالي" }).click();
  const snapshot = page.getByRole("region", {
    name: "تحليل النسخة الأولى",
    exact: true,
  });
  await expect(snapshot).toContainText("<script>");
  await expect(snapshot.locator("script")).toHaveCount(0);
  await expect(snapshot).toContainText("لم يجتز");
});
test("data: invalid storage preserved and unavailable storage explicitly disclosed", async ({
  page,
}) => {
  await page.goto(url);
  await page.evaluate(
    (key) => localStorage.setItem(key, '{"schemaVersion":999}'),
    key,
  );
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "لم تُستبدل تلقائيًا",
  );
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    '{"schemaVersion":999}',
  );
  await page
    .getByRole("button", {
      name: "بدء محاولة جديدة واستبدال البيانات غير الصالحة",
    })
    .click();
  await expect(page.locator("#northNet")).toHaveValue("");
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "setItem", {
      value() {
        throw new Error("blocked");
      },
    });
  });
  await page.reload();
  await fill(page);
  await check(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "الحفظ بعد إغلاق الصفحة غير مضمون",
  );
});
