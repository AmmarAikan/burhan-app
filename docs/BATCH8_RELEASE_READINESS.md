# Batch 8 / PR #7 — إغلاق متطلبات الإصدار

التاريخ: 2026-12-01. الاستئناف من `80c500c24fcd66987aabe81c5c2f07d1ef27fbc1` على `codex/batch8-professional-english`. هذه مراجعة وإصلاح قبل الإصدار، وليست موافقة دمج أو Production.

## تحديث الاعتمادية

`npm ls cross-spawn --all` و`npm explain cross-spawn` أثبتا نسخة واحدة deduplicated من `7.0.6`، عبر:

| المسار المباشر للحزمة | النطاق المطلوب |
| --- | --- |
| `@google/genai → @modelcontextprotocol/sdk@1.32.2` | `^7.0.5` |
| `eslint@9.39.5` | `^7.0.6` |
| `firebase-tools@15.37.0` | `^7.0.5` |
| `firebase-tools → cross-env@7.0.3` | `^7.0.1` |
| `firebase-tools → glob → foreground-child@3.3.1` | `^7.0.6` |

أضيف override محدد `cross-spawn: 7.1.0`. جميع النطاقات السابقة تقبله. لم تُرقَّ الحزم الأم أو grpc override أو Next أو Firebase SDK أو music-metadata. في lockfile تغيرت فقط version/resolved/integrity لسجل cross-spawn. استُبعد توسع metadata لست حزم WASM اختيارية مضمّنة، لأنه غير متعلق بالإصلاح؛ `npm ci` هو فحص اتساق lock النهائي. لا `npm audit fix --force`.

