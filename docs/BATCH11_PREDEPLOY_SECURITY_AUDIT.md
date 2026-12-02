# Batch 11 — فحص ما قبل النشر وحصر الإصدارات القديمة

تاريخ الفحص: 2026-12-02، Asia/Riyadh. بداية لقطة Vercel: 02/12/2026, 11:09:21؛ نهاية مجسات HTTP: 02/12/2026, 11:18:01.

المستودع AmmarAikan/burhan-app؛ المشروع الوحيد المفحوص burhan-app (prj_EiylkXbHRoIqFaP3YgldEbmiVR7x)؛ فرع التوثيق codex/batch11-account-deletion-integration؛ PR #10. رأس الكود المفحوص 9d6a0dac23d95c1c41b29d884ff6b64a20933ee1. main بقي b7c7d99138ef8a2210932d6c9c8a7cb815499392 وPR #4 بقي مفتوحًا عند 530f323caf40a16bbdbf9ad07280b7093d740719.

## القرار

**الاختبار الحي والحذف الحي محظوران الآن.** لم يثبت عزل جميع الإصدارات القديمة، ولا توجد قاعدة مستقلة لحجب كتاباتها. توجد 13 نسخة بلا Write Fence اجتازت تهيئة Admin، وثلاث نسخ حذف قديمة اجتازت التهيئة ولا تعرف مفتاح التعطيل الجديد، وإصدار حساب قديم بقي وصوله الداخلي غير محسوم.

**نشر الإصدار المتوافق والحذف معطّل صالح كمرحلة تحصين مشروطة، وليس اعتمادًا لإطلاق الحذف أو ضمانًا مطلقًا لكل المنظومة.** الكود لا يجري حذفًا تلقائيًا ولا يهاجر البيانات، ويضيف حاجزًا لكل كاتب حساب. يشترط إذن نشر مستقل، تثبيت false صراحة قبل البناء والتحقق منه بعده، وفحص حالة السجلات قبل النشر وقبول Google والحفظ والاستعادة والمسارات السبعة بعده. إذا تعذر إثبات التعطيل أو التوافق تتوقف المرحلة. نشره وحده لا يعطّل واجهات PR #4 القديمة أو يزيل صلاحية نسخ قديمة تحت روابط أخرى. لا يجوز بدء تجربة حذف حتى يُختبر حجب تلك النسخ بصورة مستقلة.

## النطاق وطريقة القراءة الآمنة

- قائمة Deployments أعادت **52 سجلًا، كلها READY، بلا صفحة تالية**؛ تتبع **48 Commit**. جرى فحص مصدر كل Commit محليًا بعد fetch من origin، ولم يُشغّل كود قديم. استعلام مشاريع الفريق المرتبطة بالمستودع أعاد مشروع burhan-app واحدًا. هذا حصر لهذا المشروع/الاتصال في لحظة الفحص؛ لا يدّعي نفي نسخ خارج الفريق أو إعادة استخدام بيانات اعتماد في خدمات خارجية.
- استعلام مشاريع الفريق دون مرشح مستودع أعاد مشروعًا واحدًا أيضًا، هو burhan-app، ولا توجد صفحة تالية. لم يُعثر على مشروع Vercel ثانٍ في الفريق المفحوص؛ لا يعمم ذلك على فرق أو خدمات خارج نطاق الاتصال.
- قائمة Aliases الحالية أعادت **14 Alias** بلا صفحة تالية. لم نعتمد حقل alias التاريخي في تفاصيل Deployment لإثبات الربط الحالي؛ استُخدمت خدمة aliases الحالية. المجموع **66 Host**.
- نُفذ **191 مجس API صريحًا بـGET فقط**: attempts بلا Firebase Authorization من سياق مجهول ومن جلسة Vercel، ثم سلسلة غير صالحة ليست JWT للتحقق من حارس التهيئة، وقراءة deletion status عند وجود المسار. جرت متابعة SSO المسموح من جلسة المالك عبر مستند API للقراءة، لا عبر dashboard. مجسات SSO وملفات الصفحة GET إضافية ليست ضمن 191.
- صفحات الفحص المؤقتة ترفض أي طريقة غير GET/HEAD/OPTIONS وأي طلب إلى profile. لم تطلب الشبكة أي طلب محجوب من هذه الأنواع (العداد صفر). **لم يُستدع GET profile، أو Google Firebase sign-in، أو API كتابة/حذف**. لم تستخدم جلسة Google الشخصية للفحص، ولم تُستخرج Cookies أو Tokens أو كلمات مرور أو بيانات مستخدمين. لم تُنشأ روابط تجاوز حماية أو تُقرأ قيم البيئة الحساسة أو تُفك تشفيرها.
- كشف البيئة عبر Vercel كان decrypt=false؛ حُفظت أسماء المتغيرات ونوعها ونطاقها فقط. إعداد Production يضم متغيرات Firebase السبعة؛ Preview الحالي يخصصها لفرعي PR #4 وSOC فقط، وليس Batch 11. لا يظهر مفتاح تفعيل الحذف ضمن أسماء المتغيرات الحالية. لا يثبت ذلك لقطة كل Deployment التاريخية أو صحة مفاتيحه أو مشروع credential الفعلي.
- سجل 401 JSON بعد السلسلة غير الصالحة يعني أن adminServices تجاوز حارس الإعداد وتهيئة الشهادة ثم رفض الهوية؛ **ليس إثباتًا لصحة المفتاح مع Firebase أو IAM أو نجاح كتابة**. سجل 503 configuration يعني أن الكود يفشل مغلقًا في الإعداد الحالي. لا نساوي 302 من Vercel بحماية Write Fence ولا 401 من التطبيق بحجب كاتب يملك هوية صحيحة.
- لم تُعد اختبارات CI أو المحاكي الناجحة. CI على رأس الكود 9d6a0da ناجح بمهمتي check وfirebase؛ التغييرات الجديدة وثائق وأدلة فقط. لم يُغيَّر Firebase/IAM/Rules أو إعداد Vercel أو حماية Deployment، ولم يُدمج PR أو يُنشر Production.
- ربط المصدر هو Commit الذي تصفه metadata الخاصة بـVercel، ويشمل نشر Git وإعادة نشر وحقول source غير متاحة في بعض السجلات؛ لم نقارن حزمة كل Function المنشورة بتجزئة مستقلة. hashes المرفقة للمصدر وليست إثبات تطابق binary لكل runtime.

