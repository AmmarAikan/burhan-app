import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { emulatorLogin } from "./emulator-login";
import { finishUiux, uiuxKey, uiuxRoute } from "./uiux-ui";
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Requires local Auth/Firestore Emulator",
);
test("UI/UX Emulator browser: consented cloud save, report JSON and fresh-device restoration of both editable designs", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(180000);
  const email = `uiux-${info.project.name}-${Date.now()}@example.test`;
  await finishUiux(page);
  const expected = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)!),
    uiuxKey,
  );
  await emulatorLogin(page, email);
  const title = "تصميم تجربة المستخدم UI/UX";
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
    page.getByRole("region", { name: "تقرير أدلة UI/UX", exact: true }),
  ).toBeVisible();
  const down = page.waitForEvent("download");
  await page
    .getByRole("region", { name: "تقرير المحاولة المحفوظة", exact: true })
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .first()
    .click();
  const data = JSON.parse(await readFile((await (await down).path())!, "utf8"));
  expect(data.report.artifacts).toEqual(expected.artifacts);
  expect(data.report.designs).toHaveLength(2);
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
      await other.evaluate((k) => localStorage.getItem(k), uiuxKey),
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
    await expect(other).toHaveURL(new RegExp(uiuxRoute + "$"));
    await expect(
      other.getByRole("region", { name: "تقرير أدلة UI/UX", exact: true }),
    ).toBeVisible();
    expect(
      await other.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!),
        uiuxKey,
      ),
    ).toEqual(expected);
    await expect(
      other.getByRole("figure", { name: "Wireframe الأول", exact: true }),
    ).toBeVisible();
    await expect(
      other.getByRole("figure", { name: "Wireframe المعدل", exact: true }),
    ).toBeVisible();
  } finally {
    await fresh.close();
  }
});
