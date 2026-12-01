import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { emailFiles, emailRationale } from "./english-fixtures";
const taskUrl = "/tracks/english/tasks/customer-email",
  key = "burhan:assessment:professional-english:v1";
async function begin(page: Page) {
  await page.goto(taskUrl);
  await page
    .getByRole("button", { name: "ابدأ مهمة البريد المهني", exact: true })
    .click();
}
async function fill(page: Page, revised = false) {
  const files = emailFiles(revised);
  for (const [label, name] of [
    ["Subject", "subject"],
    ["Greeting", "greeting"],
    ["Email Body", "body"],
    ["Closing", "closing"],
  ] as const)
    await page.getByLabel(label, { exact: true }).fill(files[name]);
  await page
    .getByLabel("مرجع الطلب المنظم", { exact: true })
    .fill(files.orderId);
  await page
    .getByLabel("الموعد التقديري المنظم", { exact: true })
    .selectOption(files.deliveryDate);
  await page
    .getByLabel("الإجراء المنظم", { exact: true })
    .selectOption(files.resolution);
  if (revised) {
    await page
      .getByRole("checkbox", { name: "انتظار الشحنة", exact: true })
      .check();
    await page
      .getByRole("checkbox", { name: "طلب استرداد المبلغ", exact: true })
      .check();
  }
  await page
    .getByLabel(revised ? "تبرير تعديل البريد" : "تبرير الرد الأول", {
      exact: true,
    })
    .fill(emailRationale);
}
async function check(page: Page) {
  await page
    .getByRole("button", { name: "افحص متطلبات البريد", exact: true })
    .click();
}
test("English email: two versions, event, replay, export and local recovery", async ({
  page,
}, info) => {
  const calls: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") calls.push(request.url());
  });
  await page.goto("/tracks");
  await page.evaluate(() => {
    localStorage.setItem("burhan:adaptive:attempt:v1", "marketing-sentinel");
    localStorage.setItem(
      "burhan:assessment:web-registration:v1",
      "web-sentinel",
    );
  });
  await page
    .getByRole("article", { name: "اللغة الإنجليزية المهنية", exact: true })
    .getByRole("link")
    .click();
  await page
    .getByRole("link", { name: "ابدأ اختبار المهارات الأربع", exact: true })
    .click();
  await page
    .getByRole("link", { name: "فتح مهمة البريد القديمة ومحاولاتها — الإصدار الأول", exact: true })
    .click();
  await page
    .getByRole("button", { name: "ابدأ مهمة البريد المهني", exact: true })
    .click();
  await expect(page.getByRole("region", { name: "مستجد البريد" })).toHaveCount(
    0,
  );
  await check(page);
  await expect(page.getByTestId("email-check-parts")).toContainText("لم يجتز");
  await page
    .getByRole("button", { name: "اعتمد الرسالة الأولى وأظهر المستجد" })
    .click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "20 حرفًا",
  );
  await fill(page);
  await check(page);
  await expect(
    page.getByText("6 من 6 فحوص موضوعية ناجحة؛ دون حكم لغوي.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Email Body", { exact: true })).toHaveAttribute(
    "dir",
    "ltr",
  );
  await page
    .getByLabel("Subject", { exact: true })
    .fill(emailFiles().subject + " ");
  await expect(
    page.getByRole("button", { name: "اعتمد الرسالة الأولى وأظهر المستجد" }),
  ).toBeDisabled();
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
    path: info.outputPath("english-workspace.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "اعتمد الرسالة الأولى وأظهر المستجد" })
    .click();
  await expect(
    page.getByRole("region", { name: "مستجد البريد" }),
  ).toContainText("2026-12-07");
  await page.getByRole("button", { name: "عرض تقرير البريد الحالي" }).click();
  await expect(page.getByTestId("report-check-versions")).toContainText(
    "لم يجتز",
  );
  await expect(
    page.getByText("المراجعة اللغوية الآلية: غير منفذة", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "العودة إلى تعديل البريد" }).click();
  await page.reload();
  await expect(
    page.getByRole("region", { name: "مستجد البريد" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email Body", { exact: true })).toHaveValue(
    emailFiles().body,
  );
  await check(page);
  await expect(page.getByTestId("email-check-date")).toContainText("لم يجتز");
  await expect(page.getByTestId("email-check-options")).toContainText(
    "لم يجتز",
  );
  await fill(page, true);
  await check(page);
  await expect(
    page.getByText("6 من 6 فحوص موضوعية ناجحة؛ دون حكم لغوي.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "اعتمد الرسالة المعدلة واعرض التقرير" })
    .click();
  await expect(
    page.getByRole("article", { name: "Initial email" }),
  ).toContainText(emailFiles().body);
  await expect(
    page.getByRole("article", { name: "Revised email" }),
  ).toContainText(emailFiles(true).body);
  await expect(page.getByTestId("diff-body")).toContainText("full refund");
  await expect(page.getByTestId("report-check-replay")).toContainText("اجتاز");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل تقرير JSON" }).click();
  const downloaded = await downloading;
  const report = JSON.parse(await readFile((await downloaded.path())!, "utf8"));
  expect(report.complete).toBe(true);
  expect(report.artifacts).toHaveLength(2);
  expect(report.evidence).toHaveLength(12);
  expect(report.unexpectedEvent.id).toBe("delay-wait-refund-v1");
  expect(report.reportChecks.every((c: { passed: boolean }) => c.passed)).toBe(
    true,
  );
  expect(report.linguisticReview.status).toBe("not-implemented");
  expect(report.linguisticReview.notes).toEqual([]);
  for (const diff of report.differences) {
    expect(
      diff.lines
        .filter((l: { kind: string }) => l.kind !== "added")
        .map((l: { text: string }) => l.text)
        .join("\n"),
    ).toBe(report.artifacts[0].artifact.files[diff.file]);
    expect(
      diff.lines
        .filter((l: { kind: string }) => l.kind !== "removed")
        .map((l: { text: string }) => l.text)
        .join("\n"),
    ).toBe(report.artifacts[1].artifact.files[diff.file]);
  }
  expect(
    await page.evaluate(() => [
      localStorage.getItem("burhan:adaptive:attempt:v1"),
      localStorage.getItem("burhan:assessment:web-registration:v1"),
    ]),
  ).toEqual(["marketing-sentinel", "web-sentinel"]);
  expect(calls).toEqual([]);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "تقرير أدلة الإنجليزية المهنية" }),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("heading", { name: "تقرير أدلة الإنجليزية المهنية" })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("english-report.png") });
});
test("English email: structured failures and text are not a semantic or executable result", async ({
  page,
}) => {
  const outbound: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("english-test.invalid")) outbound.push(r.url());
  });
  await begin(page);
  await fill(page);
  await page.getByLabel("مرجع الطلب المنظم", { exact: true }).fill("WRONG");
  await page
    .getByLabel("الإجراء المنظم", { exact: true })
    .selectOption("guaranteed-delivery");
  await check(page);
  await expect(page.getByTestId("email-check-order")).toContainText("لم يجتز");
  await expect(page.getByTestId("email-check-resolution")).toContainText(
    "لم يجتز",
  );
  await fill(page);
  const raw =
    '<img src="https://english-test.invalid/image" onerror="document.body.dataset.compromised=1"><script>alert(1)</script>' +
    "x".repeat(140);
  await page.getByLabel("Email Body", { exact: true }).fill(raw);
  await check(page);
  await expect(
    page.getByText("6 من 6 فحوص موضوعية ناجحة؛ دون حكم لغوي.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "اعتمد الرسالة الأولى وأظهر المستجد" })
    .click();
  await page.getByRole("button", { name: "عرض تقرير البريد الحالي" }).click();
  const mail = page.getByRole("article", { name: "Initial email" });
  await expect(mail).toContainText(raw);
  await expect(mail.locator("script,img,iframe")).toHaveCount(0);
  expect(outbound).toEqual([]);
  expect(
    await page.locator("body").getAttribute("data-compromised"),
  ).toBeNull();
});
test("English email: invalid or future storage is preserved until an explicit replacement", async ({
  page,
}) => {
  await page.goto(taskUrl);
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
  await expect(page.getByLabel("Subject", { exact: true })).toHaveValue("");
});
test("English email: blocked storage retains a working session with an explicit notice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "setItem", {
      value() {
        throw new Error("blocked");
      },
    });
  });
  await begin(page);
  await fill(page);
  await check(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "الحفظ بعد إغلاق الصفحة غير مضمون",
  );
  await expect(page.getByTestId("email-check-parts")).toContainText("اجتاز");
});
