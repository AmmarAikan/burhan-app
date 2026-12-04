import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { emulatorLogin } from "./emulator-login";
import { completedData } from "./certificate-fixtures";
import { adapters } from "../src/lib/cloud/codec";
const root = "docs/validation/batch13/certificates-final";
test("certificate entry points: saved report and track, asset failure/retry, no automatic attempt upload", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const review = JSON.parse(
    await fs.readFile(path.join(root, "emulator-review-accounts.json"), "utf8"),
  );
  await emulatorLogin(page, review.eligible.email);
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/account/attempts") && r.method() !== "GET")
      writes.push(r.url());
  });
  await page.goto(adapters.data.route);
  const payload = completedData(review.attemptId);
  await page.evaluate(
    ({ key, payload }) => localStorage.setItem(key, JSON.stringify(payload)),
    { key: adapters.data.key, payload },
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "تنزيل تقرير JSON", exact: true }),
  ).toBeVisible();
  await page
    .locator("summary")
    .filter({ hasText: "شهادة إتمام المسار" })
    .click();
  const certificates = page.getByRole("region", {
    name: "شهادات الإتمام",
    exact: true,
  });
  await expect(certificates).toContainText(review.certificateId);
  await page.route("**/fonts/NotoSansArabic-Bold.ttf", (r) => r.abort());
  await certificates
    .getByRole("button", { name: "تنزيل شهادة الإتمام", exact: true })
    .click();
  await expect(certificates.getByRole("alert")).toContainText(
    "تعذر تنزيل الشهادة",
  );
  await page.unroute("**/fonts/NotoSansArabic-Bold.ttf");
  const ready = page.waitForEvent("download");
  await certificates
    .getByRole("button", { name: "تنزيل شهادة الإتمام", exact: true })
    .click();
  await (
    await ready
  ).saveAs(path.join(root, `report-issued-${info.project.name}.pdf`));
  await page.goto("/tracks/data");
  await page
    .locator("summary")
    .filter({ hasText: "شهادة إتمام المسار" })
    .click();
  await expect(
    page.getByRole("region", { name: "شهادات الإتمام", exact: true }),
  ).toContainText(review.certificateId);
  expect(writes).toEqual([]);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      adapters.data.key,
    ),
  ).toEqual(payload);
});
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Local Auth/Firestore Emulator only",
);
test("certificate: eligible issue/download, stable history on a second device, other-account isolation", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(180000);
  await emulatorLogin(page, "b13-cert-ui-eligible@example.test");
  await page.getByRole("tab", { name: "شهاداتي", exact: true }).click();
  const region = page.getByRole("region", {
    name: "شهادات الإتمام",
    exact: true,
  });
  const data = region.getByRole("article").filter({
    has: page.getByRole("heading", { name: "تحليل البيانات", exact: true }),
  });
  await expect(data).toBeVisible();
  await expect(data.getByRole("button")).toBeEnabled();
  const first = page.waitForEvent("download");
  await data.getByRole("button").click();
  const d = await first;
  const file = path.join(root, `issued-${info.project.name}.pdf`);
  await d.saveAs(file);
  await expect(data).toContainText("صدرت شهادة إتمام المسار");
  await expect(data).not.toContainText("نموذج توضيحي");
  await page.screenshot({
    path: path.join(root, `history-${info.project.name}.png`),
    fullPage: true,
  });
  const axe = await new AxeBuilder({ page })
    .include(".certificate-status")
    .analyze();
  expect(axe.violations).toEqual([]);
  await fs.writeFile(
    path.join(root, `axe-${info.project.name}.json`),
    JSON.stringify({ violations: axe.violations }, null, 2),
  );
  const id = d.suggestedFilename();
  await page.reload();
  await page.getByRole("tab", { name: "شهاداتي", exact: true }).click();
  const again = page.waitForEvent("download");
  await data
    .getByRole("button", { name: "تنزيل شهادة الإتمام", exact: true })
    .click();
  const d2 = await again;
  await d2.saveAs(path.join(root, `issued-repeat-${info.project.name}.pdf`));
  expect(d2.suggestedFilename()).toBe(id);
  expect(await fs.readFile(file)).toEqual(
    await fs.readFile(
      path.join(root, `issued-repeat-${info.project.name}.pdf`),
    ),
  );
  const context = await browser.newContext({
      baseURL: process.env.BASE_URL,
      viewport: { width: 900, height: 1000 },
    }),
    device = await context.newPage();
  try {
    await emulatorLogin(device, "b13-cert-ui-eligible@example.test");
    await device.getByRole("tab", { name: "شهاداتي", exact: true }).click();
    await expect(
      device.getByText(id.replace("BURHAN-", "").replace(".pdf", ""), {
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
  await page.getByRole("button", { name: "تسجيل الخروج", exact: true }).click();
  await expect(
    page.getByText(id.replace("BURHAN-", "").replace(".pdf", ""), {
      exact: true,
    }),
  ).toHaveCount(0);
  await emulatorLogin(page, "b13-cert-ineligible@example.test");
  await page.getByRole("tab", { name: "شهاداتي", exact: true }).click();
  await expect(
    region.getByRole("button", {
      name: "إصدار شهادة الإتمام وتنزيلها",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    region.getByRole("button", { name: "تنزيل شهادة الإتمام", exact: true }),
  ).toHaveCount(0);
  await expect(region).toContainText("يلزم حفظ محاولة");
  await page.screenshot({
    path: path.join(root, `ineligible-${info.project.name}.png`),
    fullPage: true,
  });
});
test("certificate preview: exact signature, demo-only marking, Arabic/English/long name PDF exports", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await page.goto("/certificates/preview");
  const names = [
    "أحمد محمد سالم",
    "Alexandra Elizabeth Morgan Smith",
    "عمار Ammar Aikan",
    "عبدالله محمد عبدالرحمن أحمد سالم علي ".repeat(5).trim(),
  ];
  for (const [i, name] of names.entries()) {
    await page.locator("#certificate-name").fill(name);
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "تنزيل نموذج PDF التوضيحي", exact: true })
      .click();
    await (
      await download
    ).saveAs(path.join(root, `demo-${info.project.name}-${i}.pdf`));
  }
  const signature = page.getByAltText("التوقيع المؤسسي المعتمد");
  await expect(signature).toBeVisible();
  expect(
    await signature.evaluate(
      (img: HTMLImageElement) => img.naturalWidth / img.naturalHeight,
    ),
  ).toBeCloseTo(1835 / 857, 2);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({
    path: path.join(root, `preview-dark-${info.project.name}.png`),
    fullPage: true,
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.screenshot({
    path: path.join(root, `preview-light-${info.project.name}.png`),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});
