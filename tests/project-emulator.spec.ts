import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { emulatorLogin } from "./emulator-login";
import { finishProject, projectKey, projectRoute } from "./project-ui";
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Requires local Auth/Firestore Emulator",
);
test("Project Emulator browser: consented cloud save/report/JSON and fresh-device restoration", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(180000);
  await finishProject(page);
  const expected = await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)!),
      projectKey,
    ),
    email = `project-${info.project.name}-${Date.now()}@example.test`,
    title = "إدارة مشروع منصة الفعاليات";
  await emulatorLogin(page, email);
  await page
    .getByRole("button", { name: "مراجعة حفظ: " + title, exact: true })
    .click();
  await expect(
    page.getByRole("region", {
      name: "مراجعة البيانات قبل النقل",
      exact: true,
    }),
  ).toContainText(expected.id);
  await page
    .getByRole("button", { name: "أوافق على رفع هذه المحاولة", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("حُفظت المحاولة لحسابك");
  await page.reload();
  await page
    .getByRole("button", {
      name: "فتح المحاولة والتقرير: " + title,
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("region", {
      name: "تقرير أدلة إدارة المشاريع",
      exact: true,
    }),
  ).toBeVisible();
  const down = page.waitForEvent("download");
  await page
    .getByRole("region", { name: "تقرير المحاولة المحفوظة", exact: true })
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .first()
    .click();
  const json = JSON.parse(await readFile((await (await down).path())!, "utf8"));
  expect(json.report.artifacts).toEqual(expected.artifacts);
  expect(json.report.plans).toHaveLength(2);
  expect(json.report.plans[1].calculation.totalCost).toBe(4740);
  const fresh = await browser.newContext({
    baseURL: process.env.BASE_URL,
    viewport:
      info.project.name === "mobile"
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1000 },
  });
  try {
    const other = await fresh.newPage();
    await emulatorLogin(other, email);
    expect(
      await other.evaluate((k) => localStorage.getItem(k), projectKey),
    ).toBeNull();
    await other
      .getByRole("button", {
        name: "فتح المحاولة والتقرير: " + title,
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
    await expect(other).toHaveURL(new RegExp(projectRoute + "$"));
    await expect(
      other.getByRole("region", {
        name: "تقرير أدلة إدارة المشاريع",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      await other.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!),
        projectKey,
      ),
    ).toEqual(expected);
  } finally {
    await fresh.close();
  }
});
