import { test, expect } from "@playwright/test";
import { createHash, randomUUID } from "node:crypto";
import { emulatorLogin } from "./emulator-login";
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Local Auth Emulator consent UI only",
);
test("certificate verification: explicit audio consent, binary chunks, quota notice, no automatic uploads", async ({
  page,
}, info) => {
  const attemptId = randomUUID(),
    sessionId = randomUUID(),
    bytes = Buffer.alloc(128, 7),
    sha256 = createHash("sha256").update(bytes).digest("hex");
  let verified = false,
    paused = false,
    starts = 0,
    uploads = 0,
    finished = 0;
  await page.route("**/api/account/certificates**", async (route) => {
    const request = route.request();
    if (request.method() === "GET")
      return route.fulfill({
        json: {
          items: [],
          eligibility: [
            {
              trackId: "professional-english",
              trackName: "اللغة الإنجليزية المهنية",
              href: "/tracks/english/tasks/four-skills",
              attemptId,
              status: verified ? "eligible" : "verification",
              reason: "يلزم التحقق من التسجيل الأصلي بموافقتك.",
            },
          ],
        },
      });
    if (request.method() === "PUT") {
      expect(request.headers()["content-type"]).toBe(
        "application/octet-stream",
      );
      expect(request.postDataBuffer()).toEqual(bytes);
      uploads++;
      return route.fulfill({ json: { next: 1 } });
    }
    const body = request.postDataJSON();
    if (body.action === "start") {
      starts++;
      expect(body.consent).toBe(true);
      return route.fulfill(
        paused
          ? { status: 429, json: { error: "verification-quota-paused" } }
          : {
              json: {
                verified: false,
                sessionId,
                recording: { bytes: bytes.length, sha256 },
              },
            },
      );
    }
    if (body.action === "finish") {
      expect(uploads).toBe(1);
      finished++;
      verified = true;
      return route.fulfill({ json: { verified: true } });
    }
    return route.fulfill({ json: { cancelled: true } });
  });
  await emulatorLogin(page, `b131-consent-${info.project.name}@example.test`);
  await page.getByRole("tab", { name: "شهاداتي", exact: true }).click();
  const send = page.getByRole("button", {
    name: "إرسال التسجيل والتحقق",
    exact: true,
  });
  await expect(send).toBeDisabled();
  expect(starts).toBe(0);
  expect(uploads).toBe(0);
  await page
    .getByLabel("ملف التسجيل الأصلي")
    .setInputFiles({
      name: "synthetic.wav",
      mimeType: "audio/wav",
      buffer: bytes,
    });
  await expect(send).toBeDisabled();
  expect(uploads).toBe(0);
  await page.getByRole("checkbox", { name: /أوافق صراحة/ }).check();
  await expect(send).toBeEnabled();
  paused = true;
  await send.click();
  await expect(
    page.getByRole("status").filter({ hasText: "متوقف مؤقتًا" }),
  ).toBeVisible();
  expect(uploads).toBe(0);
  paused = false;
  await send.click();
  await expect(
    page.getByRole("button", {
      name: "إصدار شهادة الإتمام وتنزيلها",
      exact: true,
    }),
  ).toBeVisible();
  expect(starts).toBe(2);
  expect(uploads).toBe(1);
  expect(finished).toBe(1);
});
