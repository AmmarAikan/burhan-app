import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { emulatorLogin } from "./emulator-login";
import {
  createAssessment,
  submitArtifact,
} from "../src/lib/assessment/attempt";
import {
  dataTask,
  emptyData,
  checkAnalysis,
  dataStorageKey,
} from "../src/lib/data-task/task";
import { analysisFiles, dataRationale } from "./data-fixtures";
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Real local Firebase Auth/Firestore emulators required.",
);
test("Batch12 Emulator: exact cloud progress, one shared summary read, consented resume, isolation", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(180000);
  const initial = createAssessment(
    dataTask,
    emptyData,
    "12121212-1212-4212-8212-121212121212",
    "2026-12-01T10:00:00.000Z",
  );
  const draft = { kind: emptyData.kind, files: analysisFiles() };
  const attempt = submitArtifact(
    { ...initial, draft, rationale: dataRationale },
    dataTask,
    checkAnalysis(draft, false),
    draft,
    "2026-12-01T10:01:00.000Z",
    "2026-12-01T10:02:00.000Z",
  );
  await page.goto("/dashboard");
  await page.evaluate(
    ({ key, attempt }) => localStorage.setItem(key, JSON.stringify(attempt)),
    { key: dataStorageKey, attempt },
  );
  let writes = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/account/attempts"))
      writes++;
  });
  await emulatorLogin(
    page,
    `batch12-${info.project.name}-${Date.now()}@example.test`,
  );
  expect(writes).toBe(0);
  await page
    .getByRole("button", { name: "مراجعة حفظ: تحليل البيانات", exact: true })
    .click();
  const saved = page.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      r.url().endsWith("/api/account/attempts"),
  );
  await page
    .getByRole("button", { name: "أوافق على رفع هذه المحاولة", exact: true })
    .click();
  const list = await (await saved).json();
  expect(list.items[0].progress).toEqual({
    completed: 1,
    total: 2,
    percent: 50,
  });
  expect(writes).toBe(1);
  await page.evaluate((key) => localStorage.removeItem(key), dataStorageKey);
  let reads = 0;
  page.on("request", (r) => {
    if (r.method() === "GET" && r.url().endsWith("/api/account/attempts"))
      reads++;
  });
  await page.reload();
  await page.getByRole("tab", { name: "مساراتي", exact: true }).click();
  await expect(
    page
      .locator("#my-tracks")
      .getByRole("article")
      .filter({
        has: page.getByRole("heading", { name: "تحليل البيانات", exact: true }),
      }),
  ).toContainText("50%");
  const before = reads;
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "القائمة", exact: true }).click();
  await page
    .getByRole("navigation", { name: "التنقل الرئيسي" })
    .getByRole("link", { name: "المسارات", exact: true })
    .click();
  await expect(
    page.getByRole("article", { name: "تحليل البيانات", exact: true }),
  ).toContainText("50%");
  expect(reads).toBe(before);
  await page.goto("/dashboard");
  await page
    .getByRole("button", { name: "مراجعة النسخة واستئنافها", exact: true })
    .click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), dataStorageKey),
  ).toBeNull();
  await page
    .getByRole("button", {
      name: "استكمال المحاولة على هذا الجهاز",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "تأكيد الاستعادة وفتح المهمة", exact: true })
    .click();
  await expect(page).toHaveURL(/operations-analysis$/);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).id,
      dataStorageKey,
    ),
  ).toBe(attempt.id);
  expect(writes).toBe(1);
  await page.goto("/dashboard");
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: `docs/validation/batch12/after/dashboard-emulator-${info.project.name}.png`,
    fullPage: true,
  });
  const other = await browser.newContext({ baseURL: process.env.BASE_URL });
  try {
    const second = await other.newPage();
    await emulatorLogin(
      second,
      `batch12-other-${info.project.name}-${Date.now()}@example.test`,
    );
    await expect(second.locator("main")).not.toContainText(attempt.id);
    await expect(
      second.getByRole("region", { name: "المحاولات السحابية", exact: true }),
    ).toContainText("لا توجد محاولات محفوظة معروضة");
  } finally {
    await other.close();
  }
});
