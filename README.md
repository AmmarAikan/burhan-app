# بُرهان | BURHAN

محاكاة عربية لأخصائي تسويق رقمي في «رِواق للتجارة» الافتراضية؛ تسجل قرار توزيع 1000 دولار وتبريره ثم تخفيض الميزانية إلى 700 وسقف البريد إلى 100، وسؤال متابعة وتقرير أدلة ومراجع تجريبي.

النسخة العامة المختبرة: [افتح بُرهان](https://burhan-app-jade.vercel.app). [فيديو تشغيل فعلي](https://burhan-app-jade.vercel.app/demo) مدته 88 ثانية، دون تعليق صوتي؛ [ملف MP4 مباشر](https://burhan-app-jade.vercel.app/burhan-demo.mp4). المستودع خاص، والتطبيق والفيديو عامان.

نجح `lint` و`typecheck` و`build`، و32 اختبار وحدة و16 اختبار متصفح على قياسي الحاسوب والجوال. اختبار Gemini الحي اختياري ويُشغّل منفصلًا للحفاظ على الحصة؛ نجح لحالتين مختلفتين عبر Backend الإنتاج. توجد أعطال مزود متقطعة؛ الأسئلة الاحتياطية موسومة ولا تُنسب إلى Gemini. التفاصيل في `docs/QA_RESULTS.md`.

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
npm run check:secrets
npm run check:demo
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
- `docs/DEMO_VERIFICATION.json`: السؤال الحي المسجل وبصمة الفيديو النهائي ومدة تشغيله.
- `docs/QA_RESULTS.md`: نتائج التحقق المحلي والإنتاج وقيودها.
- `SHIRAA_WORKSHOP03_FINAL.md`: الخانات السبع النهائية في مربعات نص مستقلة جاهزة للنسخ إلى فلك.
- `WORKSHOP03_EVIDENCE.md`: الأدلة التفصيلية المساندة للخانات.

## النشر

النشر المطلوب على Vercel من الفرع `main` للمستودع الخاص `AmmarAikan/burhan-app`، جذر المشروع `.` وإطار Next.js. يضبط `GEMINI_API_KEY` كمتغير سري و`GEMINI_MODEL` في Production ثم يعاد النشر. لا ترفع `.env.local`. تُختبر نسخة الإنتاج في جلسة متصفح جديدة دون اعتماد على تسجيل الدخول.

## إعادة تجهيز الفيديو (اختياري للمطور)

تجهيز الوسائط مستقل عن تشغيل التطبيق؛ Python وFFmpeg غير مطلوبين لـNext.js أو Vercel. لإعادة التسجيل استخدم `node scripts/record-demo.mjs https://burhan-app-jade.vercel.app`؛ يتوقف السكربت إذا لم يظهر سؤال Gemini حي أو لم تجتز فحوص التقرير. يُحفظ الأصل محليًا في `deliverables/burhan-demo-original.webm`، خارج Git. لتحويله إلى MP4 سريع البدء: ثبّت `imageio-ffmpeg` في Python ثم شغّل `python scripts/prepare-demo.py` و`npm run check:demo`. راجع السؤال بصريًا قبل النشر؛ الفحوص لا تستبدل المراجعة المهنية البشرية.

## التوثيق الرسمي

- [Google GenAI SDK](https://ai.google.dev/gemini-api/docs/libraries)
- [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)
- [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) و[الحصص المجانية والتسعير](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite)
- [متغيرات Vercel](https://vercel.com/docs/environment-variables)
