import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { solutionCss, solutionHtml } from "./web-task-fixtures";

const taskUrl = "/tracks/web-development/tasks/registration";
const storageKey = "burhan:assessment:web-registration:v1";
const reason =
  "أصلحت ربط التسميات بالحقول والتحقق الأصلي، وفحصت عرض النموذج على الحاسوب والجوال.";
async function begin(page: Page) {
  await page.goto(taskUrl);
  await page
    .getByRole("button", { name: "ابدأ المهمة العملية", exact: true })
    .click();
}
async function solve(page: Page, revised = false) {
  await page.getByLabel("HTML", { exact: true }).fill(solutionHtml(revised));
  await page.getByLabel("CSS", { exact: true }).fill(solutionCss(revised));
  await page
    .getByLabel(revised ? "تبرير التعديل" : "تبرير الإصلاح", { exact: true })
    .fill(reason);
  await page.getByRole("button", { name: "شغّل الفحوص الموضوعية" }).click();
  await expect(
    page.getByText(`${revised ? 9 : 7} من ${revised ? 9 : 7} فحوص ناجحة`, {
      exact: true,
    }),
  ).toBeVisible();
}

test("مهمة الويب من الكتالوج إلى نسختين وتقرير محفوظ وقابل للتنزيل", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("burhan:adaptive:attempt:v1", "marketing-sentinel"),
  );
  await page.screenshot({
    path: testInfo.outputPath("brand-reference.png"),
    fullPage: true,
  });
  await page.goto("/tracks");
  await page
    .getByRole("article", { name: "تطوير الويب", exact: true })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(/\/tracks\/web-development$/);
  await page
    .getByRole("link", { name: "ابدأ مهمة نموذج التسجيل", exact: true })
    .click();
  await page
    .getByRole("button", { name: "ابدأ المهمة العملية", exact: true })
    .click();
  await expect(page.getByRole("region", { name: "مستجد المهمة" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "شغّل الفحوص الموضوعية" }).click();
  await expect(page.getByTestId("check-email")).toContainText("لم يجتز");
  await expect(page.getByTestId("check-layout")).toContainText("لم يجتز");
  await page
    .getByRole("button", { name: "ثبّت النسخة الأولى وأظهر المستجد" })
    .click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "20 حرفًا",
  );
  await solve(page);
  const frame = page.frameLocator('iframe[title="معاينة نموذج التسجيل"]');
  await expect(frame.getByLabel("الاسم الكامل", { exact: true })).toBeVisible();
  await expect(
    frame.getByLabel("البريد الإلكتروني", { exact: true }),
  ).toHaveAttribute("type", "email");
  await page
    .getByLabel("CSS", { exact: true })
    .fill(solutionCss() + "\nform { border-radius: 8px; }");
  await expect(
    page.getByRole("button", { name: "ثبّت النسخة الأولى وأظهر المستجد" }),
  ).toBeDisabled();
  await solve(page);
  const axe = await new AxeBuilder({ page })
    .exclude("iframe")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(axe.violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("web-workspace.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "ثبّت النسخة الأولى وأظهر المستجد" })
    .click();
  await expect(
    page.getByRole("region", { name: "مستجد المهمة" }),
  ).toContainText("الهاتف اختياريًا");
  await page.reload();
  await expect(
    page.getByRole("region", { name: "مستجد المهمة" }),
  ).toBeVisible();
  await expect(page.getByLabel("HTML", { exact: true })).toHaveValue(
    solutionHtml(),
  );
  await solve(page, true);
  await page
    .getByRole("button", { name: "ثبّت النسخة المعدّلة واعرض التقرير" })
    .click();
  await expect(
    page.getByRole("heading", { name: "تقرير أدلة مهمة الويب" }),
  ).toBeVisible();
  await expect(page.getByTestId("diff-html")).toContainText('id="phone"');
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.artifacts).toHaveLength(2);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("burhan:adaptive:attempt:v1"),
    ),
  ).toBe("marketing-sentinel");
  expect(saved.artifacts[0].artifact.files.html).toBe(solutionHtml());
  expect(saved.artifacts[1].artifact.files.html).toBe(solutionHtml(true));
  expect(saved.attemptHistory.map((e: { type: string }) => e.type)).toEqual([
    "started",
    "initial-submitted",
    "event-revealed",
    "revised-submitted",
  ]);
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل تقرير JSON" }).click();
  const download = await downloadEvent;
  const report = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(report.complete).toBe(true);
  expect(report.evidence).toHaveLength(16);
  expect(report.taskVersion).toBe(1);
  expect(
    report.evidence.every((e: { reference: string }) =>
      e.reference.includes(saved.id),
    ),
  ).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "تقرير أدلة مهمة الويب" }),
  ).toBeVisible();
  const reportAxe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(reportAxe.violations).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("web-report.png"),
    fullPage: true,
  });
});

