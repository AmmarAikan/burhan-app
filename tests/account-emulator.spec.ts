import { test, expect, type Page } from "@playwright/test";
import { createAssessment } from "../src/lib/assessment/attempt";
import { dataTask, emptyData } from "../src/lib/data-task/task";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Requires real Firebase Auth and Firestore emulators.",
);
test.beforeEach(async ({ request }) => {
  // Isolate each browser case in the disposable local emulator. CLI 15.37's
  // Google provider widget retains a stale provider index after user deletion;
  // clearing the emulator between cases avoids treating that UI bug as app behavior.
  const cleared = await request.delete(
    "http://127.0.0.1:9099/emulator/v1/projects/demo-burhan/accounts",
  );
  expect(cleared.ok()).toBe(true);
});
async function login(page: Page, email: string) {
  // Only optional cosmetic CDN assets of the official emulator UI are blocked;
  // Firebase Auth, Firestore and the application APIs are never mocked.
  await page
    .context()
    .route(
      /^https:\/\/(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//,
      (route) => route.abort(),
    );
  await page.goto("/dashboard");
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "المتابعة باستخدام Google", exact: true })
    .click();
  const auth = await popup;
  await auth.waitForLoadState("domcontentloaded");
  // Interact with the official Auth Emulator identity-provider UI, never a mock application login.
  await auth.getByRole("button", { name: /Add new account/i }).click();
  await auth.locator("#email-input").fill(email);
  const display = auth.locator("#display-name-input");
  if (await display.count()) await display.fill("Emulator Candidate");
  await auth.getByRole("button", { name: /Sign in/i }).click();
  await expect(
    page.getByRole("region", { name: "الملف الشخصي" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("نوع الاستخدام المفضل (ليس صلاحية وصول)"),
  ).toBeVisible();
}
test("real emulator account: consent, cross-device restore, conflict, report, logout and deletion", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(120000);
  const email =
      "browser-" + info.project.name + "-" + Date.now() + "@example.test",
    id = crypto.randomUUID();
  await page.goto("/tracks");
  const payload = createAssessment(
    dataTask,
    emptyData,
    id,
    new Date().toISOString(),
  );
  await page.evaluate(
    (p) =>
      localStorage.setItem(
        "burhan:assessment:operations-analysis:v1",
        JSON.stringify(p),
      ),
    payload,
  );
  await login(page, email);
  await page.getByRole("button", { name: "تخطي النقل", exact: true }).click();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("burhan:assessment:operations-analysis:v1"),
    ),
  ).not.toBeNull();
  await page
    .getByRole("button", { name: "فحص محاولات الجهاز", exact: true })
    .click();
  await expect(
    page.getByText("لا توجد محاولات محفوظة معروضة.", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "مراجعة حفظ: تحليل البيانات", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "مراجعة البيانات قبل النقل" }),
  ).toContainText(id);
  await page
    .getByRole("button", { name: "أوافق على رفع هذه المحاولة", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("حُفظت المحاولة لحسابك");
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "فتح المحاولة والتقرير: تحليل البيانات",
      exact: true,
    }),
  ).toBeVisible();
  const revisedPayload = {
    ...payload,
    rationale:
      "تحديث مسودة التحليل بعد مراجعة الأرقام مع الاحتفاظ بسجل المحاولة.",
  };
  await page.evaluate(
    (p) =>
      localStorage.setItem(
        "burhan:assessment:operations-analysis:v1",
        JSON.stringify(p),
      ),
    revisedPayload,
  );
  await page
    .getByRole("button", { name: "فحص محاولات الجهاز", exact: true })
    .click();
  await page
    .getByRole("button", { name: "مراجعة حفظ: تحليل البيانات", exact: true })
    .click();
  await page
    .getByRole("button", { name: "أوافق على رفع هذه المحاولة", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "تعارض مع نسخة سحابية", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "أوافق على تحديث النسخة السحابية بعد المراجعة",
      exact: true,
    })
    .click();
  await expect(page.getByRole("status")).toContainText("حُفظت المحاولة لحسابك");
  // A fresh browser context has no local attempt or auth state; sign in to the same emulator identity.
  const second = await browser.newContext({
    baseURL: process.env.BASE_URL,
    viewport:
      info.project.name === "mobile"
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1000 },
  });
  try {
    const other = await second.newPage();
    await login(other, email);
    expect(
      await other.evaluate(() =>
        localStorage.getItem("burhan:assessment:operations-analysis:v1"),
      ),
    ).toBeNull();
    await other
      .getByRole("button", {
        name: "فتح المحاولة والتقرير: تحليل البيانات",
        exact: true,
      })
      .click();
    await other
      .getByRole("button", {
        name: "استكمال المحاولة على هذا الجهاز",
        exact: true,
      })
      .click();
    await other
      .getByRole("button", { name: "تأكيد الاستعادة وفتح المهمة", exact: true })
      .click();
    await expect(other).toHaveURL(/operations-analysis$/);
    expect(
      JSON.parse(
        (await other.evaluate(() =>
          localStorage.getItem("burhan:assessment:operations-analysis:v1"),
        ))!,
      ),
    ).toEqual(revisedPayload);
  } finally {
    await second.close();
  }
  await page
    .getByRole("button", {
      name: "فتح المحاولة والتقرير: تحليل البيانات",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("region", { name: "تقرير المحاولة المحفوظة", exact: true }),
  ).toBeVisible();
  const reportRegion = page.getByRole("region", {
    name: "تقرير المحاولة المحفوظة",
    exact: true,
  });
  const downloading = page.waitForEvent("download");
  await reportRegion
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .first()
    .click();
  const downloaded = await downloading;
  const json = JSON.parse(await readFile((await downloaded.path())!, "utf8"));
  expect(json.cloudRevision).toBe(2);
  expect(json.notice).toContain("غير مراقبة");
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
    path: info.outputPath("account-dashboard.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "حذف المحاولة: تحليل البيانات", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "تأكيد حذف المحاولة" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "تأكيد الحذف النهائي", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("حُذفت النسخة السحابية");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("burhan:assessment:operations-analysis:v1"),
    ),
  ).not.toBeNull();
  await page
    .getByRole("region", { name: "الملف الشخصي" })
    .getByRole("button", { name: "تسجيل الخروج", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "المتابعة باستخدام Google", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("burhan:assessment:operations-analysis:v1"),
    ),
  ).not.toBeNull();
});

