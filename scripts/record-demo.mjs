import { chromium } from "@playwright/test";
import { mkdtemp, mkdir, writeFile, unlink, rmdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const base = process.argv[2];
if (!base || new URL(base).protocol !== "https:")
  throw new Error("Use the verified public HTTPS deployment URL.");
const staging = await mkdtemp(path.join(os.tmpdir(), "burhan-demo-"));
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  recordVideo: { dir: staging, size: { width: 1440, height: 1000 } },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const firstReason =
  "اخترت البحث لاستهداف نية شراء واضحة، وأبقيت البريد لأنه أقل تكلفة شراء تاريخية مع تنويع القنوات.";
const secondReason =
  "التزمت بسقف البريد الجديد وقللت إنفاق التواصل، مع الحفاظ على البحث وسأتابع تكلفة الشراء قبل التوسع.";
const answer =
  "سأقارن تكلفة الشراء وحجم المشتريات خلال فترة محددة، مع الانتباه لاختلاف الجمهور وحجم العينة قبل نسبة النتائج لتغيير الإنفاق وحده.";
let result;
try {
  await page.goto(base, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await pause(5500);
  await page.getByRole("link", { name: "ابدأ محاكاة الوظيفة" }).click();
  await page.getByRole("button", { name: "ابدأ اتخاذ القرار" }).waitFor();
  await pause(6500);
  await page.getByRole("button", { name: "ابدأ اتخاذ القرار" }).click();
  for (const [index, channel] of ["search", "social", "email"].entries()) {
    await page
      .locator(`#initial-${channel}`)
      .fill(String([450, 350, 200][index]));
    await pause(900);
  }
  await page.locator("#initial-rationale").fill(firstReason);
  await pause(5000);
  await page.getByRole("button", { name: "احفظ القرار وتابع" }).click();
  await page.getByText("رسالة من المدير الافتراضي").waitFor();
  await pause(6500);
  for (const [index, channel] of ["search", "social", "email"].entries()) {
    await page
      .locator(`#revised-${channel}`)
      .fill(String([400, 200, 100][index]));
    await pause(900);
  }
  await page.locator("#revised-rationale").fill(secondReason);
  await pause(4000);
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/interview-question") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "احفظ التعديل وتابع" }).click();
  const response = await responsePromise;
  result = await response.json();
  if (result.source !== "gemini")
    throw new Error(
      "Live provider was unavailable during recording; do not publish this take.",
    );
  await page.getByText("سؤال مخصص — مولّد حيًا بواسطة Gemini").waitFor();
  await pause(7500);
  await page.getByLabel("إجابتك على سؤال المتابعة").fill(answer);
  await pause(4000);
  await page.getByRole("button", { name: "اعرض تقرير الأدلة" }).click();
  await page
    .getByRole("heading", { name: "هذه قراراتك، وهذه أدلتها." })
    .waitFor();
  await pause(5000);
  await page
    .getByRole("heading", { name: "كيف تغيّر القرار؟" })
    .scrollIntoViewIfNeeded();
  await pause(6500);
  await page
    .getByRole("heading", { name: "نتائج التحقق" })
    .scrollIntoViewIfNeeded();
  await pause(6500);
  const checks = await page.locator(".check-list .passed").count();
  if (checks !== 10 || errors.length)
    throw new Error("Recording validation failed");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("link", { name: "معاينة مسؤول التوظيف" }).click();
  await page
    .getByRole("heading", { name: "الأدلة أمامك. المراجعة لك." })
    .waitFor();
  await pause(6000);
  await page.locator(".trust-notice").scrollIntoViewIfNeeded();
  await pause(6500);
  const video = page.video();
  await context.close();
  await mkdir("deliverables", { recursive: true });
  await video.saveAs(path.resolve("deliverables/burhan-demo-original.webm"));
  const bytes = await readFile("deliverables/burhan-demo-original.webm");
  const evidence = {
    recordedAt: new Date().toISOString(),
    sourceURL: base,
    output: "deliverables/burhan-demo-original.webm",
    source: "live browser recording; no simulated model output",
    question: result,
    objectiveChecksPassed: checks,
    runtimeErrors: errors.length,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    narration: "silent; Arabic narration script available separately",
  };
  await mkdir("docs", { recursive: true });
  await writeFile(
    "docs/DEMO_VERIFICATION.json",
    JSON.stringify(evidence, null, 2) + "\n",
  );
  console.log(JSON.stringify(evidence));
} finally {
  await browser.close();
  for (const entry of await import("node:fs/promises").then((fs) =>
    fs.readdir(staging),
  ))
    await unlink(path.join(staging, entry));
  await rmdir(staging);
}
