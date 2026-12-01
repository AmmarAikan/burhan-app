# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: english-four.spec.ts >> four skills: complete, wrong listening, validate/replace/delete local audio, reload and JSON
- Location: tests\english-four.spec.ts:35:1

# Error details

```
Error: expect(received).not.toBe(expected) // Object.is equality

Expected: not "da0fca788b248d0eeb479253b1458f962471122544586a09962c9190ed10e5b9"
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "انتقل إلى المحتوى" [ref=e2] [cursor=pointer]:
    - /url: "#main"
  - banner [ref=e3]:
    - generic [ref=e4]:
      - link "بُرهان — الرئيسية" [ref=e5] [cursor=pointer]:
        - /url: /
        - generic [aria-hidden] [ref=e6]: ب
        - generic [ref=e7]:
          - text: بُرهان
          - generic [ref=e8]: BURHAN
      - navigation "التنقل الرئيسي" [ref=e9]:
        - link "المسارات" [ref=e10] [cursor=pointer]:
          - /url: /tracks
        - link "المحاكاة" [ref=e11] [cursor=pointer]:
          - /url: /simulation
        - link "تقرير تجريبي" [ref=e12] [cursor=pointer]:
          - /url: /review/sample
        - link "الفيديو" [ref=e13] [cursor=pointer]:
          - /url: /demo
        - link "تسجيل الدخول" [ref=e14] [cursor=pointer]:
          - /url: /dashboard
      - generic [ref=e15]: مساحةٌ للأداء
  - main [ref=e16]:
    - paragraph [ref=e17]:
      - link "حفظ المحاولة للحساب أو استعادتها" [ref=e18] [cursor=pointer]:
        - /url: /dashboard?local=english-four-skills
      - generic [ref=e19]: اختياري؛ النسخة المحلية باقية. لن تُرفع بيانات دون مراجعتك وموافقتك.
    - link "مسار الإنجليزية المهنية" [ref=e20] [cursor=pointer]:
      - /url: /tracks/english
    - generic [ref=e21]:
      - paragraph [ref=e22]: الإنجليزية المهنية · مبتدئ · الإصدار 2
      - heading "Professional English Assessment 2.0" [level=1] [ref=e23]
      - paragraph [ref=e24]: حالة واحدة، أربع مهارات، وأدلة قابلة للمراجعة.
    - paragraph [ref=e25]: بيانات اصطناعية. النتائج منفصلة ولا تعني مستوى لغويًا معتمدًا. لا تُرسل إجاباتك إلى AI. الصوت الشخصي محلي فقط؛ الحفظ السحابي اختياري للنص والبيانات الوصفية.
    - paragraph [ref=e26]:
      - link "فتح مهمة البريد القديمة ومحاولاتها — الإصدار الأول" [ref=e27] [cursor=pointer]:
        - /url: /tracks/english/tasks/customer-email
    - list "مراحل التقييم" [ref=e28]:
      - listitem [ref=e29]: 1. Reading
      - listitem [ref=e30]: 2. Initial Writing
      - listitem [ref=e31]: 3. Listening
      - listitem [ref=e32]: 4. Revised Writing
      - listitem [ref=e33]: 5. Speaking
      - listitem [ref=e34]: 6. Evidence Report
    - region "Customer case" [ref=e35]:
      - heading "Riwaq Home — Fictional Customer Service Company" [level=2] [ref=e36]
      - blockquote [ref=e37]: Hello, my order RW-2048 has not arrived yet. Could you explain the delay and let me know when I should expect delivery? Thank you, Alex.
      - paragraph [ref=e38]: The parcel is in transit and delayed at the sorting hub.
      - heading "السياسة الأولية" [level=3] [ref=e39]
      - paragraph [ref=e40]: Acknowledge the inconvenience. Explain the known shipment status without inventing details. Give December 3, 2026 as an estimate, never a guarantee. Follow up by reply in the same email thread. Do not invent compensation or request payment details.
    - group [ref=e41]:
      - generic "إجابات Reading المثبتة — 3 / 3" [ref=e42] [cursor=pointer]
    - group [ref=e43]:
      - generic "البريد الأول المثبت — للقراءة فقط" [ref=e44] [cursor=pointer]
    - generic [ref=e45]:
      - heading "Speaking Assessment" [level=2] [ref=e46]
      - paragraph [ref=e47]: Record a 30–60 second response in English as if you were speaking directly to Alex Morgan. Explain the updated estimated delivery date, offer both available options, and ask which option Alex prefers.
      - paragraph [ref=e48]: راجع معلومات Listening والبريدين في التقرير الحالي عند الحاجة.
    - region "Speaking recording" [ref=e49]:
      - heading "Speaking — التسجيل المحلي" [level=3] [ref=e50]
      - paragraph [ref=e51]: "30–60 ثانية، حتى 10MB. الصيغ: MP3، M4A صوتي، WAV، WebM صوتي حين يدعمها متصفحك. نتحقق من المحتوى والمدة وإمكان فك الصوت؛ لا يكفي امتداد الاسم."
      - paragraph [ref=e52]: سجّل باستخدام تطبيق التسجيل في هاتفك أو حاسوبك، واحفظ الملف ثم اختره هنا. لا تسجيل مباشر ولا تقييم آلي للنطق أو الطلاقة.
      - paragraph [ref=e53]: الملف في IndexedDB على هذا المتصفح فقط، ولا يُرفع إلى الحساب أو Firestore أو التقرير JSON. قد تُحذف بيانات المتصفح أو تنفد المساحة؛ احتفظ بنسختك الأصلية. تغيير الجهاز أو الحساب أو الانتقال بين الزائر والحساب قد يجعل الملف غير متاح؛ لا يُنقل تلقائيًا بين الجلسات.
      - generic [ref=e54]:
        - term [ref=e55]: الحالة المسجلة
        - definition [ref=e56]: ملف صرّح المرشح بحفظه محليًا؛ المراجعة البشرية معلقة
        - term [ref=e57]: المدة
        - definition [ref=e58]: 45.00 ثانية
        - term [ref=e59]: الصيغة والحجم
        - definition [ref=e60]: WAV · 1,440,044 bytes
      - generic "تشغيل التسجيل المحلي" [ref=e61]
      - generic [ref=e62]:
        - strong [ref=e63]: Upload your recording
        - button "Upload your recording" [ref=e64]
      - button "حذف التسجيل من هذا الجهاز" [ref=e65] [cursor=pointer]
      - status [ref=e66]: حُفظ التسجيل محليًا فقط. النسخ الصوتية السابقة لم تُحذف تلقائيًا.
    - button "اعتمد الأدلة واعرض التقرير" [ref=e67] [cursor=pointer]
    - button "عرض تقرير الأدلة الحالي" [ref=e68] [cursor=pointer]
    - button "بدء نسخة جديدة من الاختبار" [ref=e69] [cursor=pointer]
  - contentinfo [ref=e70]:
    - paragraph [ref=e71]: بُرهان · فريق سَمْت | SAMT
    - paragraph [ref=e72]: بيانات اصطناعية · حفظ سحابي اختياري · المراجعة النهائية للبشر
  - alert [ref=e73]
```