## ملخص النتائج

| التصنيف | Deployments | الدلالة |
| --- | ---: | --- |
| بلا Fence | 28 | 13 تهيئة Admin ناجحة، 14 configuration، وواحد غير محسوم |
| Fence قديم — PR #4 | 4 | 3 تهيئة ناجحة وواحد configuration؛ لا يوجد مفتاح تعطيل Batch 11 |
| Fence متوافق — Batch 11 | 5 | جميعها configuration حاليًا؛ لا تهيئة Firebase في Preview |
| تسبق نظام الحسابات | 15 | لا API حساب في المصدر، و404 بعد عبور الحماية |

المجهول يُحوّل إلى Vercel في 63 Host؛ ثلاثة أسماء Production الحالية تصل إلى حارس التطبيق مباشرة (401 JSON). جلسة Vercel وصلت إلى الحارس في 47 Host وإلى 404 في 18، وبقي Host واحد عند SSO. **65/66 قابلًا للوصول داخليًا لا يعني إمكانية قراءة بيانات دون هوية Firebase**؛ كل فحوص الحارس انتهت دون بيانات حساب.

## جدول Deployments الكامل

العمود A طلب attempts مجهول، وV الطلب نفسه بعد جلسة Vercel، وX رمز الحالة مع السلسلة غير الصالحة. تظهر نسخة المصدر الفعلية والتهيئة المرصودة لكل رابط فريد؛ الحالة تشمل القراءة/الاستدلال، وليس اختبار كتابة.