test("العزل يمنع السكربتات والموارد والإرسال دون لمس الصفحة الأم", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("burhan-preview.invalid")) requests.push(r.url());
  });
  await begin(page);
  const attack = `<script>parent.document.body.dataset.compromised='yes';fetch('https://burhan-preview.invalid/script')</script><img src="https://burhan-preview.invalid/image" onerror="parent.document.body.dataset.compromised='yes'"><meta http-equiv="refresh" content="0;url=https://burhan-preview.invalid/refresh"><iframe src="https://burhan-preview.invalid/frame"></iframe><svg onload="alert(1)"></svg><form id="registration" action="https://burhan-preview.invalid/form"><input id="email" onfocus="alert(1)"><button type="submit">إرسال</button></form>`;
  await page.getByLabel("HTML", { exact: true }).fill(attack);
  await page
    .getByLabel("CSS", { exact: true })
    .fill(
      '@import "https://burhan-preview.invalid/css"; form { background: url(https://burhan-preview.invalid/pixel); }',
    );
  const iframe = page.locator('iframe[title="معاينة نموذج التسجيل"]');
  await expect(iframe).toHaveAttribute("sandbox", "allow-same-origin");
  const frame = page.frameLocator('iframe[title="معاينة نموذج التسجيل"]');
  await expect(
    frame.locator("script,img,iframe,svg,meta[http-equiv=refresh]"),
  ).toHaveCount(0);
  await expect(frame.locator("form")).not.toHaveAttribute("action");
  await expect(
    frame.locator("meta[http-equiv=Content-Security-Policy]"),
  ).toHaveAttribute("content", /script-src 'none'/);
  await frame.getByRole("button", { name: "إرسال", exact: true }).click();
  await page.getByRole("button", { name: "شغّل الفحوص الموضوعية" }).click();
  await expect(page.getByTestId("check-safe-source")).toContainText("لم يجتز");
  expect(
    await page.locator("body").getAttribute("data-compromised"),
  ).toBeNull();
  expect(requests).toEqual([]);
  await expect(page).toHaveURL(new RegExp(taskUrl + "$"));
  // Defense in depth: sandbox blocks raw scripts even if sanitization were bypassed.
  const blocked = await page.evaluate(async () => {
    const probe = document.createElement("iframe");
    probe.setAttribute("sandbox", "allow-same-origin");
    probe.srcdoc =
      "<script>parent.document.body.dataset.sandboxEscaped='yes'<\/script>";
    await new Promise<void>((resolve) => {
      probe.onload = () => resolve();
      document.body.appendChild(probe);
    });
    const safe = !document.body.dataset.sandboxEscaped;
    probe.remove();
    return safe;
  });
  expect(blocked).toBe(true);
});

test("المدخلات الفارغة والتخزين التالف لا تتحول إلى نجاح", async ({ page }) => {
  await page.goto(taskUrl);
  await page.evaluate(
    (key) => localStorage.setItem(key, '{"schemaVersion":999}'),
    storageKey,
  );
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "لم تُستبدل تلقائيًا",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe('{"schemaVersion":999}');
  await page
    .getByRole("button", {
      name: "بدء محاولة جديدة واستبدال البيانات غير الصالحة",
    })
    .click();
  await page.getByLabel("HTML", { exact: true }).fill("");
  await page.getByLabel("CSS", { exact: true }).fill("");
  await page.getByRole("button", { name: "شغّل الفحوص الموضوعية" }).click();
  await expect(page.getByTestId("check-form")).toContainText("لم يجتز");
  await expect(page.getByTestId("check-layout")).toContainText("لم يجتز");
  await page.getByLabel("HTML", { exact: true }).fill(solutionHtml());
  await page.getByLabel("CSS", { exact: true }).fill(solutionCss());
  await page.getByLabel("تبرير الإصلاح", { exact: true }).fill(reason);
  await page.getByRole("button", { name: "شغّل الفحوص الموضوعية" }).click();
  await page
    .getByRole("button", { name: "ثبّت النسخة الأولى وأظهر المستجد" })
    .click();
  await page.getByRole("button", { name: "شغّل الفحوص الموضوعية" }).click();
  await expect(page.getByTestId("check-phone")).toContainText("لم يجتز");
  await expect(page.getByTestId("check-touch")).toContainText("لم يجتز");
});

test("الرابط القديم محفوظ والتخزين المحظور له تنبيه صريح", async ({ page }) => {
  await page.goto("/tracks/web");
  await expect(page).toHaveURL(/\/tracks\/web-development$/);
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "setItem", {
      value() {
        throw new Error("blocked");
      },
    });
  });
  await begin(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "الحفظ بعد إغلاق الصفحة غير مضمون",
  );
  await expect(page.getByLabel("HTML", { exact: true })).toBeVisible();
});
