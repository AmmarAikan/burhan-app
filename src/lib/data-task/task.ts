import { z } from "zod";
import {
  attemptSchema,
  buildEvidenceReport,
  sourceSchema,
  type Artifact,
  type AssessmentTask,
  type ObjectiveCheck,
  type AssessmentAttempt,
} from "../assessment/attempt";
import { dataRows } from "../tracks";

export const regions = [
  { id: "north", name: "الشمال" },
  { id: "central", name: "الوسط" },
  { id: "south", name: "الجنوب" },
] as const;
export type RegionId = (typeof regions)[number]["id"];
export type OperationsRow = {
  id: string;
  name: string;
  orders: number;
  returns: number;
};
export function scenarioRows(revised: boolean): OperationsRow[] {
  return dataRows.map((row, i) => ({
    id: regions[i].id,
    name: row.name,
    orders: row.orders,
    returns: revised ? row.corrected : row.returns,
  }));
}
export function roundRate(value: number) {
  if (!Number.isFinite(value) || value < 0) throw new Error("معدل غير صالح.");
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
export function calculateOperations(rows: readonly OperationsRow[]) {
  if (!rows.length || new Set(rows.map((r) => r.id)).size !== rows.length)
    throw new Error("مصدر بيانات غير صالح.");
  const result = rows.map((row) => {
    if (
      ![row.orders, row.returns].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      ) ||
      row.returns > row.orders
    )
      throw new Error("طلبات أو مرتجعات غير صالحة.");
    return {
      ...row,
      net: row.orders - row.returns,
      rate:
        row.orders === 0 ? null : roundRate((row.returns / row.orders) * 100),
    };
  });
  const orders = rows.reduce((s, r) => s + r.orders, 0);
  const returns = rows.reduce((s, r) => s + r.returns, 0);
  if (!Number.isSafeInteger(orders) || !Number.isSafeInteger(returns))
    throw new Error("مجاميع غير آمنة.");
  const defined = result.filter((r) => r.rate !== null);
  const max = Math.max(...defined.map((r) => r.returns / r.orders));
  return {
    rows: result,
    orders,
    returns,
    weightedRate: orders === 0 ? null : roundRate((returns / orders) * 100),
    priorityIds: defined
      .filter((r) => Math.abs(r.returns / r.orders - max) < 1e-12)
      .map((r) => r.id),
  };
}
/** Strict decimal notation: Arabic/English digits, at most two decimal places, no exponents or grouping. */
export function parseNumeric(raw: string): number | null {
  const value = raw
    .trim()
    .replace(/[٠-٩]/g, (n) => String(n.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (n) => String(n.charCodeAt(0) - 1776))
    .replace("٫", ".");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
export const dataTask = {
  trackId: "data-analysis",
  taskId: "operations-analysis",
  taskVersion: 1,
  difficulty: "beginner",
  title: "تحليل أداء الطلبات والمرتجعات",
  scenarioData: {
    company: "رِواق للعمليات — شركة افتراضية",
    role: "محلل عمليات",
    source: "سجل اصطناعي لطلبات ومرتجعات ثلاث مناطق في فترة واحدة",
    initialData: JSON.stringify(scenarioRows(false)),
    unit: "عدد الطلبات؛ المعدلات بالنسبة المئوية",
  },
  requirements: [
    "احسب صافي الطلبات ومعدل المرتجعات لكل منطقة، والمعدل الإجمالي الموزون، وحدد المنطقة الأعلى معدلًا.",
    "صافي الطلبات = الطلبات − المرتجعات. معدل المنطقة = المرتجعات ÷ الطلبات × 100. الإجمالي = مجموع المرتجعات ÷ مجموع الطلبات × 100؛ لا تستخدم المتوسط البسيط.",
    "استخدم أرقامًا عربية أو إنجليزية غير سالبة، دون فواصل آلاف أو علامة %، وبحد أقصى منزلتين عشريتين. قرّب المعدلات إلى أقرب 0.01 نقطة مئوية.",
    "اكتب توصية للعمليات من 40 إلى 2000 حرف، وحدود الاستنتاج والمعلومات الإضافية من 20 إلى 1000 حرف.",
    "اكتب تبرير القرار من 20 إلى 1200 حرف. بعد المستجد، وضّح لماذا تغير قرارك أو بقي كما هو.",
  ],
  constraints: [
    "الفحوص الحسابية حتمية. فحص النص يثبت اكتماله وطوله فقط؛ جودة التوصية والتبرير واتساقهما مع البيانات تحتاج مراجعة بشرية.",
    "المعدلات تصف هذه الفترة فقط؛ لا تثبت سبب المرتجعات أو الأداء العام دون معلومات إضافية.",
    "المحاولة غير مراقبة والحفظ محلي قابل للتعديل؛ لا إثبات هوية أو أصالة البيانات ولا شهادة كفاءة أو قرار توظيف.",
    "لا تدخل بيانات شخصية أو سرية. لا تُرسل هذه المهمة إلى Gemini؛ الحفظ محلي افتراضيًا، ويمكنك اختيار رفع نسخة لحسابك بعد مراجعتها والموافقة. تصدير JSON تنزيل محلي تختار مشاركته بنفسك.",
  ],
  evaluationRules: [
    ...regions.flatMap((r) => [
      { id: r.id + "-net", label: "صافي الطلبات: " + r.name },
      { id: r.id + "-rate", label: "معدل المرتجعات: " + r.name },
    ]),
    { id: "weighted-rate", label: "معدل المرتجعات الإجمالي الموزون" },
    { id: "priority", label: "المنطقة الأعلى معدل مرتجعات" },
    { id: "recommendation", label: "اكتمال التوصية ضمن حدود الطول فقط" },
    { id: "limitations", label: "اكتمال حدود الاستنتاج ضمن حدود الطول فقط" },
  ],
  unexpectedEvent: {
    id: "north-returns-correction-v1",
    text: "بعد مراجعة سجلات العمليات، تبيّن أن مرتجعات منطقة الشمال كانت 12 طلبًا، وليس 6. حدّث تحليلك وأعد تحديد الأولويات.",
    requirements: [
      "أعد حساب المؤشرات من الجدول المصحح.",
      "راجع المنطقة ذات الأولوية وعدّل التوصية، مع شرح سبب تغير القرار أو بقائه وحدود الاستنتاج.",
    ],
  },
} as const satisfies AssessmentTask;
const bounded = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => sourceSchema.safeParse(s).success);
const numericText = bounded(32);
export const dataFilesSchema = z
  .object({
    northNet: numericText,
    northRate: numericText,
    centralNet: numericText,
    centralRate: numericText,
    southNet: numericText,
    southRate: numericText,
    weightedRate: numericText,
    priority: z.enum(["", "north", "central", "south"]),
    recommendation: bounded(2000),
    limitations: bounded(1000),
  })
  .strict();
export const dataArtifactSchema = z
  .object({ kind: z.literal("operations-analysis"), files: dataFilesSchema })
  .strict();
export const emptyData: Artifact = {
  kind: "operations-analysis",
  files: {
    northNet: "",
    northRate: "",
    centralNet: "",
    centralRate: "",
    southNet: "",
    southRate: "",
    weightedRate: "",
    priority: "",
    recommendation: "",
    limitations: "",
  },
};
export const dataStorageKey = "burhan:assessment:operations-analysis:v1";
export const fieldLabels: Record<string, string> = {
  ...Object.fromEntries(
    regions.flatMap((r) => [
      [r.id + "Net", "صافي الطلبات: " + r.name],
      [r.id + "Rate", "معدل المرتجعات: " + r.name],
    ]),
  ),
  weightedRate: "المعدل الإجمالي الموزون",
  priority: "المنطقة ذات الأولوية",
  recommendation: "توصية العمليات",
  limitations: "حدود الاستنتاج والمعلومات الإضافية",
};
export function checkAnalysis(
  artifact: Artifact,
  revised: boolean,
): ObjectiveCheck[] {
  const { files } = dataArtifactSchema.parse(artifact);
  const expected = calculateOperations(scenarioRows(revised));
  const equal = (key: keyof typeof files, value: number | null) =>
    value !== null && parseNumeric(files[key]) === value;
  const outcomes = expected.rows.flatMap((r) => [
    equal((r.id + "Net") as keyof typeof files, r.net),
    equal((r.id + "Rate") as keyof typeof files, r.rate),
  ]);
  outcomes.push(
    equal("weightedRate", expected.weightedRate),
    expected.priorityIds.includes(files.priority),
    files.recommendation.trim().length >= 40,
    files.limitations.trim().length >= 20,
  );
  return dataTask.evaluationRules.map((rule, i) => ({
    ...rule,
    passed: outcomes[i],
    detail:
      i < 8
        ? "مطابقة حسابية مع مصدر بيانات المرحلة الحالية؛ لا يثبت الفحص صحة التوصية."
        : "تحقق من اكتمال النص وطوله فقط؛ جودة المعنى والاتساق تحتاج مراجعة بشرية.",
  }));
}
export const dataAttemptSchema = attemptSchema.superRefine((a, ctx) => {
  const issue = () =>
    ctx.addIssue({
      code: "custom",
      message: "المحاولة لا تطابق مهمة تحليل البيانات أو فحوصها.",
    });
  if (
    a.trackId !== dataTask.trackId ||
    a.taskId !== dataTask.taskId ||
    a.taskVersion !== dataTask.taskVersion ||
    a.difficulty !== dataTask.difficulty
  )
    issue();
  for (const artifact of [a.draft, ...a.artifacts.map((s) => s.artifact)])
    if (!dataArtifactSchema.safeParse(artifact).success) issue();
  a.artifacts.forEach((s) => {
    if (!dataArtifactSchema.safeParse(s.artifact).success) return;
    if (
      JSON.stringify(s.checks) !==
      JSON.stringify(checkAnalysis(s.artifact, s.stage === "revised"))
    )
      issue();
  });
  if (
    a.artifacts.length &&
    a.attemptHistory[2]?.reference !== dataTask.unexpectedEvent.id
  )
    issue();
});
export function regionName(id: string) {
  return regions.find((r) => r.id === id)?.name ?? "لم تُحدد";
}
export function buildDataReport(attempt: AssessmentAttempt) {
  const report = buildEvidenceReport(
    dataAttemptSchema.parse(attempt),
    dataTask,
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
    sourceData: report.artifacts.map((s) => ({
      stage: s.stage,
      rows: scenarioRows(s.stage === "revised"),
    })),
    priorityChange:
      first && second
        ? {
            before: first.artifact.files.priority,
            after: second.artifact.files.priority,
            changed:
              first.artifact.files.priority !== second.artifact.files.priority,
          }
        : null,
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
    humanReview: {
      status: "required",
      criteria: [
        "مدى استناد التوصية إلى البيانات",
        "تبرير تغير القرار أو بقائه بعد التصحيح",
        "حدود الاستنتاج والمعلومات الإضافية",
      ],
      automaticSemanticReview: "not-implemented",
    },
    limits: dataTask.constraints,
  };
}