| Deployment ID | Host | Commit / الفرع | Target | Write Fence | A / V / X | حالة الكتابة والمخاطر |
| --- | --- | --- | --- | --- | --- | --- |
| dpl_5Y2Goy6kPL25x24V4WVsxNdfeBk9 | burhan-n2ho1el0g-ammar-aikan.vercel.app | [9d6a0da](https://github.com/AmmarAikan/burhan-app/commit/9d6a0dac23d95c1c41b29d884ff6b64a20933ee1) · codex/batch11-account-deletion-integration | preview | موجود + تعطيل افتراضي | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_8bJZ9iBjV6Q9gA4VmxQPKTTSNB7j | burhan-n1xyzuoqe-ammar-aikan.vercel.app | [c2d015f](https://github.com/AmmarAikan/burhan-app/commit/c2d015fa063f18bf2449b75ecb92f2f9b39f2523) · codex/batch11-account-deletion-integration | preview | موجود + تعطيل افتراضي | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_BwahiYSAvxUFRz4J6JbvY1u2DbvV | burhan-g93yz3ldy-ammar-aikan.vercel.app | [4b9ebdd](https://github.com/AmmarAikan/burhan-app/commit/4b9ebddb357b3e3d330c433bef5f9b1873f07039) · codex/batch11-account-deletion-integration | preview | موجود + تعطيل افتراضي | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_C9GpRrohfRD4xPEPFyCZySPJCTmd | burhan-bi0kv37td-ammar-aikan.vercel.app | [207f7ad](https://github.com/AmmarAikan/burhan-app/commit/207f7ade24106a7225bc52b6d19b2ef59c9c4d3d) · codex/batch11-account-deletion-integration | preview | موجود + تعطيل افتراضي | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_Cy19o5r4aPf817MxnfCMLf69Nbnb | burhan-7jhbr78t6-ammar-aikan.vercel.app | [b5b438c](https://github.com/AmmarAikan/burhan-app/commit/b5b438cd0406d9f98fd008879b6076e19309e52c) · codex/batch11-account-deletion-integration | preview | موجود + تعطيل افتراضي | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_4UxHu356X6PiqPKskzuzV1mUg5Dw | burhan-leww947pm-ammar-aikan.vercel.app | [b7c7d99](https://github.com/AmmarAikan/burhan-app/commit/b7c7d99138ef8a2210932d6c9c8a7cb815499392) · main | production | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_EJ8qecGf4iPkYtTxSTZSEv8ZYLKQ | burhan-obth313c5-ammar-aikan.vercel.app | [bf9a1f2](https://github.com/AmmarAikan/burhan-app/commit/bf9a1f2ead038137c804118f70f885dafcbed6a8) · codex/batch10-project-management | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_EF7wxBnDSP6Qo8cfzPsHrsF5nfaD | burhan-9d2q58r2v-ammar-aikan.vercel.app | [130395b](https://github.com/AmmarAikan/burhan-app/commit/130395b02e3c8f436efda30607777c8fdd6ad1d9) · codex/batch10-project-management | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_BtJraPJxwVvqbJubLzyEN8UBK3iz | burhan-pqddhlq1n-ammar-aikan.vercel.app | [5a01118](https://github.com/AmmarAikan/burhan-app/commit/5a01118b0131dd2ef16c0c4caba9778b9d8172bc) · codex/batch10-project-management | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_3BJrP9rWhfKE689F6KZcYTFry1jD | burhan-qjcl7utla-ammar-aikan.vercel.app | [fc6a175](https://github.com/AmmarAikan/burhan-app/commit/fc6a175111cc4435342cf5302ac1a2c67f6cf7af) · main | production | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_4TbL2pm4WYdNSC4LYvCq3nCJ8ijw | burhan-o044i4hzj-ammar-aikan.vercel.app | [59bdb30](https://github.com/AmmarAikan/burhan-app/commit/59bdb308a2f6c5690ff6313799e6e5ce582d06e9) · codex/batch9-uiux-assessment | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_AWoYVyCvvKUAh7ktpthYdNLVnwkj | burhan-fcczpl57r-ammar-aikan.vercel.app | [0a1c00a](https://github.com/AmmarAikan/burhan-app/commit/0a1c00a3c0a80a879fbf6f0113a7097b38a32d0b) · codex/batch9-uiux-assessment | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_hRSM9G36ph12r9ntb4xy7dZvYmTa | burhan-qejcoocnw-ammar-aikan.vercel.app | [03e9a35](https://github.com/AmmarAikan/burhan-app/commit/03e9a35076154e0ece561ea17c67490dfcc8b56f) · codex/batch9-uiux-assessment | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_9XsJwosJYxizMKyypy1yPnjvAKhZ | burhan-qnewpsxvu-ammar-aikan.vercel.app | [9b7d4a5](https://github.com/AmmarAikan/burhan-app/commit/9b7d4a58c6e112a20b530b8050b727d2d7f0f7af) · main | production | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_3SanZKD2gvbcRbm9ZExWnTvv8jtv | burhan-657g85fnb-ammar-aikan.vercel.app | [e762ab0](https://github.com/AmmarAikan/burhan-app/commit/e762ab0de76052edd7370197a68225615d40d7b9) · codex/batch8-professional-english | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_ACv5eT6iHTbJnLtdDHC1Kvv2Q5ob | burhan-jb438rsfr-ammar-aikan.vercel.app | [80c500c](https://github.com/AmmarAikan/burhan-app/commit/80c500c24fcd66987aabe81c5c2f07d1ef27fbc1) · codex/batch8-professional-english | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_A7dsyMF7GeEj9msSZEVWuKGs4Uq5 | burhan-a2mjz693d-ammar-aikan.vercel.app | [472ea6d](https://github.com/AmmarAikan/burhan-app/commit/472ea6d39c4f93267cf30fbe376c0e4c045c2acf) · codex/batch8-professional-english | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_3XVEV2ZBA2z6PLyqamnRNtESSeBe | burhan-4ar3vwfya-ammar-aikan.vercel.app | [c79768b](https://github.com/AmmarAikan/burhan-app/commit/c79768bdb22a081329dcfdd96724614cf655f7c7) · codex/batch8-professional-english | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_7XTec3JMEowxTXWcyC93dhfefZy2 | burhan-gdz0tor0i-ammar-aikan.vercel.app | [7904cdc](https://github.com/AmmarAikan/burhan-app/commit/7904cdcd3a9da5649e8267a8742752e1f77edc54) · main | production | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_B6qCd4Lgb2CqeWkzc5fAMcKfKDRj | burhan-pmr9rrx22-ammar-aikan.vercel.app | [4f9199d](https://github.com/AmmarAikan/burhan-app/commit/4f9199d7922c6d758aafe5977c2aaa1b489524e4) · codex/batch7-soc-triage | preview | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_Gv9d28JZkwKZP4TVronjqycV8Qf5 | burhan-n6j8jm4re-ammar-aikan.vercel.app | [44a6a53](https://github.com/AmmarAikan/burhan-app/commit/44a6a53194e3e08e1d7b6a7d8621f2f6345747cf) · codex/batch7-soc-triage | preview | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_65Z4FKBaLV6GXg4phcyyua6Grs8n | burhan-ji44ieo9w-ammar-aikan.vercel.app | [92f50bc](https://github.com/AmmarAikan/burhan-app/commit/92f50bcea2d94853e88db4170385785136b81cb4) · codex/batch7-soc-triage | staging | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_3G3oQgL3FZjELTiBgxFTcpr15D39 | burhan-ozlnxxmnp-ammar-aikan.vercel.app | [92f50bc](https://github.com/AmmarAikan/burhan-app/commit/92f50bcea2d94853e88db4170385785136b81cb4) · codex/batch7-soc-triage | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_DNyVczGE26jboSH19hX4jcP1dfyZ | burhan-i1a8pu48v-ammar-aikan.vercel.app | [767a39f](https://github.com/AmmarAikan/burhan-app/commit/767a39f009bf65f79097113b7803f33c8bd7343e) · codex/batch7-soc-triage | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_8TATieucAUsKxBWUmSN8Fgrz8g5F | burhan-e4tb1pyx2-ammar-aikan.vercel.app | [f159b06](https://github.com/AmmarAikan/burhan-app/commit/f159b06a0f70770472672b4efa0fd7f5a0143764) · main | production | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_79r8HtMfhdNETamkLPrGTX7HRLsd | burhan-a811kdpg9-ammar-aikan.vercel.app | [a782867](https://github.com/AmmarAikan/burhan-app/commit/a7828672885174bf415758a0552f31267c774abc) · codex/burhan-overview-3min | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_7AEqs8VestcAHH6QqixdwpBeHseW | burhan-g22p8my8s-ammar-aikan.vercel.app | [530f323](https://github.com/AmmarAikan/burhan-app/commit/530f323caf40a16bbdbf9ad07280b7093d740719) · codex/sixth-account-deletion | preview | موجود؛ حذف قديم بلا مفتاح تعطيل | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_2Kueuy84C2uvq3DuQVeedQ5Zyw7b | burhan-p2pey7el8-ammar-aikan.vercel.app | [fdcd31e](https://github.com/AmmarAikan/burhan-app/commit/fdcd31e5669d0b5f24e74a64410ece13be569b56) · codex/sixth-account-deletion | preview | موجود؛ حذف قديم بلا مفتاح تعطيل | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_ELKvTxRe9MLDcF8xd1EfS4d9mq3Q | burhan-agg4jpax8-ammar-aikan.vercel.app | [2589905](https://github.com/AmmarAikan/burhan-app/commit/258990513829c7b2b94ffcf155aa950afdd1a514) · codex/sixth-account-deletion | preview | موجود؛ حذف قديم بلا مفتاح تعطيل | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_88594eAc17jJSeouCbDVJWJZEpbx | burhan-6i5yx2fcy-ammar-aikan.vercel.app | [2589905](https://github.com/AmmarAikan/burhan-app/commit/258990513829c7b2b94ffcf155aa950afdd1a514) · codex/sixth-account-deletion | preview | موجود؛ حذف قديم بلا مفتاح تعطيل | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_GtimGMfZdnrwWydBcyiRqu67AGFt | burhan-8qfjz1e2q-ammar-aikan.vercel.app | [6f0b406](https://github.com/AmmarAikan/burhan-app/commit/6f0b406d57ede806c58dc985e7b32e2b247a11da) · main | production | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_C9JiyytRFZ33WQJ15iHJrsZWtQjs | burhan-iszjxehdj-ammar-aikan.vercel.app | [a865567](https://github.com/AmmarAikan/burhan-app/commit/a865567149a1e39add1ddb6186032b0670994602) · codex/firebase-auth-persistence | preview | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_HGZvPRhasa3x1xe45xBGW8LjC6yA | burhan-70c0u3cz2-ammar-aikan.vercel.app | [f5a696f](https://github.com/AmmarAikan/burhan-app/commit/f5a696f5428edbd57a1662b209952f1b1733dfd1) · codex/firebase-auth-persistence | preview | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_B39GkPPx1hSA6QGSpGdCU2xhhxTM | burhan-hvvgo937k-ammar-aikan.vercel.app | [9a982a0](https://github.com/AmmarAikan/burhan-app/commit/9a982a0c7edadb4e3070b19f76f38268f266b844) · codex/firebase-auth-persistence | preview | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_3WNWfYZDsFPLpckARcWKJyHfxgVJ | burhan-f62a0cgk2-ammar-aikan.vercel.app | [105d0ee](https://github.com/AmmarAikan/burhan-app/commit/105d0ee89db8341790ebbf4f42c6d0050bb629ef) · codex/firebase-auth-persistence | preview | غائب | 302 / 401 / 401 | تهيئة Admin اجتازت؛ كتابة محتملة |
| dpl_ASTELUuBjfNqFTDMypQk2ictrXFE | burhan-cvv8tf6dp-ammar-aikan.vercel.app | [105d0ee](https://github.com/AmmarAikan/burhan-app/commit/105d0ee89db8341790ebbf4f42c6d0050bb629ef) · codex/firebase-auth-persistence | preview | غائب | 302 / 401 / 503 | 503 configuration؛ كتابة غير مثبتة/محجوبة حاليًا |
| dpl_7SVnFGKi5BwwwM6RiaXhurMzRRpP | burhan-awrwkfjdf-ammar-aikan.vercel.app | [ea933be](https://github.com/AmmarAikan/burhan-app/commit/ea933be8021790a85edb90cfc5fc6ef26b02b0e6) · codex/firebase-auth-persistence | preview | غائب | 302 / 302 / 500 | غير محسوم: تحويل SSO مستمر |
| dpl_6WxqBciXU211NGuCfPyAzN2fAJGJ | burhan-kc7j6o4f6-ammar-aikan.vercel.app | [203faef](https://github.com/AmmarAikan/burhan-app/commit/203faef70a81ecf5510d3a2fb5fff7c150209461) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_3kAfdeVqU9hNZ55ySsxnM2Snwcmq | burhan-rhhw731h9-ammar-aikan.vercel.app | [ac16591](https://github.com/AmmarAikan/burhan-app/commit/ac165918ab6ae66efff97bc94e78a245cb1259a4) · codex/data-analysis-platform | preview | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_8Z8PKpMGfzhUZGsqAbB65YNJ2x1y | burhan-ftx2hb7fb-ammar-aikan.vercel.app | [aeb63a2](https://github.com/AmmarAikan/burhan-app/commit/aeb63a23deb920d43cda5902690ac4fe886b607f) · codex/data-analysis-platform | preview | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_CQ2jBCY1Q5NwLJMpbpQ3Bk1uFH4r | burhan-qrh0zjb04-ammar-aikan.vercel.app | [dff51a0](https://github.com/AmmarAikan/burhan-app/commit/dff51a04b459e25410084e52cdb2877fa7001fa6) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_G2eJbryHYJnX6MDHyGCFxJNHpB8R | burhan-fwdvknzs5-ammar-aikan.vercel.app | [61be352](https://github.com/AmmarAikan/burhan-app/commit/61be352f092d402a239b915f1c8f61bd5c35de72) · feat/multi-track-platform | preview | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_E5RuKoBWsEQKMRAwdrPDnFB1492G | burhan-mho9w8mhp-ammar-aikan.vercel.app | [d1e3b53](https://github.com/AmmarAikan/burhan-app/commit/d1e3b537a9ed867227c1e4b8f371e8815e455381) · design/adaptive-work-simulation | preview | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_J2R6t33iEpLrA3hJehfzmoD5LDkQ | burhan-293mbi0g6-ammar-aikan.vercel.app | [f8254a1](https://github.com/AmmarAikan/burhan-app/commit/f8254a1b3b6d4b9b18651c873a3381175b57b220) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_6g8bSSD6iREHnaZHbDCUuqYwp98H | burhan-cz301qddw-ammar-aikan.vercel.app | [7145e32](https://github.com/AmmarAikan/burhan-app/commit/7145e325f639f2c17ebccc3039a11cbd6c332011) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_HsUioSu5f78fiJGkYBLHdsNRRE3M | burhan-3oqeogw97-ammar-aikan.vercel.app | [2bb3761](https://github.com/AmmarAikan/burhan-app/commit/2bb376186c5ff9ed96b807549994b8edffe44e1c) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_H8Rq6waxejMpXmY57jrZcawCzV9k | burhan-1eygw382k-ammar-aikan.vercel.app | [16c035a](https://github.com/AmmarAikan/burhan-app/commit/16c035a7b35ade745d3375dd24a2dee83d7c7ff3) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_6rwC8r6z4iCPzuUNYbG4Ztju1tJj | burhan-n6maf891d-ammar-aikan.vercel.app | [c81cddd](https://github.com/AmmarAikan/burhan-app/commit/c81cddd2d2514ecf75c73fdd19552fbfeec6991a) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_7k2dA96SUQw6ofUb7TVGqKcLCEnJ | burhan-6k28py11t-ammar-aikan.vercel.app | [6973370](https://github.com/AmmarAikan/burhan-app/commit/6973370b543da00e05241889d7933033d704e362) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_2qQu6SsxHYjJaPhP6rihgJyJXMcF | burhan-74hjf0s05-ammar-aikan.vercel.app | [64e7b34](https://github.com/AmmarAikan/burhan-app/commit/64e7b345f208834ba061a0f985688678493078ad) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_zsUF87eLVigxwnhmSBcDGUjUGrxy | burhan-q4irgnk4v-ammar-aikan.vercel.app | [64e7b34](https://github.com/AmmarAikan/burhan-app/commit/64e7b345f208834ba061a0f985688678493078ad) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |
| dpl_ATwfoPbdj4wC3QmuXNsGZNbc1Nxb | burhan-m4xen65dh-ammar-aikan.vercel.app | [9a074da](https://github.com/AmmarAikan/burhan-app/commit/9a074da279204648d9c729e60a355161f4c2528b) · main | production | لا توجد API حساب | 302 / 404 / — | لا يوجد مسار حساب في المصدر/404 |

## Aliases الحالية

| Alias | Deployment الحالي | A / V / X | ملاحظة |
| --- | --- | --- | --- |
| burhan-app-git-codex-batch11-account-deletio-768032-ammar-aikan.vercel.app | dpl_5Y2Goy6kPL25x24V4WVsxNdfeBk9 | 302 / 401 / 503 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-batch10-project-management-ammar-aikan.vercel.app | dpl_EJ8qecGf4iPkYtTxSTZSEv8ZYLKQ | 302 / 401 / 503 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-batch9-uiux-assessment-ammar-aikan.vercel.app | dpl_4TbL2pm4WYdNSC4LYvCq3nCJ8ijw | 302 / 401 / 503 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-batch8-professional-english-ammar-aikan.vercel.app | dpl_3SanZKD2gvbcRbm9ZExWnTvv8jtv | 302 / 401 / 503 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-batch7-soc-triage-ammar-aikan.vercel.app | dpl_B6qCd4Lgb2CqeWkzc5fAMcKfKDRj | 302 / 401 / 401 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-burhan-overview-3min-ammar-aikan.vercel.app | dpl_79r8HtMfhdNETamkLPrGTX7HRLsd | 302 / 401 / 503 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-sixth-account-deletion-ammar-aikan.vercel.app | dpl_7AEqs8VestcAHH6QqixdwpBeHseW | 302 / 401 / 401 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-firebase-auth-persistence-ammar-aikan.vercel.app | dpl_C9JiyytRFZ33WQJ15iHJrsZWtQjs | 302 / 401 / 401 | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-codex-data-analysis-platform-ammar-aikan.vercel.app | dpl_3kAfdeVqU9hNZ55ySsxnM2Snwcmq | 302 / 404 / — | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-feat-multi-track-platform-ammar-aikan.vercel.app | dpl_G2eJbryHYJnX6MDHyGCFxJNHpB8R | 302 / 404 / — | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-git-design-adaptive-work-simulation-ammar-aikan.vercel.app | dpl_E5RuKoBWsEQKMRAwdrPDnFB1492G | 302 / 404 / — | فرع قديم/معاينة؛ لا يُعتبر معزولًا عن backend |
| burhan-app-jade.vercel.app | dpl_4UxHu356X6PiqPKskzuzV1mUg5Dw | 401 / 401 / 401 | الرابط الرسمي الوحيد |
| burhan-app-ammar-aikan.vercel.app | dpl_4UxHu356X6PiqPKskzuzV1mUg5Dw | 401 / 401 / 401 | اسم قائم يصل إلى Production نفسه؛ ليس موقعًا رسميًا جديدًا |
| burhan-app-git-main-ammar-aikan.vercel.app | dpl_4UxHu356X6PiqPKskzuzV1mUg5Dw | 401 / 401 / 401 | اسم قائم يصل إلى Production نفسه؛ ليس موقعًا رسميًا جديدًا |

## كل مسارات تغيير الحسابات

| API / مسار | الأثر | التحقق الحالي وفرق القديم |
| --- | --- | --- |
| GET /api/account/profile | قد يُنشئ/يعيد كتابة users/UID ويحدّث updatedAt | ليس قراءة دلاليًا؛ لم يُستدع. يمر userProfile → Admin transaction؛ بلا fence في 28 نسخة |
| PATCH /api/account/profile | يعدّل الملف/التفضيل | الكاتب نفسه؛ لم يُستدع |
| POST /api/account/attempts | ينشئ أو يعدّل attempts/ID والمراجعة | saveCloud + Admin transaction؛ بلا fence في 28 نسخة |
| DELETE /api/account/attempts/[id] | يحذف محاولة المالك عند المراجعة المطابقة | deleteCloud + Admin transaction؛ بلا fence في 28 نسخة؛ لم يُستدع |
| DELETE /api/account/deletion | يسجل الحاجز ويحذف المحاولات/الملف ثم Auth وينظف السجل | فقط PR #4 وBatch 11؛ لم يُستدع. PR #4 لا يطبق flag/consent/provider والسياسة التشغيلية الجديدة |
| GET /api/account/attempts، GET attempts/[id]، GET deletion | قراءة قائمة/وثيقة/حالة ضمن UID | لا تكتب؛ مجسات الحارس لم تستخدم هوية صحيحة أو تقرأ بيانات مستخدم |
| recoverCompletedDeletion | يستطيع إزالة سجل مكتمل بعد إثبات غياب Auth والبيانات وتطابق startedAt | إجراء خادمي خاص وليس API عامًا؛ لم يُستدع |

جميع محددات UID في الكود المفحوص مشتقة من الرمز المتحقق منه. في Batch 11 يقرأ كل من الكتاب الثلاثة userProfile/saveCloud/deleteCloud الحاجز داخل transaction ويتحقق من وجود Auth؛ في الإصدارات غير المحمية تبدأ transaction مباشرة دون قراءته. أنواع المحاولات لا تغير هذا الحكم: الكتّاب المشتركون يخدمون كل أنواع codec المتاحة في إصدارهم. لم يُكشف كاتب Firestore آخر تحت src API غير هذه السلسلة؛ أسماء ملفات Admin والمداخل وآثارها التجزئية محفوظة في دليل JSON. scripts المحلية القديمة التي تنشئ هويات أو تحذفها ليست API منشورًا ولم تُشغّل.

## خطر الكتابة عبر الإصدارات القديمة

سيناريو الفشل: تبدأ Preview المتوافقة حذف UID، ثم يقبل إصدار قديم رمزًا صحيحًا لذلك UID أثناء حياة Auth وينفذ GET profile أو saveCloud دون قراءة accountDeletions. يمكنه إعادة إنشاء بيانات أو إضافتها بين الدفعات. نقل alias الرسمي لا يوقف الرابط الفريد القديم. Rules ليست مانعًا لـAdmin SDK؛ [Firebase يوضح أن مكتبات الخادم تتجاوز Rules وتخضع لـIAM](https://firebase.google.com/docs/firestore/security/rules-conditions).

ينطبق ذلك خصوصًا على 13 نسخة تهيئ Admin بلا fence في الجدول، بما فيها نسخ main الست المنشورة بنظام الحسابات (Production الحالي ضمنها)، ومعاينات SOC والمثابرة القديمة. ثلاث نسخ PR #4 تهيئ Admin ولديها fence، لكنها تملك مدخل حذف قديمًا بلا flag الجديد: **عدم منح firebaseauth.users.delete لا يمنعها من حذف وثائق Firestore أولًا ثم الفشل في حذف Auth**. لذلك تعطيل الحذف في Batch 11 لا يعطّل تلك المداخل القديمة. لا يُسمح بالتجربة عليها أو بمجرد نقل Authorized Domains أو إخفاء زر.

الوضع الحالي: ssoProtection مفعّل بنطاق prod_deployment_urls_and_all_previews، وpasswordProtection معطّل. firewallEnabled=true، version=2، rules.length=0. هذه ليست قاعدة حجب لواجهات الحساب القديمة. كل تغيير حماية مقترح أدناه يحتاج موافقة مستقلة ولم يُطبّق.

## حجب مستقل عن كود التطبيق — مقترح للموافقة فقط

الحل المقترح قاعدة project-level WAF في burhan-app من نوع **Deny**، لجميع HTTP methods وجميع البيئات، بشرط Request Path يساوي /api/account أو يبدأ /api/account/، وHostname ليس ضمن قائمة صريحة قصيرة من أسماء الإصدار المتوافق المعتمد. لا wildcard ولا اعتماد على Referer أو Origin أو header يختاره العميل، ولا Challenge يستطيع المالك تجاوزه. يجب مراجعة ترتيب القواعد وأي bypass/exception؛ المصادقة المصرّح بها في Vercel لا تعفي من قاعدة Deny.

القائمة المقترحة بعد النشر: الرابط الرسمي وحده، ومعاينة pilot محددة فقط عند الموافقة على إعدادها؛ لا حاجة لإتاحة أسماء Production البديلة أو الروابط القديمة لواجهات الحساب. تبقى صفحات المسارات والفيديو خارج نطاق الحجب. الhostname المقبول يجب أن يبقى مربوطًا بكود fence-aware؛ تغيير alias أو rollback يستلزم الحجب الشامل أولًا لأن Host وحده لا يثبت Commit.

[مرجع قواعد Vercel](https://vercel.com/docs/vercel-firewall/vercel-waf/rule-configuration) يتيح Hostname وRequest Path وDeny. [مرجع التسعير والحدود](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing) يعرض custom rules ضمن الميزات العامة؛ لا نفعّل أي خطة أو فوترة، وأي اختلاف في حساب المشروع يوقف التطبيق. تعديل vercel.json داخل نسخة جديدة لا يغلق API النسخ القديمة؛ المقصود إعداد Firewall مستقل على مستوى المشروع، لا كودًا في Deployment واحد.

اختبار الحجب بعد موافقة منفصلة: قارن جميع 66 Host وأي سجلات جديدة، من مجهول ومن جلسة Vercel، وأثبت Deny عند الحافة لطلبات GET القائمة وGET deletion وOPTIONS بدون تنفيذ handler. لا تنفذ GET profile أو طرق التعديل على النسخ القديمة. افحص إعداد all-methods/static rule وغياب استدعاء Functions والكتابة في مراقبة الخادم؛ لا تستنتج منع POST من 302/401 فقط. اختبارات كتابة/تزامن تبقى على Emulator حتى تتم الموافقة على هوية pilot والاختبار المحدد. أعد اختبار path normalization والشرطات والتوجيهات/المسارات المطابقة دون بيانات، ولا تقبل استثناء يفلت مسار حساب فعلي. إذا تعذر إثبات سريان القاعدة على نسخة أو اسم قائم، **الحذف الحي محظور**.

## خطة النشر التدريجي ومتى نتوقف

1. **قبل أي إجراء:** موافقة مستقلة على رأس PR #10 المحدد، وعلى explicit ACCOUNT_DELETION_ENABLED=false في Production/Preview قبل build. اقرأ القواعد/IAM وعدد سجلات الحذف من جديد دون بيانات مستخدمين، واربط الأسماء الرسمية بCommit النشر. وجود سجل مجهول/قواعد مختلفة أو إعداد غير مفهوم = توقف، دون تنظيف.
2. **نشر التحصين فقط:** بعد الموافقة ادمج Merge Commit وانشر في مشروع burhan-app الحالي بكود fence-aware وflag false، دون منح Auth delete أو أي signing. لا توجد migration ولا تعديل codec. لا تنشر كودًا أقدم. يمكن تجهيز حجب النسخ القديمة بالتوازي، لكن لا بدء حذف أثناء نافذة الانتقال.
3. **قبول الإصدار المعطّل:** بعد READY، تحقق من enabled=false باستخدام حساب Google الاختباري الموجود فقط وبموافقة فحص الحسابات؛ تسجيل Google وGET profile نفسه قد يكتبان metadata فلا ينفذان ضمن الفحص الحالي. اختبر حفظ محاولة اصطناعية واحدة فقط إن شملتها الموافقة، ومطابقة revision/payload/report/JSON والاستعادة، والمسارات السبعة والفيديو/الترجمة على Desktop/Mobile. لا هوية جديدة ولا محاولة شخصية ولا حذف. أي فقد/عدم تطابق/نجاح حذف غير متوقع = إيقاف وإبقاء المانع.
4. **اعزل النسخ الباقية:** بموافقة إعداد Vercel مستقلة، طبّق قاعدة Deny أعلاه وأثبتها لكل رابط فريد وكل Alias بما فيها PR #4، من جلسة مالك Vercel كذلك. أعد الحصر بعد النشر لأن commit الوثائق أو أي commit قد يولد Preview جديدة. لا تفترض أن حذف متغير أو نقله اليوم يزيله من نسخة سابقة؛ [Vercel يثبت أن تغيير البيئة يؤثر في deployments الجديدة فقط](https://vercel.com/docs/environment-variables/managing-environment-variables). لو تعذر الحجب أو تعذر حصر رابط جديد فلا يوجد pilot.
5. **فحص الهوية الاصطناعية المنفصل:** لا يبدأ إلا بموافقة جديدة بعد إثبات العزل. أعد قراءة حالة UID القديم في phase2/live-synthetic-state.json؛ لا تنشئ بديلًا. هذا UID لم يكن Google-linked في آخر فحص سابق؛ ربطه بحساب Google اختبار خاضع للسيطرة وغير مرتبط بـUID آخر يحتاج إذنًا منفصلًا ومصادقة المستخدم، وليس الحساب الشخصي أو دمج حسابين. لا تضعف شرط Google لتقبل custom-provider deletion.
6. **صلاحيات pilot فقط:** الدور الموجود الذي يحتوي firebaseauth.users.delete وحده يمنح لحساب Preview الموجود فقط بشرط انتهاء لا يتجاوز 10 دقائق ويزال فور النجاح/التوقف. لا Production grant، ولا Owner/Editor/Auth Admin. الدور ليس UID-scoped؛ يقيده كود Preview بـACCOUNT_DELETION_ALLOWED_UID يساوي UID المعتمد تمامًا، وبأداة اختبار تحقّق الهدف مستقلة. إذا احتاج الدخول إلى UID القديم توقيع custom token للربط، يلزم إذن آخر لـsignBlob للمشغّل فقط على حساب Preview، لمدة أقصاها 10 دقائق، وإزالة فورية بعد توقيع واحد؛ لا مفاتيح جديدة أو صلاحية توقيع Runtime. كل env/domain/link/sign/seed/delete خارج موافقة هذه الجلسة.
7. **نجاح pilot ثم توقف:** سجل baseline خاصًا لنسخ/تجزئات حسابات أخرى دون تصدير محتواها؛ أنشئ بيانات اصطناعية تحت UID المعتمد فقط إن وافق المستخدم؛ احذف ذلك UID وحده عبر إعادة مصادقة Google والتأكيد. النجاح هو غياب Auth/profile/attempts/journal وتطابق baseline للآخرين. على خطأ اترك الحاجز، لا تفتعل أعطالًا حية، أوقف flag وأزل الدور المؤقت وتحقق من إزالته حتى لو كان له expiry. لا تعرض نجاحًا بالتخمين. يلزم اعتماد لاحق مستقل لتفعيل الحذف العام.

## الرجوع دون تجاوز الحاجز

عند فشل الإصدار: أبق الحذف false، ثم ضع حجبًا مستقلاً **لكل /api/account بما فيه الأسماء الرسمية** وتحقق منه قبل إرجاع alias إلى كود قديم؛ GET profile كاتب أيضًا. أبق guest tasks/media متاحة. دون حجب موثوق لا ترجع إلى كود لا يعرف fence؛ ابق على النسخة الآمنة مع تعطيل الخاصية وصعّد المشكلة.

لا تحذف سجلاً لإصلاح واجهة أو لإكمال rollback. إذا بقي Auth حيًا يُستكمل بالمسار العادي فقط بعد الموافقة وإعادة المصادقة؛ إذا زال Auth وبقي السجل، استخدم إجراء الفحص ثم finalize الخاص المربوط بـUID وstartedAt وphase=auth مع إثبات غياب الملف والمحاولات، بعد موافقة الاسترداد المحددة. تراجع Git لا يعيد البيانات أو الهوية المحذوفة. لا ترفع الحجب حتى تصبح كل العمليات مفهومة والكود المسموح fenced؛ لا تُجرى أي خطوة استرداد حي في هذه المراجعة.

## غير المحسوم وحدود الحكم

- burhan-awrwkfjdf-ammar-aikan.vercel.app (ea933be) بقي عند SSO في مجس المالك؛ مصدره يملك API حساب بلا fence. لا يعتبر ذلك إثبات عزل أو عدم صلاحية credentials.
- snapshots التاريخية للقيم الحساسة وصحة كل مفتاح/حسابه/IAM لم تُسترجع أو تُختبر؛ API Vercel المختصرة لا تعرضها. غياب env من نطاق الفرع الحالي لا ينفي احتفاظ deployment قديم بها. الكتابة المحتملة استدلال وليست نتيجة اختبار حي.
- لم تُفحص أسماء غير مسجلة بالمشروع، فريق آخر، نسخ خارج Vercel، أو خدمات تستخدم نفس credential؛ الربط الحالي للمستودع في الفريق أعاد مشروعًا واحدًا فقط. أي دليل على مصدر آخر يوسع الحصر قبل السماح بالحذف.
- الحصر لقطة زمنية؛ Push التقرير قد يولد Preview آلية جديدة في المشروع الحالي، بنفس كود 9d6a0da دون تغيير تهيئة. هذه لا تعطي إذنًا للحذف أو اعتماد عزل عالمي؛ حدّث الحصر قبل المرحلة التالية.
- لا نجاح live Google/save/restore/deletion في هذه الجلسة؛ أُقرّت الاختبارات المحلية والمحاكي سابقًا، ولم تُعد CI. لا تغييرات إعداد أو مستخدم أو صلاحية. التقرير وحده هو التغيير المطلوب في PR #10.

## الأدلة وطلب الموافقة التالي

البيانات المهيكلة في [predeploy-inventory.json](validation/batch11/predeploy-inventory.json) تربط جميع Deployments/aliases بCommit وhashes المصدر وحالات الحارس بلا أسرار أو بيانات حساب. الفحص المنطقي للتقرير يراجع اكتمال 52/48/66 والتفرّد والربط؛ ليس إعادة لاختبارات التطبيق.

اجتاز التقرير فحص الاتساق والربط والتفرّد وتنقيح حقول الاعتماد، وgit diff --check. لم يُغيّر كود التطبيق، ولذلك يحمل Commit التوثيق [skip ci] احترامًا لطلب عدم إعادة الاختبارات الناجحة. آخر CI للكود 9d6a0da ناجح؛ عدم تشغيل CI لالتزام الوثائق ليس نجاح CI جديدًا، وقد تعرض GitHub الفحوص المطلوبة للالتزام الجديد كمعلّقة حتى مراجعة سياسة الدمج لاحقًا. لم تُعدّل سياسة CI أو إعدادات Vercel لتجاوز ذلك.

الموافقة التالية المقترحة تخص **نشر كود التحصين مع false صريح، وقاعدة حجب الإصدارات القديمة والتحقق من الحساب الاختباري الموجود** وفق تسلسل المراحل أعلاه. لا تشمل هذه الموافقة تلقائيًا Google linking أو signing أو أي delete grant/حذف حي؛ لتلك مرحلة مستقلة بعد إثبات العزل. هذه الجلسة انتهت عند التوثيق والرفع فقط.
