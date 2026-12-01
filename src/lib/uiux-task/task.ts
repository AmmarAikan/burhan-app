import { z } from "zod";
import {
  attemptSchema,
  sourceSchema,
  buildEvidenceReport,
  submitArtifact,
  type Artifact,
  type AssessmentAttempt,
  type AssessmentTask,
} from "../assessment/attempt";

export const uiuxRoute = "/tracks/design/tasks/event-registration";
export const uiuxStorageKey = "burhan:assessment:uiux-event-registration:v1";
export const initialEvidence = [
  {
    id: "E1",
    text: "دفعة اصطناعية: 100 جلسة بدأت التسجيل؛ 46 وصلت إلى تأكيد النجاح. لا تثبت هذه النسبة سبب المغادرة.",
  },
  {
    id: "E2",
    text: "28 جلسة غادرت في جزء البيانات الإضافية: العنوان البريدي والمسمى الوظيفي واسم الشركة. البيانات مجمعة وليست تجربة سببية.",
  },
  {
    id: "E3",
    text: "17 جلسة ضغطت زر الإرسال مرة أخرى بعد الإرسال الأول. لم تعرض النسخة الحالية تأكيدًا واضحًا.",
  },
  {
    id: "E4",
    text: "12 جلسة أظهرت رسالة «بيانات غير صالحة» بجوار النموذج، دون تحديد الحقل الذي يحتاج إلى تصحيح.",
  },
  {
    id: "E5",
    text: "مقتطفات مقابلات اصطناعية مع 8 أشخاص: «أين أكمل؟»، «لماذا تحتاجون عنواني؟»، «هل سُجلت فعلًا؟». قد تتداخل الفئات والجلسات؛ لا تجمع الأرقام كأشخاص مختلفين.",
  },
] as const;
export const newEvidence = [
  {
    id: "N1",
    text: "دفعة اختبار مستقلة من 100 جلسة: 72 استخدمت الهاتف. تعثر بعض المشاركين مع عناصر بارتفاع 32px على عرض 360px؛ لا تعمم النتيجة على كل مستخدم.",
  },
  {
    id: "N2",
    text: "في جلسات المتابعة، لم يربط 5 من 8 مشاركين رسالة الخطأ بالحقل المتسبب. نحتاج اختبارًا فعليًا للتحقق من الحل الجديد.",
  },
] as const;
export const nodeKinds = {
  start: "بداية",
  step: "خطوة",
  decision: "قرار / تحقق",
  error: "خطأ وإعادة محاولة",
  success: "تأكيد النجاح",
} as const;
export const widgetKinds = {
  heading: "Heading",
  text: "Text",
  input: "Input",
  button: "Button",
  checkbox: "Checkbox",
  error: "Error Message",
  success: "Success Message",
} as const;
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const text = (max: number) => z.string().max(max);
export const issueSchema = z
  .object({
    id,
    problem: text(220),
    evidence: z
      .array(z.enum(["E1", "E2", "E3", "E4", "E5", "N1", "N2"]))
      .max(7),
    priority: z.number().int().min(1).max(6),
    need: text(200),
    proposal: text(260),
    assumption: text(200),
  })
  .strict();
export const nodeSchema = z
  .object({
    id,
    label: text(100),
    kind: z.enum(["start", "step", "decision", "error", "success"]),
    next: z.union([z.literal(""), id]),
    alternate: z.union([z.literal(""), id]),
  })
  .strict();
export const widgetSchema = z
  .object({
    id,
    type: z.enum([
      "heading",
      "text",
      "input",
      "button",
      "checkbox",
      "error",
      "success",
    ]),
    label: text(120),
    required: z.boolean(),
    inputType: z.enum(["text", "email"]),
    width: z.enum(["full", "half"]),
    height: z.enum(["compact", "comfortable"]),
    forField: z.union([z.literal(""), id]),
  })
  .strict();
const issues = z.array(issueSchema).max(6),
  flow = z.array(nodeSchema).max(12),
  widgets = z.array(widgetSchema).max(18);
