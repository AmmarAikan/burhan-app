import { z } from "zod";
import {
  attemptSchema,
  buildEvidenceReport,
  sourceSchema,
  type AssessmentTask,
  type AssessmentAttempt,
  type Artifact,
  type ObjectiveCheck,
} from "../assessment/attempt";

export const mailFields = [
  { id: "subject", label: "Subject", min: 10, max: 120, rows: 2 },
  { id: "greeting", label: "Greeting", min: 3, max: 80, rows: 2 },
  { id: "body", label: "Email Body", min: 120, max: 2500, rows: 10 },
  { id: "closing", label: "Closing", min: 3, max: 120, rows: 3 },
] as const;
export const englishTask = {
  trackId: "professional-english",
  taskId: "delayed-order-reply",
  taskVersion: 1,
  difficulty: "beginner",
  title: "الرد المهني على عميل بشأن طلب متأخر",
  scenarioData: {
    company: "Riwaq Home — fictional customer service team",
    customer: "Alex Morgan",
    orderId: "RW-2048",
    originalEmail:
      "Hello, my order RW-2048 has not arrived yet. Could you explain the delay and let me know when I should expect delivery? Thank you, Alex.",
    orderStatus: "The parcel is in transit and delayed at the sorting hub.",
    deliveryDate: "2026-12-03",
    policy:
      "Explain the delay, acknowledge the inconvenience, give the estimated date and a follow-up route through this email thread. Do not guarantee arrival, invent compensation or request payment details.",
  },
  requirements: [
    "اكتب الرد بنفسك بالإنجليزية في Subject وGreeting وEmail Body وClosing. الحدود: 10–120، و3–80، و120–2500، و3–120 حرفًا على الترتيب.",
    "وضّح حالة الطلب والموعد المتوقع وطريقة المتابعة، مع الاعتراف بالإزعاج ونبرة مهنية؛ هذه جوانب تحتاج مراجعة بشرية.",
    "سجّل حقائق الرسالة في الحقول المنظمة: RW-2048، والموعد 2026-12-03، وإجراء تحديث التسليم. لا تعرض خيارات استرداد قبل ورود المستجد.",
    "التزم بسياسة الشركة، ولا تخترع ضمان وصول أو تعويضًا أو تطلب بيانات دفع.",
    "اكتب تبريرًا من 20 إلى 1200 حرف يوضح قراراتك؛ يمكن كتابته بالعربية.",
  ],
  constraints: [
    "الفحوص تقيس البنية والطول والقيم المنظمة فقط؛ لا تثبت صحة المعنى أو اللغة أو تطابق النص مع تلك القيم.",
    "المراجعة اللغوية الآلية غير منفذة. لا تصنيف CEFR معتمد ولا قرار أهلية أو توظيف.",
    "حفظ محلي قابل للتعديل، ومحاولة غير مراقبة لا تثبت الهوية أو عدم استخدام المساعدة الخارجية. لا تُرسل الرسالة إلى عميل أو مزود AI.",
  ],
  evaluationRules: [
    { id: "parts", label: "اكتمال أجزاء الرسالة الأربعة" },
    { id: "lengths", label: "أطوال الحقول ضمن الحدود المعلنة" },
    { id: "order", label: "مرجع الطلب المنظم مطابق لبيانات المهمة" },
    { id: "date", label: "موعد التسليم المنظم يطابق المرحلة الحالية" },
    { id: "resolution", label: "الإجراء المنظم يطابق السياسة الحالية" },
    { id: "options", label: "خيارات العميل المنظمة تطابق المرحلة الحالية" },
  ],
  unexpectedEvent: {
    id: "delay-wait-refund-v1",
    text: "لن يصل الطلب في الموعد المتوقع. الموعد التقديري الجديد 2026-12-07؛ أصبح على الشركة تقديم خيارين للعميل: انتظار الشحنة أو طلب استرداد كامل المبلغ.",
    requirements: [
      "عدّل البريد لتوضيح التأخير الإضافي والموعد التقديري الجديد دون ضمان وصول.",
      "اعرض خيارَي الانتظار أو طلب استرداد كامل المبلغ، واطلب تفضيل العميل، دون وعد بزمن معالجة غير مذكور.",
      "حدّث الحقول المنظمة: الموعد 2026-12-07، والإجراء انتظار أو استرداد، واختر الخيارين معًا. تبقى بقية السياسة سارية.",
    ],
  },
} as const satisfies AssessmentTask;

const optionsSchema = z
  .array(z.enum(["wait", "refund"]))
  .max(2)
  .refine((v) => new Set(v).size === v.length);
