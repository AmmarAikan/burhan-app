# بُرهان | BURHAN

محاكاة عربية لأخصائي تسويق رقمي في «رِواق للتجارة» الافتراضية؛ تسجل قرار توزيع 1000 دولار وتبريره ثم تخفيض الميزانية إلى 700 وسقف البريد إلى 100، وسؤال متابعة وتقرير أدلة ومراجع تجريبي.

## التشغيل المحلي

يتطلب Node.js 20.19 أو أحدث. استُخدم npm وملف القفل المرفق.

```powershell
npm ci
npm run dev -- --hostname 127.0.0.1
```

افتح http://127.0.0.1:3000. المسارات: `/`، `/simulation`، `/review` لتقرير الجهاز الحالي، و`/review/sample` لمثال ثابت موسوم.

## متغيرات البيئة

انسخ `.env.example` إلى `.env.local` **فقط إذا لم يكن الملف موجودًا**. ضع المفتاح بنفسك في `GEMINI_API_KEY`. لا تعرضه أو تضعه في Git أو متغير يبدأ بـ `NEXT_PUBLIC_`.

`GEMINI_MODEL` اسم النموذج الذي نجح اختباره؛ لا يوجد اسم نموذج افتراضي مخفي في التطبيق. النموذج الذي اجتاز اختبار المزود في 27 نوفمبر 2026 هو `gemini-3.1-flash-lite`. توفر النموذج اليوم لا يضمن استمرار الحصة مستقبلًا.

```powershell
node --env-file=.env.local scripts/list-gemini-models.mjs
node --conditions=react-server --env-file=.env.local --import tsx scripts/verify-gemini.ts gemini-3.1-flash-lite
```

الأمر الثاني ينفذ استدعاءين فعليين ببيانات اصطناعية، يفحص JSON والأدلة واختلاف السؤالين، ثم يغير سطر `GEMINI_MODEL` فقط بعد النجاح. لا يطبع المفتاح. لا تستخدم بيانات شخصية في التبريرات.

## الاختبارات

```powershell
npm run lint
npm run typecheck
npm test
npm run build
# بعد تشغيل الخادم المحلي؛ يستخدم Chrome الموجود على Windows:
npm run test:e2e
```

اختبار المتصفح يستخدم جلسة جديدة لكل حالة. للمستخدم في Linux/CI: ثبّت Chromium عبر `node node_modules/@playwright/test/cli.js install --with-deps chromium` واضبط `PW_CHANNEL=chromium`. `BASE_URL` يوجه الاختبارات إلى عنوان نشر، و`SCREENSHOT_DIR` يحدد مجلدًا خارج المصدر لحفظ اللقطات.

السكريبتات تستدعي ملفات Node مباشرة لتعمل أيضًا داخل مسار Windows الذي يحوي `&`.

## الحدود والخصوصية

- تقرير أداء في محاكاة تجريبية غير مراقبة؛ لا مصادقة هوية ولا مراقبة نزاهة ولا درجة كفاءة نهائية أو قرار توظيف آلي.
- فحص الأرقام والسقوف وطول النص حتمي. جودة التبرير والمعنى المهني للسؤال وإجابته للمراجعة البشرية.
- الحالة محلية في المتصفح وقابلة للتعديل؛ لا حسابات ولا قاعدة بيانات ولا مشاركة تقرير مرشح بين أجهزة. المثال الثابت ليس تقرير مرشح حقيقيًا.
- لا تحليلات تتبع أو جمع هوية. يحتاج إنشاء سؤال حي إرسال القرارين وتبريريهما الاصطناعيين إلى Google من الخادم؛ إجابة المتابعة تبقى محلية.
- SDK وأسرار البيئة على الخادم فقط، مع مهلة وحدود لطول المدخل والمخرج وبديل صريح. عدم توفر Gemini لا يُسجل نجاحًا ذكيًا.

## وثائق الأدلة

- `docs/IMPLEMENTATION_LOG.md`: ما تم تشغيله وما بقي.
- `docs/GEMINI_VERIFICATION.json`: نتيجة استدعاءين حقيقيين منقحة من الأسرار.
- `WORKSHOP03_EVIDENCE.md`: إجابات الورشة السبعة بعد توثيق نتائج المرحلة النهائية.

## النشر

النشر المطلوب على Vercel من الفرع `main` للمستودع الخاص `AmmarAikan/burhan-app`، جذر المشروع `.` وإطار Next.js. يضبط `GEMINI_API_KEY` كمتغير سري و`GEMINI_MODEL` في Production ثم يعاد النشر. لا ترفع `.env.local`. تُختبر نسخة الإنتاج في جلسة متصفح جديدة دون اعتماد على تسجيل الدخول.

## التوثيق الرسمي

- [Google GenAI SDK](https://ai.google.dev/gemini-api/docs/libraries)
- [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)
- [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) و[الحصص المجانية والتسعير](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite)
- [متغيرات Vercel](https://vercel.com/docs/environment-variables)