export type Issue = z.infer<typeof issueSchema>;
export type FlowNode = z.infer<typeof nodeSchema>;
export type Widget = z.infer<typeof widgetSchema>;
function json<T extends z.ZodType>(schema: T) {
  return sourceSchema.refine((s) => {
    try {
      return schema.safeParse(JSON.parse(s)).success;
    } catch {
      return false;
    }
  }, "بيانات المحرر غير صالحة أو تجاوزت الحدود.");
}
export const uiuxArtifactSchema = z
  .object({
    kind: z.literal("uiux-design"),
    files: z
      .object({
        analysis: json(issues),
        flow: json(flow),
        wireframe: json(widgets),
        mobileColumns: z.enum(["1", "2"]),
        explanation: sourceSchema.refine((s) => s.length <= 1200),
      })
      .strict(),
  })
  .strict();
export const emptyUiux: Artifact = {
  kind: "uiux-design",
  files: {
    analysis: "[]",
    flow: "[]",
    wireframe: "[]",
    mobileColumns: "2",
    explanation: "",
  },
};
export function readDesign(a: Artifact) {
  const { files } = uiuxArtifactSchema.parse(a);
  return {
    issues: issues.parse(JSON.parse(files.analysis)),
    flow: flow.parse(JSON.parse(files.flow)),
    widgets: widgets.parse(JSON.parse(files.wireframe)),
    mobileColumns: Number(files.mobileColumns) as 1 | 2,
    explanation: files.explanation,
  };
}
export const uiuxTask = {
  trackId: "design",
  taskId: "event-registration",
  taskVersion: 1,
  difficulty: "beginner",
  title: "تصميم تجربة التسجيل في فعالية",
  scenarioData: {
    company: "مَلتقى — شركة فعاليات افتراضية",
    role: "UI/UX Designer",
    problem:
      "نموذج طويل، زر غير واضح، ترتيب مربك، أخطاء مبهمة وغياب تأكيد التسجيل.",
    initialEvidence: JSON.stringify(initialEvidence),
  },
  requirements: [
    "حلل المشكلات واربطها بالأدلة ورتب الأولويات والافتراضات.",
    "ابنِ User Flow وWireframe بنفسك ثم جرّبهما.",
    "ثبّت نسختين مستقلتين مع تفسير المراجعة.",
  ],
  constraints: [
    "بيانات اصطناعية ومحاولة غير مراقبة؛ لا إثبات هوية أو كفاءة مهنية.",
    "المعاينة منخفضة الدقة وسلوكها موحد؛ لا تسجيل حقيقي أو إرسال بيانات من النموذج.",
    "الفحوص بنيوية؛ الإبداع ووضوح التصميم وجودة البحث والوصول تحتاج مراجعة بشرية.",
  ],
  evaluationRules: [
    { id: "analysis", label: "مشكلات واحتياجات وتحسينات وافتراضات موثقة" },
    { id: "evidence", label: "مراجع أدلة معروفة ومسموحة في هذه المرحلة" },
    { id: "priority", label: "أولويات مرتبة دون تكرار" },
    {
      id: "flow",
      label: "تدفق مترابط من البداية إلى النجاح والخطأ، دون مسار مسدود",
    },
    {
      id: "widgets",
      label: "عناصر تسجيل معنونة مع تأكيد نجاح وخطأ مرتبط بحقل",
    },
    { id: "reason", label: "تبرير التصميم من 30 حرفًا على الأقل" },
    {
      id: "mobile",
      label: "إعداد جوال بعمود واحد وعناصر تفاعلية مريحة (48px)",
      revisedOnly: true,
    },
    {
      id: "revision",
      label: "ربط المراجعة بدليل جديد وإجراء تعديل محفوظ",
      revisedOnly: true,
    },
  ],
  unexpectedEvent: {
    id: "mobile-test-v1",
    text: "أظهرت بيانات الاختبار أن غالبية الزوار يستخدمون الهواتف، وأن بعضهم لا يستطيع إكمال التسجيل بسبب الحقول الصغيرة ورسائل الخطأ غير الواضحة.",
    requirements: [
      "راجع التدفق والتصميم ورسائل الخطأ، وفسر ما تغير استنادًا إلى N1/N2.",
    ],
  },
} satisfies AssessmentTask;
const unique = (a: string[]) => new Set(a).size === a.length;
export function flowValid(nodes: FlowNode[]) {
  if (
    !nodes.length ||
    !unique(nodes.map((n) => n.id)) ||
    nodes.some((n) => !n.label.trim())
  )
    return false;
  const starts = nodes.filter((n) => n.kind === "start"),
    successes = nodes.filter((n) => n.kind === "success");
  if (
    starts.length !== 1 ||
    !successes.length ||
    !nodes.some((n) => n.kind === "error")
  )
    return false;
  const map = new Map(nodes.map((n) => [n.id, n]));
  if (
    nodes.some((n) =>
      n.kind === "success"
        ? !!n.next || !!n.alternate
        : !n.next ||
          !map.has(n.next) ||
          (n.kind === "decision"
            ? !n.alternate || !map.has(n.alternate) || n.alternate === n.next
            : !!n.alternate),
    )
  )
    return false;
  const reachable = new Set<string>();
  function visit(key: string) {
    if (reachable.has(key)) return;
    reachable.add(key);
    const n = map.get(key);
    if (n?.next) visit(n.next);
    if (n?.alternate) visit(n.alternate);
  }
  visit(starts[0].id);
  if (reachable.size !== nodes.length) return false;
  const exits = new Set(successes.map((n) => n.id));
  for (let i = 0; i < nodes.length; i++)
    for (const n of nodes)
      if (exits.has(n.next) || exits.has(n.alternate)) exits.add(n.id);
  return exits.size === nodes.length;
}
export function checkUiux(a: Artifact, revised: boolean, before?: Artifact) {
  const d = readDesign(a),
    evidence = [...initialEvidence, ...(revised ? newEvidence : [])].map(
      (e) => e.id as string,
    );
  const interactive = d.widgets.filter((w) =>
    ["input", "button", "checkbox"].includes(w.type),
  );
  const results = [
    d.issues.length > 0 &&
      unique(d.issues.map((i) => i.id)) &&
      d.issues.every((i) =>
        [i.problem, i.need, i.proposal, i.assumption].every(
          (t) => t.trim().length >= 10,
        ),
      ),
    d.issues.length > 0 &&
      d.issues.every(
        (i) =>
          i.evidence.length > 0 &&
          unique(i.evidence) &&
          i.evidence.every((e) => evidence.includes(e)),
      ),
    d.issues.length > 0 &&
      d.issues
        .map((i) => i.priority)
        .sort((a, b) => a - b)
        .every((p, i) => p === i + 1),
    flowValid(d.flow),
    unique(d.widgets.map((w) => w.id)) &&
      d.widgets.every((w) => !!w.label.trim()) &&
      ["heading", "input", "button", "error", "success"].every((t) =>
        d.widgets.some((w) => w.type === t),
      ) &&
      d.widgets.some((w) => w.type === "input" && w.required) &&
      d.widgets
        .filter((w) => w.type === "error")
        .every((w) =>
          d.widgets.some((f) => f.type === "input" && f.id === w.forField),
        ) &&
      d.widgets.filter((w) => w.type !== "error").every((w) => !w.forField),
    d.explanation.trim().length >= 30,
    d.mobileColumns === 1 &&
      interactive.length > 0 &&
      interactive.every((w) => w.height === "comfortable"),
    !!before &&
      ["flow", "wireframe", "mobileColumns"].some(
        (k) => before.files[k] !== a.files[k],
      ) &&
      d.issues.some((i) => i.evidence.some((e) => e === "N1" || e === "N2")),
  ];
  return uiuxTask.evaluationRules.flatMap((rule, i) =>
    !revised && rule.revisedOnly
      ? []
      : [
          {
            id: rule.id,
            label: rule.label,
            passed: results[i],
            detail:
              "فحص بنيوي وإعدادات معلنة فقط؛ جودة التحليل والتصميم والوصول لا تُحسم آليًا.",
          },
        ],
  );
}
export const uiuxAttemptSchema = attemptSchema.superRefine((a, ctx) => {
  try {
    if (
      a.trackId !== uiuxTask.trackId ||
      a.taskId !== uiuxTask.taskId ||
      a.taskVersion !== 1 ||
      a.difficulty !== "beginner"
    )
      throw Error();
    uiuxArtifactSchema.parse(a.draft);
    if (a.artifacts.length < 2 && a.rationale !== a.draft.files.explanation)
      throw Error();
    for (const [i, s] of a.artifacts.entries()) {
      uiuxArtifactSchema.parse(s.artifact);
      const checks = checkUiux(s.artifact, i === 1, a.artifacts[0]?.artifact);
      if (
        JSON.stringify(s.checks) !== JSON.stringify(checks) ||
        checks.some((c) => !c.passed) ||
        s.rationale !== s.artifact.files.explanation.trim()
      )
        throw Error();
    }
    if (
      a.artifacts.length &&
      a.attemptHistory[2]?.reference !== uiuxTask.unexpectedEvent.id
    )
      throw Error();
  } catch {
    ctx.addIssue({
      code: "custom",
      message: "المحاولة أو النسخ المثبتة أو الفحوص غير متوافقة مع مهمة UI/UX.",
    });
  }
});
export function commitDesign(
  a: AssessmentAttempt,
  checked: Artifact,
  checkedAt: string,
  at: string,
) {
  a = uiuxAttemptSchema.parse(a);
  const checks = checkUiux(
    a.draft,
    a.artifacts.length === 1,
    a.artifacts[0]?.artifact,
  );
  if (checks.some((c) => !c.passed))
    throw Error("أكمل الفحوص البنيوية والتبرير قبل اعتماد التصميم.");
  const saved = submitArtifact(a, uiuxTask, checks, checked, checkedAt, at);
  if (saved.artifacts.length === 1)
    saved.draft = {
      ...saved.draft,
      files: { ...saved.draft.files, explanation: "" },
    };
  return uiuxAttemptSchema.parse(saved);
}
function changes<T extends { id: string }>(a: T[], b: T[]) {
  return {
    added: b.filter((x) => !a.some((y) => y.id === x.id)).map((x) => x.id),
    removed: a.filter((x) => !b.some((y) => y.id === x.id)).map((x) => x.id),
    edited: b
      .filter((x) =>
        a.some((y) => y.id === x.id && JSON.stringify(x) !== JSON.stringify(y)),
      )
      .map((x) => x.id),
    orderChanged: a.map((x) => x.id).join() !== b.map((x) => x.id).join(),
  };
}
export function buildUiuxReport(a: AssessmentAttempt) {
  a = uiuxAttemptSchema.parse(a);
  const report = buildEvidenceReport(a, uiuxTask),
    designs = a.artifacts.map((s) => ({
      stage: s.stage,
      rationale: s.rationale,
      ...readDesign(s.artifact),
    }));
  return {
    ...report,
    evaluationRules: uiuxTask.evaluationRules.filter(
      (r) => a.artifacts.length || !r.revisedOnly,
    ),
    sourceData: [
      ...initialEvidence,
      ...(a.artifacts.length ? newEvidence : []),
    ],
    draft: a.artifacts.length === 2 ? null : readDesign(a.draft),
    designs,
    designChanges:
      designs.length === 2
        ? {
            issues: changes(designs[0].issues, designs[1].issues),
            flow: changes(designs[0].flow, designs[1].flow),
            widgets: changes(designs[0].widgets, designs[1].widgets),
            mobileColumns: {
              before: designs[0].mobileColumns,
              after: designs[1].mobileColumns,
            },
          }
        : null,
    reportChecks: {
      independentVersions: designs.length === 2,
      reconstructable:
        designs.length === 2 &&
        designs.every((d) => !!d.flow.length && !!d.widgets.length),
    },
    humanReview: {
      status: "required",
      criteria: [
        "صحة تفسير الأدلة والتمييز بين الملاحظة والافتراض",
        "ملاءمة الأولويات والحقول لاحتياجات المستخدم",
        "وضوح التسميات والأخطاء والتأكيد وتجربة المسار الفعلي",
        "قابلية الاستخدام والوصول بلوحة المفاتيح والتقنيات المساعدة",
        "جودة المراجعة والبحث المطلوب مع مستخدمين حقيقيين؛ الإبداع ليس درجة آلية",
      ],
    },
  };
}