export function parseOptions(raw: string): ("wait" | "refund")[] | null {
  try {
    const parsed = optionsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => sourceSchema.safeParse(s).success);
export const emailDraftSchema = z
  .object({
    subject: text(120),
    greeting: text(80),
    body: text(2500),
    closing: text(120),
    orderId: text(40),
    deliveryDate: z.enum([
      "",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-07",
      "2026-12-08",
    ]),
    resolution: z.enum([
      "",
      "delivery-update",
      "wait-or-refund",
      "guaranteed-delivery",
    ]),
    options: z
      .string()
      .max(50)
      .refine((raw) => parseOptions(raw) !== null),
  })
  .strict();
export const englishArtifactSchema = z
  .object({ kind: z.literal("professional-email"), files: emailDraftSchema })
  .strict();
export const emptyEmail: Artifact = {
  kind: "professional-email",
  files: {
    subject: "",
    greeting: "",
    body: "",
    closing: "",
    orderId: "",
    deliveryDate: "",
    resolution: "",
    options: "[]",
  },
};
export const englishStorageKey = "burhan:assessment:professional-english:v1";

export function checkEmail(
  artifact: Artifact,
  revised: boolean,
): ObjectiveCheck[] {
  const { files } = englishArtifactSchema.parse(artifact);
  const options = parseOptions(files.options)!;
  const outcomes = [
    mailFields.every((f) => files[f.id].trim().length > 0),
    mailFields.every((f) => {
      const n = files[f.id].trim().length;
      return n >= f.min && n <= f.max;
    }),
    files.orderId.trim() === englishTask.scenarioData.orderId,
    files.deliveryDate === (revised ? "2026-12-07" : "2026-12-03"),
    files.resolution === (revised ? "wait-or-refund" : "delivery-update"),
    revised
      ? options.length === 2 &&
        options.includes("wait") &&
        options.includes("refund")
      : options.length === 0,
  ];
  return englishTask.evaluationRules.map((rule, i) => ({
    ...rule,
    passed: outcomes[i],
    detail:
      i < 2
        ? "تحقق بنيوي من الحقول والطول؛ لا حكم على جودة اللغة أو المعنى."
        : "فحص للقيمة المنظمة فقط؛ اتساقها مع نص البريد يحتاج مراجعة بشرية.",
  }));
}

export const englishAttemptSchema = attemptSchema.superRefine((a, ctx) => {
  const issue = () =>
    ctx.addIssue({
      code: "custom",
      message: "المحاولة لا تطابق إصدار مهمة الإنجليزية أو نتائجها.",
    });
  if (
    a.trackId !== englishTask.trackId ||
    a.taskId !== englishTask.taskId ||
    a.taskVersion !== englishTask.taskVersion ||
    a.difficulty !== englishTask.difficulty
  )
    issue();
  for (const artifact of [a.draft, ...a.artifacts.map((s) => s.artifact)])
    if (!englishArtifactSchema.safeParse(artifact).success) issue();
  a.artifacts.forEach((snapshot) => {
    if (!englishArtifactSchema.safeParse(snapshot.artifact).success) return;
    const actual = checkEmail(snapshot.artifact, snapshot.stage === "revised");
    if (
      snapshot.checks.length !== actual.length ||
      actual.some(
        (c, i) =>
          c.id !== snapshot.checks[i]?.id ||
          c.passed !== snapshot.checks[i]?.passed ||
          c.label !== snapshot.checks[i]?.label ||
          c.detail !== snapshot.checks[i]?.detail,
      )
    )
      issue();
  });
  if (
    a.artifacts.length &&
    a.attemptHistory[2]?.reference !== englishTask.unexpectedEvent.id
  )
    issue();
});
export const reviewCriteria = [
  "وضوح الرد وسلامة اللغة",
  "ملاءمة النبرة والمهنية",
  "اتساق معلومات البريد مع بيانات الطلب والحقول المنظمة",
  "وضوح الخيارات والتعامل مع الإزعاج دون وعود غير مصرح بها",
];
export function buildEnglishReport(attempt: AssessmentAttempt) {
  const report = buildEvidenceReport(
    englishAttemptSchema.parse(attempt),
    englishTask,
  );
  const [first, second] = report.artifacts;
  const replayable = Boolean(
    first &&
    second &&
    report.differences.every(
      ({ file, lines }) =>
        lines
          .filter((l) => l.kind !== "added")
          .map((l) => l.text)
          .join("\n") === first.artifact.files[file] &&
        lines
          .filter((l) => l.kind !== "removed")
          .map((l) => l.text)
          .join("\n") === second.artifact.files[file],
    ),
  );
  return {
    ...report,
    reportChecks: [
      {
        id: "versions",
        label: "وجود النسختين المثبتتين",
        passed: Boolean(first && second),
      },
      {
        id: "replay",
        label: "إمكانية إعادة بناء النسختين من الفروق",
        passed: replayable,
      },
    ],
    linguisticReview: {
      status: "not-implemented" as const,
      notes: [],
      humanReviewCriteria: reviewCriteria,
      limits:
        "لا فحص آلي للمعنى أو جودة اللغة؛ لا CEFR معتمد ولا قرار أهلية أو توظيف.",
    },
  };
}