test("account deletion: explicit consent, cancelled reauth, full deletion and preserved local attempts", async ({
  page,
  request,
}, info) => {
  test.setTimeout(120000);
  const email = `delete-${info.project.name}-${Date.now()}@example.test`;
  const localKey = "burhan:assessment:operations-analysis:v1";
  const payload = createAssessment(
    dataTask,
    emptyData,
    crypto.randomUUID(),
    new Date().toISOString(),
  );
  await page.goto("/tracks");
  await page.evaluate(
    ({ localKey, payload }) =>
      localStorage.setItem(localKey, JSON.stringify(payload)),
    { localKey, payload },
  );
  await login(page, email);
  const uid = await page
    .getByRole("region", { name: "الملف الشخصي" })
    .locator("bdi")
    .last()
    .innerText();
  await page
    .getByRole("button", { name: "مراجعة حفظ: تحليل البيانات", exact: true })
    .click();
  await page
    .getByRole("button", { name: "أوافق على رفع هذه المحاولة", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("حُفظت المحاولة لحسابك");
  const region = page.getByRole("region", {
    name: "حذف الحساب بالكامل",
    exact: true,
  });
  const deletions: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/account/deletion") && r.method() === "DELETE")
      deletions.push(r.url());
  });
  await region
    .getByRole("button", { name: "مراجعة حذف الحساب", exact: true })
    .click();
  const confirm = region.getByRole("button", {
    name: "تأكيد هويتي وحذف حسابي نهائيًا",
    exact: true,
  });
  await expect(confirm).toBeDisabled();
  await region
    .getByLabel("اكتب: حذف حسابي نهائيًا", { exact: true })
    .fill("حذف حسابي نهائيًا");
  await expect(confirm).toBeDisabled();
  await region
    .getByLabel("أفهم أن حذف الحساب السحابي نهائي وأوافق عليه", { exact: true })
    .check();
  await region
    .getByRole("button", { name: "إلغاء حذف الحساب", exact: true })
    .click();
  expect(deletions).toHaveLength(0);
  await region
    .getByRole("button", { name: "مراجعة حذف الحساب", exact: true })
    .click();
  await expect(
    region.getByLabel("اكتب: حذف حسابي نهائيًا", { exact: true }),
  ).toHaveValue("");
  await region
    .getByLabel("اكتب: حذف حسابي نهائيًا", { exact: true })
    .fill("حذف حسابي نهائيًا");
  await region
    .getByLabel("أفهم أن حذف الحساب السحابي نهائي وأوافق عليه", { exact: true })
    .check();
  const cancelledPopup = page.waitForEvent("popup");
  await confirm.click();
  await (await cancelledPopup).close();
  await expect(region.getByRole("alert")).toBeVisible({ timeout: 15000 });
  expect(deletions).toHaveLength(0);
  const popup = page.waitForEvent("popup");
  await confirm.click();
  const auth = await popup;
  await auth.waitForLoadState("domcontentloaded");
  await auth.getByRole("button", { name: /Add new account/i }).click();
  await auth.locator("#email-input").fill(email);
  await auth.getByRole("button", { name: /Sign in/i }).click();
  await expect(page.getByRole("status")).toContainText(
    "حُذف الحساب ومحاولاته السحابية نهائيًا",
  );
  await expect(
    page.getByRole("button", { name: "المتابعة باستخدام Google", exact: true }),
  ).toBeVisible();
  expect(deletions.length).toBeGreaterThan(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), localKey),
  ).toBe(JSON.stringify(payload));
  const accounts = await request.get(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-burhan/accounts:batchGet",
    { headers: { Authorization: "Bearer owner" } },
  );
  expect(accounts.ok()).toBe(true);
  expect(
    ((await accounts.json()).users ?? []).some(
      (user: { localId: string }) => user.localId === uid,
    ),
  ).toBe(false);
});
