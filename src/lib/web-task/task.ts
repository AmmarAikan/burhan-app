import {
  type AssessmentTask,
  type Artifact,
  attemptSchema,
  sourceSchema,
} from "../assessment/attempt";

export const webTask = {
  trackId: "web-development",
  taskId: "responsive-registration",
  taskVersion: 1,
  difficulty: "beginner",
  title: "إصلاح وتطوير نموذج تسجيل متجاوب",
  scenarioData: {
    organization: "ملتقى رواق — جهة اصطناعية",
    desktopWidth: 960,
    mobileWidth: 360,
  },
  requirements: [
    "أنشئ نموذجًا واحدًا بالمعرّف registration يتضمن حقل اسم full-name وحقل بريد email وزرًا من نوع submit.",
    "اجعل الاسم من نوع text ومطلوبًا وبحد أدنى حرفين، والبريد من نوع email ومطلوبًا، مع name لكل حقل.",
    "أضف label ظاهرًا مرتبطًا بكل حقل عبر for؛ استخدم معرّفات فريدة.",
    "أضف إرشاد تحقق ظاهرًا لكل حقل واربطه عبر aria-describedby؛ يعتمد الرفض الموضوعي على تحقق HTML الأصلي.",
    "اجعل النموذج والحقول ظاهرة دون تداخل أو قص أو تمرير أفقي عند عرضَي 360 و960 بكسل، وعرض النموذج على الحاسوب لا يتجاوز 600 بكسل.",
    "اكتب تبريرًا من 20 إلى 1200 حرف يوضح ما أصلحته وكيف تحققت منه.",
  ],
  constraints: [
    "HTML/CSS فقط؛ JavaScript والموارد الخارجية والروابط وإرسال البيانات غير مدعومة.",
    "لكل ملف حد 10000 حرف و300 سطر. تستخدم المعاينة مجموعة عناصر وخصائص CSS محدودة؛ تُعرض المحذوفات بوضوح.",
    "المحاولة غير مراقبة ومحفوظة على هذا المتصفح فقط؛ لا توثيق هوية ولا إثبات لعدم استخدام مساعدة خارجية.",
  ],
  evaluationRules: [
    { id: "safe-source", label: "المصدر ضمن نطاق HTML/CSS المدعوم" },
    { id: "form", label: "نموذج واحد ومعرّفات فريدة" },
    { id: "name", label: "اسم مطلوب وتسميته ظاهرة وحد أدنى حرفان" },
    { id: "email", label: "بريد مطلوب وتسميته ظاهرة ويتحقق من الصيغة" },
    { id: "messages", label: "إرشادات تحقق ظاهرة ومرتبطة بالحقول" },
    { id: "submit", label: "زر إرسال ظاهر داخل النموذج" },
    { id: "layout", label: "النموذج والحقول داخل العرض عند 360 و960 بكسل" },
    {
      id: "phone",
      label: "هاتف اختياري من نوع tel وله تسمية وإرشاد",
      revisedOnly: true,
    },
    {
      id: "touch",
      label: "ارتفاع الحقول والزر 44 بكسل على الجوال دون تداخل",
      revisedOnly: true,
    },
  ],
  unexpectedEvent: {
    id: "optional-phone-mobile-v1",
    text: "أصبح مطلوبًا إضافة حقل رقم الهاتف اختياريًا وتحسين عرض النموذج على الهاتف.",
    requirements: [
      "أضف input بمعرّف phone ونوع tel وname، دون required، مع label وإرشاد مرتبط عبر aria-describedby.",
      "ارفع ارتفاع جميع الحقول وزر الإرسال إلى 44 بكسل على الأقل عند عرض 360 بكسل، وتحقق من عدم تداخلها أو قصها.",
      "حافظ على متطلبات الاسم والبريد، ثم فسّر أثر التعديل.",
    ],
  },
} as const satisfies AssessmentTask;

export const starterArtifact: Artifact = {
  kind: "html-css",
  files: {
    html: `<form id="registration">\n  <h2>التسجيل في ملتقى رواق</h2>\n  <input id="full-name" name="fullName" placeholder="الاسم">\n  <input id="email" name="email" type="text" placeholder="البريد الإلكتروني">\n  <button type="button">سجّل الآن</button>\n</form>`,
    css: `body { background: #f7f8fa; color: #182b37; }\nform { width: 680px; padding: 24px; background: white; }\ninput { display: block; margin-bottom: 8px; }\nbutton { background: #196b59; color: white; padding: 8px; }`,
  },
};

export const webStorageKey = "burhan:assessment:web-registration:v1";
export const webAttemptSchema = attemptSchema.superRefine((a, ctx) => {
  const issue = () =>
    ctx.addIssue({
      code: "custom",
      message: "المحاولة لا تطابق إصدار مهمة الويب.",
    });
  if (
    a.trackId !== webTask.trackId ||
    a.taskId !== webTask.taskId ||
    a.taskVersion !== webTask.taskVersion ||
    a.difficulty !== webTask.difficulty
  )
    issue();
  for (const artifact of [a.draft, ...a.artifacts.map((s) => s.artifact)]) {
    if (
      artifact.kind !== "html-css" ||
      Object.keys(artifact.files).sort().join() !== "css,html" ||
      !sourceSchema.safeParse(artifact.files.html).success
    )
      issue();
  }
  a.artifacts.forEach((s) => {
    const ids = webTask.evaluationRules
      .filter((r) => s.stage === "revised" || !("revisedOnly" in r))
      .map((r) => r.id);
    if (s.checks.map((c) => c.id).join() !== ids.join()) issue();
  });
  if (
    a.artifacts.length &&
    a.attemptHistory[2]?.reference !== webTask.unexpectedEvent.id
  )
    issue();
});
