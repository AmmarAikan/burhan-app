import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createFour } from "../src/lib/english-four/task";
import { initialMail } from "./english-four-fixture";
import { fourRoute, fourStorageKey, fourToSpeaking, fillFourEmail, addVoice, wav } from "./english-four-ui";

test("four skills: guarded reading/writing, no early transcript or audio, stale checks", async ({ page, request }) => {
  const early = createFour(crypto.randomUUID(), new Date().toISOString());
  for (const intent of ["audio", "submit"]) {
    const r = await request.post("/api/english-four-skills/listening", { data: { intent, attempt: early } });
    expect(r.status()).toBe(400); expect(await r.text()).not.toContain("The new estimated delivery");
  }
  await page.goto(fourRoute);
  await expect(page.getByRole("button", { name: "ابدأ اختبار المهارات الأربع", exact: true })).toBeVisible();
  expect(await page.content()).not.toContain("Quick update on order RW-2048");
  await page.getByRole("button", { name: "ابدأ اختبار المهارات الأربع", exact: true }).click();
  await page.getByRole("button", { name: "اعتمد إجابات القراءة", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("الثلاثة");
  await page.getByLabel("What is the order reference?", { exact: true }).selectOption("RW-2408");
  await page.getByLabel("What is the original estimated delivery date?", { exact: true }).selectOption("December 3, 2026");
  await page.getByLabel("How should Alex follow up?", { exact: true }).selectOption("Send payment details");
  await page.getByRole("button", { name: "اعتمد إجابات القراءة", exact: true }).click();
  await expect(page.getByText("إجابات Reading المثبتة — 1 / 3", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "افحص البريد", exact: true }).click();
  await page.getByRole("button", { name: "ثبّت البريد الأول وافتح الاستماع", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Subject");
  await fillFourEmail(page, initialMail);
  await page.getByRole("button", { name: "افحص البريد", exact: true }).click();
  await page.getByLabel("Email Body", { exact: true }).fill(initialMail.files.body + " Thank you.");
  await expect(page.getByRole("button", { name: "ثبّت البريد الأول وافتح الاستماع", exact: true })).toBeDisabled();
  expect(await page.content()).not.toContain("Quick update on order RW-2048");
});

test("four skills: complete, wrong listening, validate/replace/delete local audio, reload and JSON", async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];page.on("pageerror", e => errors.push(e.message));
  await fourToSpeaking(page, true);
  const sealed = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey);
  expect(sealed.reading.result.correct).toBe(3); expect(sealed.listening.result.correct).toBe(1);
  const prefix = JSON.stringify({ reading: sealed.reading, listening: sealed.listening, writing: sealed.writing });
  for (const invalid of [
    { name: "fake.wav", mimeType: "audio/wav", buffer: Buffer.from("<script>alert(1)</script>") },
    { name: "short.wav", mimeType: "audio/wav", buffer: wav(29) },
    { name: "long.wav", mimeType: "audio/wav", buffer: wav(61) },
    { name: "large.wav", mimeType: "audio/wav", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
    { name: "mismatch.mp3", mimeType: "audio/mpeg", buffer: wav(45) },
  ]) {
    await page.getByLabel("Upload your recording", { exact: true }).setInputFiles(invalid);
    await expect(page.getByRole("region", { name: "Speaking recording", exact: true }).getByRole("alert")).toBeVisible();
    const current = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey);
    expect(JSON.stringify({ reading: current.reading, listening: current.listening, writing: current.writing })).toBe(prefix);
  }
  for (const extension of ["mp3", "m4a", "webm"]) {
    await page.getByLabel("Upload your recording", { exact: true }).setInputFiles("tests/fixtures/english-four/audio-45." + extension);
    const preview = page.getByLabel("معاينة التسجيل قبل الحفظ", { exact: true });
    await expect(preview).toBeVisible();
    await preview.evaluate(async (e: HTMLAudioElement) => { e.muted = true; await e.play(); });
  }
  await addVoice(page);
  const firstMeta = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).speaking, fourStorageKey);
  await addVoice(page, 660);
  const replacement = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey);
  expect(replacement.speaking.id).not.toBe(firstMeta.id);
  expect(replacement.speaking.sha256).toBe(createHash("sha256").update(wav(45, 660)).digest("hex"));
  expect(replacement.speaking.sha256).not.toBe(firstMeta.sha256);
  expect(replacement.speaking.bytes).toBe(wav(45, 660).length);
  // Read the actual committed Blob, not just a metadata/UI assertion.
  const stored = await page.evaluate(async ({ id, speaking }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("burhan-private-speaking-v1", 1);
      r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
    });
    try {
      const entry = await new Promise<{ metadata: unknown; blob: Blob }>((resolve, reject) => {
        const r = db.transaction("recordings").objectStore("recordings").get("guest:" + id + ":" + speaking.id);
        r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
      });
      const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await entry.blob.arrayBuffer())), n => n.toString(16).padStart(2, "0")).join("");
      return { metadata: entry.metadata, sha256, bytes: entry.blob.size };
    } finally { db.close(); }
  }, replacement);
  expect(stored).toEqual({ metadata: replacement.speaking, sha256: replacement.speaking.sha256, bytes: replacement.speaking.bytes });
  await page.getByRole("button", { name: "اعتمد الأدلة واعرض التقرير", exact: true }).click();
  await expect(page.getByRole("region", { name: "Four skills evidence report", exact: true })).toBeVisible();
  const downloading = page.waitForEvent("download");await page.getByRole("button", { name: "تنزيل تقرير JSON", exact: true }).click();
  const data = JSON.parse(await readFile((await (await downloading).path())!, "utf8"));
  expect(data.writing.artifacts).toEqual(sealed.writing.artifacts);expect(data.listening.result.correct).toBe(1);
  expect(JSON.stringify(data)).not.toMatch(/data:audio|blob:|audioBase64|publicUrl/);
  await page.reload();await expect(page.getByLabel("تشغيل التسجيل المحلي", { exact: true })).toBeVisible();
  expect((await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).speaking, fourStorageKey))).toEqual(replacement.speaking);
  await page.getByLabel("تشغيل التسجيل المحلي", { exact: true }).evaluate(async (e: HTMLAudioElement) => { e.muted = true; await e.play(); });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "حذف التسجيل من هذا الجهاز", exact: true }).click();
  await page.getByRole("button", { name: "تأكيد حذف التسجيل المحلي", exact: true }).click();
  await expect(page.getByText("التسجيل غير متاح محليًا لهذه الجلسة", { exact: false })).toBeVisible();
  expect((await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey)).writing).toEqual(sealed.writing);
  expect(errors).toEqual([]);
});