مصدر الإصلاح: [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)، [ملاحظات الناشر للإصدار 7.1.0](https://github.com/moxystudio/node-cross-spawn/releases/tag/v7.1.0). الإصلاح يغيّر escaping عند تشغيل batch على Windows، ويرفض newline في وسائطه. لم ننفذ أوامر اختبار على أنظمة خارجية.

اختبار الاعتمادية الجديد `npm run check:spawn` يتحقق من الوسائط الحرفية في sync/async، وbatch خارج `.bin` دون تنفيذ أمر إضافي، ورفض newline، وMCP SDK stdio فعلي مع child محلي فقط. ينشئ علامة نصية غير ضارة في temp عند وجود خلل، ويتحقق من عدم إنشائها؛ لا shell خارجي أو بيانات حقيقية. اختبارات Windows تعمل محليًا؛ CI Linux يعلن تخطي الحالات الخاصة بـcmd.exe بدل ادعاء اختبار Windows.

## نتائج الفحوص في هذه الجولة

نتائج هذه الجولة باستخدام Node 24.12.0؛ لا تُستنتج من فحوص الجولة السابقة:

| الفحص | النتيجة |
| --- | --- |
| `npm ci --no-audit --no-fund` | اكتمل التثبيت المحلي وأضيفت 1085 حزمة. تحذيرات deprecated وcleanup EPERM لمسارات داخل node_modules موثقة؛ لم يُحذف أي ملف مشروع لمعالجتها. يؤكد CI التثبيت في checkout نظيف. |
| `npm ls cross-spawn --all` | exit 0؛ جميع المسارات الخمسة على 7.1.0، دون نسخة 7.0.6 أو unmet/invalid. |
| `npm audit --omit=dev --json` | exit 0؛ info/low/moderate/high/critical كلها 0. هذا حكم على نطاق omit=dev، وليس ادعاء بانعدام كل مخاطر المشروع. |
| `npm run check:spawn` | 6 passed، 0 failed، 0 skipped على Windows؛ الوسائط sync/async، وbatch خارج .bin، وnewline، وMCP stdio. |
| `npm run lint` | exit 0، دون تشخيص. |
| `npm run typecheck` | exit 0، typegen وTypeScript. |
| `npm run build` | exit 0؛ المسارات القديمة والجديدة موجودة. |
| فحص الأسرار | exit 0؛ scannedFiles=309، failures=[] قبل حفظ الأدلة. |

أدلة هذه الجولة في `docs/validation/batch8-release/`؛ لا يُستبدل سجل الفحص السابق الذي أبلغ عن التنبيه قبل الإصلاح.

- لم يُعد تشغيل دورات SOC والمهارات الأربع الناجحة محليًا لمجرد استئناف العمل. CI المعتاد يعمل تلقائيًا عند رفع التحديث.

## Listening: التشغيل والمراجعة البشرية

- تحقق Playwright MCP من معاينة `80c500c`: API status 200، `audio/mpeg`، `Cache-Control: no-store`، 218846 بايت، decoded duration **18.176327 ثانية**، `paused=false` و`readyState=4`.
- SHA-256 للاستجابة الفعلية: `36d9602895287551bec1d5b769f5e946ced38b7c86b08a0fa5e88a9bd80e62f8`، مطابق للملف المحلي ولنسخة GitHub المباشرة التي نُزلت وفُحصت.
- [سماع/تنزيل ملف TTS المطابق مباشرة](https://raw.githubusercontent.com/AmmarAikan/burhan-app/80c500c24fcd66987aabe81c5c2f07d1ef27fbc1/assets/english-four/listening-v2.mp3). هذا مقطع سيناريو اصطناعي موجود مسبقًا في المستودع؛ ليس تسجيل Speaking شخصيًا أو ملفًا مستخرجًا من حساب.
- يمكن أيضًا فتح ملف المستودع المحلي `assets/english-four/listening-v2.mp3` في مشغل الجهاز. لا يحتاج المالك حساب Google في بُرهان لسماعه من الرابط المباشر.
- داخل واجهة المعاينة: القراءة ثم تثبيت البريد الأول ثم «تحميل مقطع الاستماع»؛ API يبقى محكومًا بتسلسل المراحل. لم يُنشأ مسار عام جديد يتجاوز حراسه.
- **مراجعة وضوح النطق بشرية ومطلوبة من المالك، ولم ينفذها الوكيل بدلًا منه.** راجع خصوصًا RW-2048 وDecember 3 وDecember 7 وfull refund والسرعة. المصدر والإنتاج موثقان في `assets/english-four/README.md`.

## خصوصية Speaking والتوافق

- أعيدت مراجعة `audio.ts` و`recording.tsx`: الملف Blob يُكتب عبر `putRecording` إلى IndexedDB `burhan-private-speaking-v1/recordings`؛ المفتاح guest أو UID + attempt ID + recording UUID. لا fetch أو upload في مسار حفظ التسجيل.
- `recordingSchema` strict يسمح بمعرف UUID والمدة والحجم والصيغة وMIME والبصمة ووقت الحفظ وحالتي local-only/pending فقط. `fourAttemptSchema` وcodec يرفضان حقولًا إضافية، وحد المحاولة النصية 180KB. لا Blob أو Base64 أو اسم ملف شخصي أو URL عام ضمن التقرير أو طلب حفظ الحساب.
- الخادم يتحقق من ID token ويختار مسار Firestore من UID المصادق؛ دور company-representative مجرد تفضيل. أدلة الجولة السابقة للمحاكي أثبتت عزل UID، ورفض audioBase64/publicUrl، وغياب الملف على جهاز جديد، ومنع الحساب B من تشغيل ملف A في المتصفح نفسه. لم تتغير هذه المسارات في تحديث الاعتمادية، ولم تُكتب بيانات حية لإعادة اختبارها.
- حفظ محلي في المتصفح ليس مشاركة سحابية ولا عزلًا تشفيريًا ضد مالك الجهاز وأدواته. JSON يحمل metadata فقط، وليس رابط وصول للصوت.
- **Google OAuth للدفعة الثامنة لم يُختبر حيًا.** قبول المحاكي استخدم Firebase SDK على Auth Emulator بعد تعطل loader Google الخارجي؛ ليس بديلًا عن قبول Google الحقيقي.
- **Production عند `7904cdc` لا يعرف kind `english-four-skills`.** لا تحفظ هذا النوع من Preview في `burhan-skills` المشتركة قبل نشر كود يدعم قراءته. لا يُختبر الحفظ الحي في هذه الجولة، ولا تُجهز مفاتيح Firebase أو Authorized Domains.

## خطة نشر لاحقة — تتطلب موافقة منفصلة

1. يعتمد المالك نطق Listening، ويراجع قيود الجهاز الفعلي/Safari، ثم يوافق صراحةً على رأس PR #7 النهائي بعد نجاح CI وPreview. تبقى PR #4 مستقلة.
2. تحقق قراءة فقط من متغيرات Production الحالية المطلوبة للحساب وGemini ومن تطابق النطاق الرسمي؛ لا تغيير لها افتراضيًا. لا نوع جديد يُكتب في Firestore من Preview قبل النشر.
3. بعد الموافقة فقط: Merge Commit إلى main في المستودع الحالي، ثم انتظار Production في مشروع Vercel `burhan-app` نفسه. تحقق أن الإصدار الرسمي يدعم النوعين `english` و`english-four-skills` قبل أي حفظ جديد.
4. على الموقع الرسمي، يكمل المالك Google يدويًا **بحساب اختبار منفصل موجود ومصرح به**؛ لا حساب شخصي ولا هوية جديدة تلقائيًا. تحقق الملف، ثم أنشئ محاولة اصطناعية مميزة باسم الاختبار فقط، وراجع النقل ووافق على حفظها.
5. تحقق من reload والتقرير وJSON واستعادة النص في جلسة/جهاز نظيف للحساب الاختباري نفسه، مع غياب Speaking على الجهاز الجديد وبقاء الملف في IndexedDB على جهازه الأصلي. افحص عدم حمل طلبات الحفظ أو JSON للصوت. تحقق من بقاء محاولة v1 المصرح بها قابلة للقراءة دون تعديلها. لا حذف لمحاولات أو حسابات؛ تبقى بيانات الاختبار تحت حساب الاختبار.
6. فحص قصير للمسارات الخمسة والفيديو وConsole/Network، ثم تقرير القبول الرسمي. إذا تعذر Google أو الحفظ، توقف وبلّغ بنتيجة غير مكتملة؛ لا تغيّر IAM/rules/auth domains أو تنشئ مفتاحًا تلقائيًا.

### فشل النشر والرجوع

- قبل وجود أي حفظ من النوع الجديد يمكن إبقاء آخر Production مستقر دون ترحيل/حذف بيانات.
- بعد حفظ النوع الجديد لا ترجع إلى `7904cdc` أو أي كود يرفضه: قد تتعطل قوائم المحاولات للحساب الذي يحويه. احتفظ بـcodec متوافق وفضّل إصلاحًا أماميًا؛ أي آلية حجب مؤقتة للكتابة أو رجوع متوافق تحتاج تجهيزًا واختبارًا واعتمادًا منفصلًا، ولا نفترض وجود مفتاح تشغيل لم يُنفذ.
- لا إزالة سجلات أو تغيير قواعد Firebase أو IAM أو حذف بيانات لمعالجة فشل تطبيق.

## حدود التغيير الخارجي

فرع PR #7 فقط. لا main/Production أو Firebase/IAM/Authorized Domains أو أسرار/فوترة أو PR #4 أو بيانات المستخدمين الفعليين تغيرت. نتائج CI ورابط Preview النهائي تُثبت في وصف PR وتقرير التسليم بعد رفع Commit، دون إعادة بناء Production.
