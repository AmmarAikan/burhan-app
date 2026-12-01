# Batch 8 — حالة الاستئناف والتحقق

## تحديث إغلاق متطلبات PR #7 — 2026-12-01

استُؤنف من `80c500c`. عولج تنبيه cross-spawn بإصدار `7.1.0` محدد عبر override، مع تغيير سجل الحزمة وحده في lockfile ودون ترقية الحزم الأم. نجحت حالات Windows/MCP stdio الست، وأصبح `npm audit --omit=dev` صفر تنبيهات. نتائج التثبيت والبناء وCI والمعاينة وخطة النشر والرجوع موثقة في [BATCH8_RELEASE_READINESS.md](BATCH8_RELEASE_READINESS.md). الإشارة التالية إلى بقاء تنبيه cross-spawn تصف الحالة السابقة لهذا الإصلاح.

يمكن للمالك [سماع ملف Listening مباشرة](https://raw.githubusercontent.com/AmmarAikan/burhan-app/80c500c24fcd66987aabe81c5c2f07d1ef27fbc1/assets/english-four/listening-v2.mp3): طابقت بصمته الاستجابة الفعلية من Preview، دون نشر تسجيل متقدم. لم ينجز الوكيل المراجعة السمعية البشرية. Google OAuth للدفعة الثامنة لم يُختبر حيًا، وProduction القديم لا يدعم kind الجديد؛ لا حفظ حي لهذا النوع قبل الإصدار المتوافق. لا Firebase/IAM/Authorized Domains/Production أو PR #4 تغيرت.

## تحديث 2026-12-01 بعد عودة الرصيد

حُفظ Checkpoint أولًا ورُفع في `c79768bdb22a081329dcfdd96724614cf655f7c7` على `codex/batch8-professional-english`، مع جميع الملفات الـ43 والصوت والاختبارات. **لا دمج أو Production دون اعتماد منفصل.** النتائج الحالية أدناه؛ الحالة السابقة محفوظة في القسم التاريخي آخر الملف.

### إصلاح Speaking

- كان `addVoice` ينتظر ظهور مشغّل قديم باقٍ أثناء الاستبدال، فيعود قبل اكتمال الحفظ. ينتظر الآن إزالة معاينة المرشح؛ تحدث بعد كتابة IndexedDB وربط metadata. لم نزد timeout.
- أثبت الاختبار تغيّر UUID، ومطابقة SHA-256 لبصمة WAV البديل 660Hz، ومطابقة metadata والحجم للبصمة الفعلية للـBlob المقروء من IndexedDB. بقي المرجع نفسه بعد reload وبدأ تشغيل الملف المستعاد.
- كشف استكمال الدورة خلل CSS حقيقيًا: الحد الأدنى التلقائي لعناصر Grid يوسع الصفحة بسبب سطور diff الطويلة. ثُبت السبب في MCP، ثم أضيف `minmax(0, 1fr)` و`min-width: 0` لمساحة المهمة والتقرير فقط؛ تبقى الفروق قابلة للتمرير داخل منطقتها.
- تغير اختبار تنقل v1 ليتابع زر التجربة الجديدة ثم رابط المهمة القديمة؛ لم تتغير المهمة القديمة أو محاولاتها.

### الفحوص الحالية

| الفحص | النتيجة والأدلة |
| --- | --- |
| Vitest | نتيجة Checkpoint السابقة 106/106 في 13 ملفًا. لم يتغير منطق التقييم بعدها ولم تُعد محليًا بلا ضرورة. |
| TypeScript / Lint | آخر `tsc --noEmit` exit 0؛ lint المشروع exit 0 ثم lint نهائي للملفات اللاحقة exit 0 دون تحذيرات. |
| Build | Next 16.4.6 / Node 24.12.0 نجح بعد إصلاح CSS وتنظيف المشغّل؛ MP3 مدرج في tracing الخاص بالـAPI. |
| الدورة الكاملة | 2/2 Desktop وMobile: القراءة، البريدان، Listening خاطئ 1/3، رفض ملفات الصوت غير الصالحة ومعاينة MP3/M4A/WebM، WAV وحفظه واستبداله، التقرير وJSON، reload، axe، والحذف المحلي الصريح. |
| حماية المراحل وquota | Desktop ناجح سابقًا ولم يُعد. Mobile 2/2 لأول مرة؛ retry يحافظ على المراحل النصية. |
| حقن محتوى | 2/2 Desktop وMobile؛ `<img onerror>` و`<script>` نص في snapshot/report دون تنفيذ أو إنشاء صورة. |
| v1 والفيديو والحساب كزائر | 6 حالات نجحت أولًا، ثم نجح اختبار التنقل القديم وحده بعد تحديث مساره. 7 حالات نهائية ناجحة دون إعادة الست الناجحة. |
| MCP Desktop | Chrome 1440×1000؛ دورة فعلية Reading 3/3 وListening 3/3، تشغيل MP3 المحلي، تقرير وJSON وreload. |
| MCP Mobile | Chrome 390×844؛ دورة فعلية Reading 3/3 وListening 1/3، عرض التصحيح ثم تعديل البريد، تشغيل M4A المحلي، تقرير وJSON وreload. |
| Console / Network | لا أخطاء تطبيق في الدورتين المحليتين؛ تحذيرات CSS preload موثقة. Listening API 200 وBlob محلي 206؛ إلغاء Blob عند تنظيف المشغّل متوقع. لا رفع Speaking إلى API. |
| فحص الصفحات | الرئيسية وtracks والمحاكاة والويب والإنجليزية القديمة والبيانات وSOC وdemo: 200 وعناوين صحيحة على Desktop/Mobile ودون overflow في الجوال. لا ادعاء بإعادة كل اختبارات المسارات الأخرى. |
| تسريب Listening | النص canonical غير موجود في `.next/static` أو الصفحة المبكرة. الحراس المبكرون ناجحون؛ الاختبار غير مراقب والمستودع علني ولا يمنع التحايل التقني. |
| API Emulator | نجح حفظ النص/metadata والتقرير واستعادته، عزل UID ودور company-representative، رفض ownerUid وListening مزور وBase64/رابط الصوت وتجاوز الحجم، واستعادة `english` القديم دون تغيير. |
| Browser Emulator | 2/2 Desktop وMobile: حفظ بعد الموافقة، reload، تقرير سحابي وJSON بلا صوت، استعادة النص على جهاز جديد مع غياب الملف، استعادة v1، وحساب B على المتصفح نفسه لا يسمع ملف A حتى مع اختيار company-representative. [السجل](validation/batch8-checkpoint/emulator-browser.log). |

### المحاكي والصوت والخصوصية

- الاختبارات الجديدة في `tests/firebase/english-four.test.ts` و`tests/english-four-emulator.spec.ts`. CI الافتراضي يتضمنها. محليًا `FIREBASE_TEST_SCOPE=english-four` يختار هذه الدفعة، و`FIREBASE_TEST_SKIP_API=true` يتخطى API عند إعادة المتصفح فقط بعد نجاحه.
- انقطع تنزيل JAR أولًا قبل أي اختبار. نُزّل Firestore 1.22.0 من عنوانه الرسمي وتحقق الحجم وMD5 وSHA-256 من metadata الخاصة بالـCLI، ثم بدأ المحاكي بنجاح.
- Windows يحجز 3000 و3307؛ استُخدم 3107 دون تعديل النظام/الشبكة. تطبيق المحاكي 3205، Auth 9099، Firestore 8080، ومشروع `demo-burhan` الوهمي فقط.
- تعذر Google popup داخل المحاكي بسبب `apis.google.com/js/api.js` و`ERR_CONNECTION_TIMED_OUT`. لم يُعدّل التطبيق لمهلة خارجية. اختبار الحفظ يستخدم Firebase SDK الفعلي وهوية `example.test` على Auth Emulator وتخزين SDK المعتاد، ثم reload ليستعيد التطبيق الجلسة عبر API الحقيقي للمحاكي. fixture داخل الاختبار فقط، لا endpoint أو مفتاح أو مزود حي أو حقن tokens يدوي. **هذا ليس قبول Google OAuth الحقيقي.**
- MP3 الأصلي محفوظ دون إعادة توليد: 18.176327 ثانية / 218846 بايت، SHA-256 `36d9602895287551bec1d5b769f5e946ced38b7c86b08a0fa5e88a9bd80e62f8`. شُغّل في Chrome على المقاسين؛ لا مراجعة سمعية بشرية موثقة ولا اختبار Safari/هاتف فعلي. ملفات Speaking الاختبارية نغمات اصطناعية وليست تقييم لغة.
- Speaking في IndexedDB فقط؛ JSON والسحابة metadata محددة دون Blob/Base64/رابط عام. لا انتقال تلقائي بين UID أو جهاز. الفصل في مسار التطبيق وليس تشفيرًا ضد مالك الجهاز وأدواته.
- لم تتغير Firebase/IAM/rules/Storage/Blaze أو متغيرات Production. لم تُنشأ أو تُحذف هويات/محاولات حقيقية. بقي PR #4 مفتوحًا بالرأس `530f323caf40a16bbdbf9ad07280b7093d740719`.

### قيود قبل الإصدار الرسمي

- **تنبيه قائم قبل Batch 8:** `npm audit --omit=dev` أبلغ critical واحدًا في `cross-spawn@7.0.6`؛ الإصدار نفسه موجود في `origin/main`. [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) يخص مدخلات غير موثوقة عند تشغيل batch على Windows؛ لا يثبت استغلال التطبيق، ولا يؤثر على المنصات الأخرى وفق الناشر. لم ننفذ audit fix أو توسعة تحديث الحزم؛ يلزم حسمه قبل إصدار رسمي ولا يوصف فحص الأمان بأنه خالٍ من التنبيهات.
- لم تُجهز أسرار Firebase حية لمعاينة Batch 8 ولم يُختبر Google الحقيقي فيها. لا تحفظ kind الجديد في قاعدة الإنتاج من Preview قبل جاهزية كود Production لقراءته؛ قاعدة البيانات مشتركة والكود القديم قد يرفض kind غير معروف. جميع عمليات الحفظ هنا على المحاكي.
- قبول النطق البشري وSafari والجهاز الفعلي غير منجز، ولا تقييم آلي للنطق أو CEFR أو شهادة أو مشاركة مراجعين.
- حالة GitHub Actions وVercel Preview تُثبت في تقرير التسليم بعد رفع Commit النهائي؛ لا دمج أو نشر رسمي ضمن هذه المهمة.

لقطات MCP آمنة: [Desktop report](validation/batch8-checkpoint/desktop-report.png)، [Desktop Speaking](validation/batch8-checkpoint/desktop-speaking.png)، [Mobile report](validation/batch8-checkpoint/mobile-report.png)، [Mobile Speaking](validation/batch8-checkpoint/mobile-speaking.png). لا بريد شخصي أو بيانات اعتماد.

<details>
<summary>نقطة الإيقاف التاريخية — محفوظة للتتبع، وليست الحالة الحالية</summary>

# Batch 8 — Checkpoint / WIP (تاريخي)

حُفظت نقطة الاستئناف في 2026-12-01 بناءً على طلب المستخدم التوقف قبل نفاد الرصيد. **التنفيذ غير مكتمل القبول وغير جاهز للنشر. لا تدمج إلى main ولا تنشر Production.**

## الفرع وآخر خطوة فعلية

- الفرع: `codex/batch8-professional-english`، بدأ من أحدث `origin/main` عند `7904cdcd3a9da5649e8267a8742752e1f77edc54` (إصدار SOC).
- آخر خطوة ناجحة قبل الحفظ: فحص مباشر `tsc --noEmit` باستخدام **Node 24.12.0**، exit **0**، بعد مراجعة نتيجة اختبار المتصفح الجاري. لا أخطاء TypeScript معروفة في الحالة المحفوظة.
- انتهى اختبار Desktop على البناء المحسّن بـ**2 passed / 1 failed**. الفشل الحالي في بصمة التسجيل بعد الاستبدال، موثق أدناه. لم تُعد الاختبارات الناجحة بعد طلب التوقف.
- أُوقف سيرفر `next start` الذي أُنشئ لهذه المهمة على المنفذ 3000. لم تُشغّل محاكيات Firebase خلال Batch 8 حتى هذه النقطة.
- لا يوجد PR للدفعة الثامنة بعد. الهدف الحالي رفع Commit **WIP/Checkpoint** فقط. قد يؤدي Git integration إلى بناء Preview تلقائي؛ لا تعتبره مختبرًا أو جاهزًا.

## ما أُنجز في الكود

| الجزء | الحالة الحالية والأدلة |
| --- | --- |
| Reading | واجهة وإجابات مثبتة ودرجة مستقلة ومفتاح حتمي. اختبار Desktop أثبت رفض الإجابات الناقصة واحتساب 1/3 للإجابات المختلطة، والدورة التالية احتسبت 3/3. |
| Initial / Revised Writing | إعادة استخدام حقول البريد ومخططه ونظام snapshots المشترك؛ ثبات البريد الأول، فحوص جديدة، منع الاعتماد بعد تعديل يحتاج فحصًا جديدًا، ورفض البريد الناقص. انتقل اختبار Desktop فعليًا من البريدين إلى Speaking. صحة اللغة والمعنى ليست مقيمة آليًا. |
| Listening | MP3 حقيقي مولّد محليًا؛ endpoint يتحقق من تسلسل المراحل، ويعيد الصوت دون النص، ثم يعيد النص والمفتاح المصحح بعد الإجابات فقط. Desktop حمّل الصوت وبدأ تشغيله، واختبر نتيجتي 3/3 و1/3. الحماية المبكرة للـAPI نجحت؛ مراجعة تسريب الحزم والجوال والتحقق السمعي البشري لم يكتملوا. |
| Speaking | تنفيذ توقيع المحتوى/MIME والحجم والمدة وفك الصوت، معاينة، IndexedDB، الاستبدال، الحذف المحلي الصريح، وأخطاء التخزين. خطوات Desktop رفضت ملفًا مزيفًا و29 ثانية و61 ثانية وملفًا أكبر من 10MB وMIME مخالفًا؛ معاينة MP3/M4A/WebM بدأت التشغيل، وأول حفظ WAV نجح. اختبار فشل التخزين/إعادة المحاولة نجح دون تغيير المراحل النصية. **قبول Speaking الكامل غير مكتمل** بسبب فشل تحقق الاستبدال. |
| الحفظ المحلي | مفتاح v2 مستقل `burhan:assessment:english-four-skills:v2`؛ سجل الصوت منفصل في `burhan-private-speaking-v1` داخل IndexedDB. مفاتيح الإصدار القديم لم تُغيّر. الاستعادة الكاملة بعد reload وغياب الملف على جهاز آخر لم يصلا إلى تحقق ناجح بعد. |
| الحفظ السحابي | أضيف kind `english-four-skills` إلى codec والتقرير والخادم والتحقق؛ الصوت لا يرفع، والبيانات الوصفية فقط مسموحة. حد 180KB وعزل UID الخادمي كما هما. اختبارات codec للوحدات نجحت، لكن **لم تُنفذ اختبارات Emulator أو قبول حي/Preview للنوع الجديد**. |
| التقرير | واجهة موحدة وReading/Listening منفصلان والبريدان والفروق وSpeaking metadata وقسم Pending Human Review. بناؤه وJSON الخاص به اختُبرا في الوحدات؛ دورة المتصفح توقفت قبل تصدير التقرير النهائي وaxe والحذف/reload. لا تدّع نجاح هذه الخطوات بعد. |
| التوافق القديم | route `/tracks/english/tasks/customer-email` والنوع `english` ومفتاح v1 باقية. استُخرجت primitives البريد إلى `english-task/mail.ts` مع إعادة تصديرها دون تغيير سلوك مخطط v1. اختبارات الإنجليزية القديمة وcodec نجحت. استعادة سحابية للإصدار القديم بعد التغيير لم تُختبر بعد. |
| ربط الموقع | التجربة الجديدة `/tracks/english/tasks/four-skills` هي زر البدء في تفاصيل الإنجليزية؛ رابط واضح للمهمة القديمة داخل الجديدة. لا تغيير للفيديو أو تنفيذ المسارات الأخرى. فحوص الانحدار الكاملة لم تُشغّل بعد. |

## الفحوص الفعلية

- **TypeScript:** آخر فحص سريع في حالة الحفظ `node .../typescript/bin/tsc --noEmit` exit 0. فحص typecheck سابق نجح أيضًا. كان هناك خطأ نوع داخل بيانات اختبار سلبية، وصُحّح قبل الفحص الأخير.
- **Vitest:** آخر تشغيل كامل **106 tests passed / 13 files**؛ تشمل ثمانية اختبارات جديدة للانتقالات والدرجات والحماية وcodec وحراس الصوت. لا تكررها بلا تغيير يمسها.
- **Build:** بناء Next.js المحسّن نجح، مع المسار الجديد وendpoint و27 صفحة. سبق هذا البناء إضافة تنظيف صغيرة إلى AudioBlobPlayer (`pause/load` عند إزالة المصدر)؛ لم يُعد البناء بعد هذه الإضافة. TypeScript الأخير يشملها.
- **Lint:** آخر تشغيل exit 0 مع تحذيرين unused imports. أزيل الاستيرادان ولم يُعد lint بعد ذلك. لا تصفه بأنه تحقق أخير خالٍ من التحذيرات.
- **آخر Playwright Desktop على البناء المحسّن:** اختبار الحماية المبكرة/البريد الناقص/الفحص القديم **نجح**؛ اختبار فشل التخزين وإعادة المحاولة **نجح**؛ اختبار الدورة الكاملة **فشل** في استبدال الصوت. [السجل الفعلي](validation/batch8-checkpoint/four-browser.log).
- **أول تشغيل على dev:** ثلاث حالات فشلت أثناء إعادة تحميل/تجميع متكرر ثم توقف السيرفر؛ لا تعتمد عليه كقبول. جرى الانتقال إلى بناء محسّن مستقر؛ النتيجة الأخيرة أعلاه هي المرجع.
- **Playwright MCP للدفعة الثامنة:** لم يُستخدم بعد. لا توجد لقطات قبول MCP جديدة لهذه الدفعة؛ error-context الآلي ليس لقطة MCP.
- **Mobile / Emulator / Preview / Google للدفعة الثامنة:** لم تُنفذ بعد.
- فحص الأسرار قبل الحفظ يُنفذ كحماية للـCommit فقط؛ لا يعادل اختبارات المنتج أو تدقيقًا أمنيًا شاملًا.

## الفشل المفتوح — أول خطوة عند الاستئناف

`tests/english-four.spec.ts`، اختبار `four skills: complete, wrong listening, validate/replace/delete local audio, reload and JSON`:

بعد `await addVoice(page, 660)` بقيت بصمة SHA-256 التي قرأها الاختبار مساوية للأولى. [Error context محفوظ](validation/batch8-checkpoint/replacement-error-context.md).

**فرضية غير محسومة:** المساعد `addVoice` في `tests/english-four-ui.ts` ينتظر ظهور مشغل الصوت المخزّن. عند الاستبدال يكون المشغل السابق ظاهرًا أصلًا، فقد يعود المساعد قبل انتهاء كتابة IndexedDB وتحديث metadata. لا تفترض أن المنتج معطّل أو أن المشكلة مجرد اختبار دون التحقق.

1. راجع انتظار `addVoice`، ورسالة الحفظ، و`recording.tsx` / `putRecording`. انتظر تغير `speaking.id` أو SHA-256 إلى الملف الجديد أو اختفاء preview بعد اكتمال الحفظ، بدل انتظار المشغل القديم وحده.
2. إن كان الخلل في الاختبار فقط، أصلح انتظاره. إن كان الاستبدال الفعلي يفشل، أصلح المسار داخل النطاق مع حفظ التسجيل السابق والمراحل المثبتة.
3. ابنِ الحالة الأحدث مرة واحدة لأن تنظيف AudioBlobPlayer لم يدخل البناء السابق، وشغّل **الاختبار الفاشل وحده أولًا**؛ لا تعِد مجموعات ناجحة لمجرد الاستئناف.
4. أكمل ما لم يصل إليه الاختبار: JSON النهائي، reload مع الصوت، الحذف المحلي الصريح، accessibility، ثم Mobile.
5. أضف اختبارات Emulator للنوع الجديد: حفظ/استعادة النص والتقرير بلا بيانات صوتية، UID آخر، رفض درجات Listening المزورة، واستعادة v1. وأثبت أن الحساب B لا يسمع ملف A المحلي وأن اختيار company-representative لا يمنح وصولًا. اختبر جهازًا جديدًا يعيد النص دون الملف.
6. نفذ دورة Playwright MCP Desktop وMobile مع Console/Network ولقطات آمنة. افحص عدم تسريب نص Listening/مفتاحه في HTML والحزم/الطلبات قبل المرحلة؛ endpoint المبكر اختُبر بالفعل لكن مراجعة الحزم لم تتم.
7. أكمل فحوص الانحدار المناسبة للواجهات والحسابات والفيديو، ثم Commit صالح وPR مستقل وPreview في مشروع burhan-app الحالي. لا دمج ولا Production دون الموافقة النهائية.

أوامر Node الصحيحة في PowerShell (لا تستخدم npm.cmd وحده؛ قد يختار Node 20 الموجود بالنظام):

```powershell
$env:PATH='C:/Users/ZBOOK/.codex/tools/burhan-node24/node_modules/node/bin;'+$env:PATH
& 'C:/Users/ZBOOK/.codex/tools/burhan-node24/node_modules/node/bin/node.exe' node_modules/next/dist/bin/next build
& 'C:/Users/ZBOOK/.codex/tools/burhan-node24/node_modules/node/bin/node.exe' node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3000
# من terminal آخر بعد جاهزية السيرفر:
& 'C:/Users/ZBOOK/.codex/tools/burhan-node24/node_modules/node/bin/node.exe' node_modules/@playwright/test/cli.js test tests/english-four.spec.ts --project=desktop -g 'complete, wrong listening'
```

لا تشغّل typegen أو تعدّل node_modules أثناء اختبار dev؛ التشغيل السابق شهد reloading متكررًا. ملفات الصوت الاختبارية هي نغمات اصطناعية، وليست تقييمًا للغة متحدث.

## ملف Listening ومصدره

- أُنتج `assets/english-four/listening-v2.mp3` بنجاح: **18.176327 ثانية، 218846 بايت، mono، 44100 Hz، 96 kbit/s**.
- SHA-256: `36d9602895287551bec1d5b769f5e946ced38b7c86b08a0fa5e88a9bd80e62f8`.
- FFmpeg: mean volume -18.1 dB، max -1.5 dB؛ ليس ملفًا صامتًا. بدأ تشغيله في اختبارات Chrome Desktop الفعلية. لم ننجز مراجعة سمعية بشرية للنطق أو اختبار الجوال.
- Piper TTS 1.8.0 مع `en_US-ljspeech-medium`، نموذج مدرب من الصفر على LJ Speech (public domain)، دون خدمة مدفوعة. [تفاصيل المصدر والترخيص والتوليد](../assets/english-four/README.md).
- النص الأصلي محفوظ في `assets/english-four/listening-source.txt`. سكربت التوليد `scripts/generate-english-listening.py` ينطق RW-2048 كحروف وأرقام منفصلة؛ لا تغير دلالي للمحتوى.
- بيئة التوليد المحلية خارج المستودع: `C:/Users/ZBOOK/.codex/tools/burhan-piper/`، وملفات النموذج في `models/`. لا تحذفها؛ ليست ضمن Git (نموذج ~63.5MB وبيئة Python).
- الخام والملفات الوسيطة في `deliverables/batch8-english/`، دون تغيير التسجيلات الأصلية للمستخدم. MP3 النهائي والنص والمولّد والfixtures الصغيرات تُحفظ في Commit.

## الخصوصية وحدود التحقق

- الصوت الشخصي Blob في IndexedDB؛ JSON يقبل metadata محددة فقط، دون اسم الملف أو Base64 أو روابط صوتية. المرجع UUID ليس رابطًا عامًا.
- المفتاح المحلي مفصول بين الزائر وكل UID، ولا يوجد fallback من حساب إلى آخر أو من الحساب إلى الزائر. هذه حماية مسار التطبيق وليست عزلًا تشفيريًا ضد شخص يملك أدوات المتصفح/الجهاز نفسه. إثبات الفصل عبر تبديل حسابين في المتصفح ما زال مطلوبًا.
- الدور company-representative لا يمنح صلاحية. لا زر مشاركة أو نظام مراجعين عامل. التوسع المستقبلي يحتاج هوية مراجع خادمية وموافقة مرشح ونظام صوت خاص؛ لم يُنفذ أو يُنشر شيء من ذلك.
- API الاستماع يتحقق من prefix المراحل ونتائجها؛ المصدر والمهمة غير مراقبين ويمكن للمتمكن تقنيًا اصطناع بيانات محلية أو فحص المستودع والصوت. لا ادعاء لاختبار محمي أو نتائج أصلية موثقة.
- لم تتغير IAM أو قواعد Firestore/Storage أو الفوترة أو متغيرات Production أو Firebase. لم تُنشأ هويات حية أو تُحذف حسابات/محاولات. PR #4 لم يُمس. لم تُجهز Firebase Preview لهذا الفرع أو تختبر؛ لا تفترض نقل متغيرات PR #6 إليه أو إصدار مفتاح جديد دون تفويض.

## الملفات المحفوظة والملاحظات التشغيلية

- `src/lib/english-four/`: الحالة، المفاتيح والنتائج، خادم Listening، تخزين الصوت وحراسه، store، واختبارات الوحدة.
- `src/components/english-four/`: workspace، محرر البريد، المشغل، إدارة التسجيل، التقرير وCSS.
- `src/app/tracks/english/tasks/four-skills/page.tsx` و`src/app/api/english-four-skills/listening/route.ts`.
- `english-task/mail.ts` extraction مع إعادة تصدير v1 من `task.ts`؛ `cloud/profile.ts` extraction لتجنب استيراد codec/التقارير كاملة في مزود المصادقة العام.
- ربط `cloud/codec.ts` و`cloud/server.ts` و`account/saved-report.tsx`، وتعميم نوع local-store دون تغيير مخطط المحاولة المشترك.
- `tracks.ts` وصف الإنجليزية وزر البدء في `tracks/[id]/page.tsx`، و`next.config.ts` لتضمين MP3 في tracing الخاص بالـAPI.
- `music-metadata@11.16.1` في package/lock، وfixtures ومساعدات واختبارات Playwright الجديدة.
- npm install الأول استخدم npm.cmd النظامي وأبلغ engine warnings لـNode 20 و15 moderate vulnerabilities غير مدققة في نطاق هذه الجلسة. الفحوص الفعلية استُخدمت لها Node 24.12.0 صراحةً. لا تنفذ audit fix/force خارج نطاق المهمة.
- [قائمة الملفات قبل Commit](validation/batch8-checkpoint/files.txt)، [ملخص النتائج الملحوظة](validation/batch8-checkpoint/results.json)، [سجل البناء](validation/batch8-checkpoint/build.log).
- الملفات الوسيطة والبيئات والنموذج والسجلات المحلية تبقى في المسارات المتجاهلة المذكورة؛ أُدرجت نسخ من سجلات البناء/الاختبار والخطأ في الوثائق. لا أسرار أو ملفات .env في Commit.

</details>
