import { expect, type Page } from "@playwright/test";
import { initialMail, revisedMail, reasoning } from "./english-four-fixture";
import { fourRoute, fourStorageKey } from "../src/lib/english-four/task";
import type { Artifact } from "../src/lib/assessment/attempt";
export { fourRoute, fourStorageKey };
export function wav(seconds: number, frequency = 440) {
  const sampleRate = 16000, samples = sampleRate * seconds;
  const data = Buffer.alloc(44 + samples * 2);
  data.write("RIFF", 0); data.writeUInt32LE(data.length - 8, 4); data.write("WAVEfmt ", 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22); data.writeUInt32LE(sampleRate, 24); data.writeUInt32LE(sampleRate * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write("data", 36); data.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) data.writeInt16LE(Math.round(4000 * Math.sin(2 * Math.PI * frequency * i / sampleRate)), 44 + i * 2);
  return data;
}
export async function fillFourEmail(page: Page, artifact: Artifact) {
  const f = artifact.files;
  for (const [label, key] of [["Subject", "subject"], ["Greeting", "greeting"], ["Email Body", "body"], ["Closing", "closing"], ["Order reference", "orderId"]]) await page.getByLabel(label, { exact: true }).fill(f[key]);
  await page.getByLabel("Estimated delivery", { exact: true }).selectOption(f.deliveryDate);
  await page.getByLabel("Structured action", { exact: true }).selectOption(f.resolution);
  if (f.resolution === "wait-or-refund") {
    await page.getByLabel("Wait for delivery", { exact: true }).check();
    await page.getByLabel("Request a full refund", { exact: true }).check();
  }
  await page.getByLabel("تبرير قرارات البريد", { exact: true }).fill(reasoning);
}
export async function fourToSpeaking(page: Page, wrongListening = false, firstEmail = initialMail) {
  await page.goto(fourRoute);
  await page.getByRole("button", { name: "ابدأ اختبار المهارات الأربع", exact: true }).click();
  await page.getByLabel("What is the order reference?", { exact: true }).selectOption("RW-2048");
  await page.getByLabel("What is the original estimated delivery date?", { exact: true }).selectOption("December 3, 2026");
  await page.getByLabel("How should Alex follow up?", { exact: true }).selectOption("Reply in the same email thread");
  await page.getByRole("button", { name: "اعتمد إجابات القراءة", exact: true }).click();
  await fillFourEmail(page, firstEmail);
  await page.getByRole("button", { name: "افحص البريد", exact: true }).click();
  await page.getByRole("button", { name: "ثبّت البريد الأول وافتح الاستماع", exact: true }).click();
  await expect(page.getByRole("region", { name: "Listening questions", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "تحميل مقطع الاستماع", exact: true }).click();
  const audio = page.getByRole("region", { name: "Listening questions", exact: true }).locator("audio");
  await expect(audio).toBeVisible();
  await audio.evaluate(async (e: HTMLAudioElement) => { e.muted = true; await e.play(); });
  await page.getByLabel("What is the new estimated delivery date?", { exact: true }).selectOption(wrongListening ? "December 3" : "December 7");
  await page.getByLabel("Can Alex wait for the delivery?", { exact: true }).selectOption("Yes");
  await page.getByLabel("Which refund option is available?", { exact: true }).selectOption(wrongListening ? "No refund" : "Full refund");
  await page.getByRole("button", { name: "اعتمد إجابات الاستماع واكشف النص", exact: true }).click();
  await expect(page.getByRole("region", { name: "Listening feedback", exact: true })).toContainText(wrongListening ? "1 / 3" : "3 / 3");
  await fillFourEmail(page, revisedMail);
  await page.getByRole("button", { name: "افحص البريد", exact: true }).click();
  await page.getByRole("button", { name: "ثبّت البريد المعدل وافتح Speaking", exact: true }).click();
  await expect(page.getByLabel("Upload your recording", { exact: true })).toBeVisible();
}
export async function addVoice(page: Page, frequency = 440) {
  await page.getByLabel("Upload your recording", { exact: true }).setInputFiles({ name: "synthetic-test-tone.wav", mimeType: "audio/wav", buffer: wav(45, frequency) });
  const preview = page.getByLabel("معاينة التسجيل قبل الحفظ", { exact: true });
  await expect(preview).toBeVisible();
  await preview.evaluate(async (e: HTMLAudioElement) => { e.muted = true; await e.play(); });
  const button = page.getByRole("button", { name: /أوافق على (حفظ التسجيل محليًا|استبدال مرجع التسجيل المحلي)/ });
  await button.click();
  // A previously saved player stays visible while replacement commits. The
  // candidate preview disappears only after IndexedDB and attempt metadata save.
  await expect(preview).toHaveCount(0);
  await expect(page.getByLabel("تشغيل التسجيل المحلي", { exact: true })).toBeVisible();
}
