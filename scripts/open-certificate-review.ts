import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { emulatorLogin } from "../tests/emulator-login";
import { completedData } from "../tests/certificate-fixtures";
import { adapters } from "../src/lib/cloud/codec";
async function main() {
  const origin = process.env.BASE_URL;
  if (
    process.env.RUN_FIREBASE_EMULATOR !== "true" ||
    origin !== "http://127.0.0.1:43215"
  )
    throw Error("Local certificate Emulator review only");
  const root = "docs/validation/batch13/certificates-final",
    review = JSON.parse(
      await fs.readFile(root + "/emulator-review-accounts.json", "utf8"),
    );
  if (
    !review.eligible.email.endsWith("@example.test") ||
    !review.ineligible.email.endsWith("@example.test")
  )
    throw Error("Synthetic accounts only");
  const context = await chromium.launchPersistentContext(
    path.join(os.tmpdir(), "burhan-certificate-review-profile"),
    {
      channel: "chrome",
      headless: false,
      baseURL: origin,
      viewport: { width: 1440, height: 1000 },
    },
  );
  const account = context.pages()[0] ?? (await context.newPage());
  await emulatorLogin(account, review.eligible.email);
  await account.goto("/dashboard#account-settings");
  const certificates = await context.newPage();
  await certificates.goto("/dashboard");
  await certificates.getByRole("tab", { name: "شهاداتي", exact: true }).click();
  await expect(
    certificates.getByText(review.certificateId, { exact: true }),
  ).toBeVisible();
  const report = await context.newPage();
  await report.goto(adapters.data.route);
  await report.evaluate(
    ({ key, payload }) => localStorage.setItem(key, JSON.stringify(payload)),
    { key: adapters.data.key, payload: completedData(review.attemptId) },
  );
  await report.reload();
  await report
    .locator("summary")
    .filter({ hasText: "شهادة إتمام المسار" })
    .click();
  await expect(
    report.getByText(review.certificateId, { exact: true }),
  ).toBeVisible();
  const pdf = await context.newPage();
  await pdf
    .goto("http://127.0.0.1:43214/certificates-final/certificate-issued.pdf", {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    })
    .catch(() => {});
  const preview = await context.newPage();
  await preview.goto("/certificates/preview");
  const other = await context
      .browser()!
      .newContext({ baseURL: origin, viewport: { width: 1280, height: 1000 } }),
    comparison = await other.newPage();
  await emulatorLogin(comparison, review.ineligible.email);
  await comparison.getByRole("tab", { name: "شهاداتي", exact: true }).click();
  await expect(
    comparison.getByRole("button", {
      name: "إصدار شهادة الإتمام وتنزيلها",
      exact: true,
    }),
  ).toHaveCount(0);
  await certificates.bringToFront();
  console.log(
    "Opened local synthetic eligible account, certificate history, saved report, issued PDF, preview and isolated ineligible account. No Production account or OAuth used.",
  );
  await new Promise<void>((resolve) => context.on("close", () => resolve()));
  await other.close();
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