test("four skills: quota/storage failure retries without losing locked work", async ({ page }) => {
  test.setTimeout(100000);
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      if (this.name === "recordings" && (window as unknown as { failVoice: boolean }).failVoice) throw new DOMException("quota", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await fourToSpeaking(page);
  const original = await page.evaluate(key => localStorage.getItem(key), fourStorageKey);
  await page.evaluate(() => { (window as unknown as { failVoice: boolean }).failVoice = true; });
  await page.getByLabel("Upload your recording", { exact: true }).setInputFiles({ name: "synthetic.wav", mimeType: "audio/wav", buffer: wav(45) });
  await page.getByRole("button", { name: "أوافق على حفظ التسجيل محليًا", exact: true }).click();
  await expect(page.getByRole("region", { name: "Speaking recording", exact: true }).getByRole("alert")).toContainText("المساحة");
  expect(await page.evaluate(key => localStorage.getItem(key), fourStorageKey)).toBe(original);
  await page.evaluate(() => { (window as unknown as { failVoice: boolean }).failVoice = false; });
  await page.getByRole("button", { name: "أوافق على حفظ التسجيل محليًا", exact: true }).click();
  await expect(page.getByLabel("تشغيل التسجيل المحلي", { exact: true })).toBeVisible();
});

test("four skills: untrusted email content stays inert in locked snapshots and report", async ({ page }) => {
  const mail = structuredClone(initialMail);
  const attack = '<img src=x onerror="window.fourInjected=true"><script>window.fourInjected=true</script>';
  mail.files.body += " " + attack;
  await fourToSpeaking(page, false, mail);
  await page.getByRole("button", { name: "عرض تقرير الأدلة الحالي", exact: true }).click();
  await expect(page.getByRole("region", { name: "Locked initial email", exact: true })).toContainText(attack);
  expect(await page.evaluate(() => (window as unknown as {fourInjected?: boolean}).fourInjected)).toBeUndefined();
  expect(await page.locator('main img[src="x"]').count()).toBe(0);
});