# Test source

```ts
  1   | import { test, expect } from "@playwright/test";
  2   | import AxeBuilder from "@axe-core/playwright";
  3   | import { readFile } from "node:fs/promises";
  4   | import { createFour } from "../src/lib/english-four/task";
  5   | import { initialMail } from "./english-four-fixture";
  6   | import { fourRoute, fourStorageKey, fourToSpeaking, fillFourEmail, addVoice, wav } from "./english-four-ui";
  7   |
  8   | test("four skills: guarded reading/writing, no early transcript or audio, stale checks", async ({ page, request }) => {
  9   |   const early = createFour(crypto.randomUUID(), new Date().toISOString());
  10  |   for (const intent of ["audio", "submit"]) {
  11  |     const r = await request.post("/api/english-four-skills/listening", { data: { intent, attempt: early } });
  12  |     expect(r.status()).toBe(400); expect(await r.text()).not.toContain("The new estimated delivery");
  13  |   }
  14  |   await page.goto(fourRoute);
  15  |   await expect(page.getByRole("button", { name: "ابدأ اختبار المهارات الأربع", exact: true })).toBeVisible();
  16  |   expect(await page.content()).not.toContain("Quick update on order RW-2048");
  17  |   await page.getByRole("button", { name: "ابدأ اختبار المهارات الأربع", exact: true }).click();
  18  |   await page.getByRole("button", { name: "اعتمد إجابات القراءة", exact: true }).click();
  19  |   await expect(page.locator("main").getByRole("alert")).toContainText("الثلاثة");
  20  |   await page.getByLabel("What is the order reference?", { exact: true }).selectOption("RW-2408");
  21  |   await page.getByLabel("What is the original estimated delivery date?", { exact: true }).selectOption("December 3, 2026");
  22  |   await page.getByLabel("How should Alex follow up?", { exact: true }).selectOption("Send payment details");
  23  |   await page.getByRole("button", { name: "اعتمد إجابات القراءة", exact: true }).click();
  24  |   await expect(page.getByText("إجابات Reading المثبتة — 1 / 3", { exact: false })).toBeVisible();
  25  |   await page.getByRole("button", { name: "افحص البريد", exact: true }).click();
  26  |   await page.getByRole("button", { name: "ثبّت البريد الأول وافتح الاستماع", exact: true }).click();
  27  |   await expect(page.locator("main").getByRole("alert")).toContainText("Subject");
  28  |   await fillFourEmail(page, initialMail);
  29  |   await page.getByRole("button", { name: "افحص البريد", exact: true }).click();
  30  |   await page.getByLabel("Email Body", { exact: true }).fill(initialMail.files.body + " Thank you.");
  31  |   await expect(page.getByRole("button", { name: "ثبّت البريد الأول وافتح الاستماع", exact: true })).toBeDisabled();
  32  |   expect(await page.content()).not.toContain("Quick update on order RW-2048");
  33  | });
  34  |
  35  | test("four skills: complete, wrong listening, validate/replace/delete local audio, reload and JSON", async ({ page }) => {
  36  |   test.setTimeout(150000);
  37  |   const errors: string[] = [];page.on("pageerror", e => errors.push(e.message));
  38  |   await fourToSpeaking(page, true);
  39  |   const sealed = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey);
  40  |   expect(sealed.reading.result.correct).toBe(3); expect(sealed.listening.result.correct).toBe(1);
  41  |   const prefix = JSON.stringify({ reading: sealed.reading, listening: sealed.listening, writing: sealed.writing });
  42  |   for (const invalid of [
  43  |     { name: "fake.wav", mimeType: "audio/wav", buffer: Buffer.from("<script>alert(1)</script>") },
  44  |     { name: "short.wav", mimeType: "audio/wav", buffer: wav(29) },
  45  |     { name: "long.wav", mimeType: "audio/wav", buffer: wav(61) },
  46  |     { name: "large.wav", mimeType: "audio/wav", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
  47  |     { name: "mismatch.mp3", mimeType: "audio/mpeg", buffer: wav(45) },
  48  |   ]) {
  49  |     await page.getByLabel("Upload your recording", { exact: true }).setInputFiles(invalid);
  50  |     await expect(page.getByRole("region", { name: "Speaking recording", exact: true }).getByRole("alert")).toBeVisible();
  51  |     const current = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey);
  52  |     expect(JSON.stringify({ reading: current.reading, listening: current.listening, writing: current.writing })).toBe(prefix);
  53  |   }
  54  |   for (const extension of ["mp3", "m4a", "webm"]) {
  55  |     await page.getByLabel("Upload your recording", { exact: true }).setInputFiles("tests/fixtures/english-four/audio-45." + extension);
  56  |     const preview = page.getByLabel("معاينة التسجيل قبل الحفظ", { exact: true });
  57  |     await expect(preview).toBeVisible();
  58  |     await preview.evaluate(async (e: HTMLAudioElement) => { e.muted = true; await e.play(); });
  59  |   }
  60  |   await addVoice(page);
  61  |   const firstMeta = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).speaking, fourStorageKey);
  62  |   await addVoice(page, 660);
> 63  |   expect((await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).speaking, fourStorageKey)).sha256).not.toBe(firstMeta.sha256);
      |                                                                                                                    ^ Error: expect(received).not.toBe(expected) // Object.is equality
  64  |   await page.getByRole("button", { name: "اعتمد الأدلة واعرض التقرير", exact: true }).click();
  65  |   await expect(page.getByRole("region", { name: "Four skills evidence report", exact: true })).toBeVisible();
  66  |   const downloading = page.waitForEvent("download");await page.getByRole("button", { name: "تنزيل تقرير JSON", exact: true }).click();
  67  |   const data = JSON.parse(await readFile((await (await downloading).path())!, "utf8"));
  68  |   expect(data.writing.artifacts).toEqual(sealed.writing.artifacts);expect(data.listening.result.correct).toBe(1);
  69  |   expect(JSON.stringify(data)).not.toMatch(/data:audio|blob:|audioBase64|publicUrl/);
  70  |   await page.reload();await expect(page.getByLabel("تشغيل التسجيل المحلي", { exact: true })).toBeVisible();
  71  |   expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  72  |   expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
  73  |   await page.getByRole("button", { name: "حذف التسجيل من هذا الجهاز", exact: true }).click();
  74  |   await page.getByRole("button", { name: "تأكيد حذف التسجيل المحلي", exact: true }).click();
  75  |   await expect(page.getByText("التسجيل غير متاح محليًا لهذه الجلسة", { exact: false })).toBeVisible();
  76  |   expect((await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fourStorageKey)).writing).toEqual(sealed.writing);
  77  |   expect(errors).toEqual([]);
  78  | });
  79  |
  80  | test("four skills: quota/storage failure retries without losing locked work", async ({ page }) => {
  81  |   test.setTimeout(100000);
  82  |   await page.addInitScript(() => {
  83  |     const original = IDBObjectStore.prototype.put;
  84  |     IDBObjectStore.prototype.put = function(...args) {
  85  |       if (this.name === "recordings" && (window as unknown as { failVoice: boolean }).failVoice) throw new DOMException("quota", "QuotaExceededError");
  86  |       return original.apply(this, args);
  87  |     };
  88  |   });
  89  |   await fourToSpeaking(page);
  90  |   const original = await page.evaluate(key => localStorage.getItem(key), fourStorageKey);
  91  |   await page.evaluate(() => { (window as unknown as { failVoice: boolean }).failVoice = true; });
  92  |   await page.getByLabel("Upload your recording", { exact: true }).setInputFiles({ name: "synthetic.wav", mimeType: "audio/wav", buffer: wav(45) });
  93  |   await page.getByRole("button", { name: "أوافق على حفظ التسجيل محليًا", exact: true }).click();
  94  |   await expect(page.getByRole("region", { name: "Speaking recording", exact: true }).getByRole("alert")).toContainText("المساحة");
  95  |   expect(await page.evaluate(key => localStorage.getItem(key), fourStorageKey)).toBe(original);
  96  |   await page.evaluate(() => { (window as unknown as { failVoice: boolean }).failVoice = false; });
  97  |   await page.getByRole("button", { name: "أوافق على حفظ التسجيل محليًا", exact: true }).click();
  98  |   await expect(page.getByLabel("تشغيل التسجيل المحلي", { exact: true })).toBeVisible();
  99  | });
  100 |
```
