import { z } from "zod";
import {
  attemptSchema,
  sourceSchema,
  submitArtifact,
  buildEvidenceReport,
  type Artifact,
  type AssessmentTask,
  type AssessmentAttempt,
} from "../assessment/attempt";

export const projectRoute = "/tracks/projects/tasks/event-platform";
export const projectStorageKey = "burhan:assessment:project-event-platform:v1";
export const phases = {
  requirements: "تحليل المتطلبات",
  design: "تصميم الواجهات",
  development: "التطوير",
  testing: "الاختبار",
  training: "التدريب",
  launch: "الإطلاق",
} as const;
export const team = [
  { id: "pm", name: "مدير المشروع — سليم", capacity: 4, rate: 40 },
  { id: "analyst", name: "محللة المتطلبات — نور", capacity: 4, rate: 40 },
  { id: "designer", name: "مصممة الواجهات — هدى", capacity: 4, rate: 50 },
  { id: "developer", name: "المطور — مازن", capacity: 6, rate: 60 },
  { id: "qa", name: "محلل الجودة — رامي", capacity: 4, rate: 35 },
  { id: "trainer", name: "مسؤولة التدريب — مها", capacity: 4, rate: 30 },
] as const;
export const memberSchema = z.enum([
  "pm",
  "analyst",
  "designer",
  "developer",
  "qa",
  "trainer",
]);
export type Member = z.infer<typeof memberSchema>;
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const txt = (n: number) => z.string().max(n);
const integer = (max: number) => z.number().int().min(0).max(max);
export const taskRowSchema = z
  .object({
    id,
    title: txt(100),
    deliverable: txt(220),
    phase: z.enum([
      "requirements",
      "design",
      "development",
      "testing",
      "training",
      "launch",
    ]),
    start: integer(120),
    days: integer(60),
    owner: memberSchema,
    hours: integer(8),
    fixedCost: integer(20000),
    dependencies: z.array(id).max(15),
    priority: z.number().int().min(1).max(16),
    milestone: z.boolean(),
    supplier: z.boolean(),
    scope: z.enum(["core", "optional"]),
  })
  .strict();
export const riskSchema = z
  .object({
    id,
    title: txt(180),
    probability: z.number().int().min(1).max(5),
    impact: z.number().int().min(1).max(5),
    response: txt(400),
    owner: memberSchema,
    rationale: txt(300),
    relatedTasks: z.array(id).max(16),
  })
  .strict();
const resourceSchema = z
  .object({
    pm: integer(8),
    analyst: integer(8),
    designer: integer(8),
    developer: integer(8),
    qa: integer(8),
    trainer: integer(8),
  })
  .strict();
const termsSchema = z
  .object({
    mode: z.enum(["original", "proposal"]),
    deadline: z.number().int().min(1).max(180),
    budget: integer(1000000),
    approvalNote: txt(800),
  })
  .strict();
export type ProjectRow = z.infer<typeof taskRowSchema>;
export type Risk = z.infer<typeof riskSchema>;
export type Resources = z.infer<typeof resourceSchema>;
export type Terms = z.infer<typeof termsSchema>;
const tasksSchema = z.array(taskRowSchema).max(16),
  risksSchema = z.array(riskSchema).max(8);
function json(schema: z.ZodType) {
  return sourceSchema.refine((s) => {
    try {
      return schema.safeParse(JSON.parse(s)).success;
    } catch {
      return false;
    }
  }, "بيانات المخطط غير صالحة أو تجاوزت الحدود.");
}
export const projectArtifactSchema = z
  .object({
    kind: z.literal("project-plan"),
    files: z
      .object({
        tasks: json(tasksSchema),
        risks: json(risksSchema),
        resources: json(resourceSchema),
        terms: json(termsSchema),
        assumptions: txt(1000),
        scopeChanges: txt(1000),
        explanation: txt(1200),
      })
      .strict(),
  })
  .strict();
export const defaultResources: Resources = {
  pm: 4,
  analyst: 4,
  designer: 4,
  developer: 6,
  qa: 4,
  trainer: 4,
};
export const emptyProject: Artifact = {
  kind: "project-plan",
  files: {
    tasks: "[]",
    risks: "[]",
    resources: JSON.stringify(defaultResources),
    terms: JSON.stringify({
      mode: "original",
      deadline: 30,
      budget: 18000,
      approvalNote: "",
    }),
    assumptions: "",
    scopeChanges: "",
    explanation: "",
  },
};
export function readProject(a: Artifact) {
  const f = projectArtifactSchema.parse(a).files;
  return {
    tasks: tasksSchema.parse(JSON.parse(f.tasks)),
    risks: risksSchema.parse(JSON.parse(f.risks)),
    resources: resourceSchema.parse(JSON.parse(f.resources)),
    terms: termsSchema.parse(JSON.parse(f.terms)),
    assumptions: f.assumptions,
    scopeChanges: f.scopeChanges,
    explanation: f.explanation,
  };
}
export type ProjectPlan = ReturnType<typeof readProject>;
export const projectTask = {
  trackId: "projects",
  taskId: "event-platform",
  taskVersion: 1,
  difficulty: "beginner",
  title: "إدارة مشروع إطلاق منصة فعاليات",
  scenarioData: {
    company: "مَدار — شركة فعاليات افتراضية",
    objective:
      "إطلاق منصة عربية لتصفح الفعاليات والتسجيل وتأكيد التسجيل ولوحة إدارة داخلية.",
    deadlineDay: 30,
    budgetUSD: 18000,
    stakeholders:
      "الراعي يريد إطلاقًا في يوم العمل 30؛ العمليات تريد تدريبًا قبل الإطلاق؛ الجودة تريد اختبار التسجيل والتأكيد؛ فريق الدعم يحتاج تسليمًا موثقًا. التحليلات المتقدمة اختيارية ويمكن التفاوض حول نطاقها.",
    supplier:
      "موصل الخدمة التقنية متاح من الحد الزمني 2. علّم المهام التي تعتمد عليه. لا اتصالات أو مدفوعات حقيقية.",
    reference:
      "تقديرات مرجعية قابلة للمراجعة: تحليل 8 ساعات، تصميم 12، تطوير 36، اختبار 12، تدريب 8. ليست حدًا آليًا لجودة التنفيذ؛ وثّق اختلاف تقديرك.",
    calendar:
      "أيام عمل نسبية من الحد 0؛ لا عطلات أو عمل منجز. بداية 0 ومدة 3 تعني نهاية 3؛ إشغال الموارد قبل النهاية فقط. كل مهمة لها مسؤول واحد وساعات ثابتة يوميًا، ولا يوجد توزيع تلقائي للموارد.",
    costing:
      "التكلفة = المدة × ساعات اليوم × سعر المورد + المصروف الثابت. المعالم صفر مدة وساعات ومصروف. الاحتياطي غير المصروف = الميزانية − مجموع التكاليف؛ لا يضاف احتمال الخطر إلى التكلفة تلقائيًا.",
  },
  requirements: [
    "مهام بمخرجات ومراحل واعتماديات ومسؤوليات وأولويات ومعلم إطلاق.",
    "جدول وموارد وتوزيع تكلفة وسجل مخاطر وافتراضات موثقة.",
    "نسخة أولى ثابتة ثم خطة معدلة ومفاضلات ومقارنة.",
  ],
  constraints: [
    "شركة وفريق وبيانات اصطناعية؛ لا إثبات هوية أو جودة قيادة آليًا.",
    "لا يفترض المحرك اعتماد أي طلب زيادة ميزانية أو تغيير موعد. الطلب يبقى مشروطًا بموافقة الراعي.",
    "الأزمة قبل بدء التنفيذ؛ لا أعمال منجزة يعاد احتسابها. تعديل تقديرات العمل والنطاق يحتاج مراجعة بشرية.",
  ],
  evaluationRules: [
    {
      id: "structure",
      label: "مخرجات المراحل الست ومعلم ومسؤوليات ومراجع صالحة",
    },
    { id: "graph", label: "اعتماديات صالحة وغير دائرية وترتيب زمني متسق" },
    { id: "resources", label: "لا تجاوز لقدرة الفريق أو تعارض ساعات يومية" },
    { id: "terms", label: "الخطة تحقق حدودها المعلنة؛ طلب التغيير غير معتمد" },
    { id: "risks", label: "سجل مخاطر مرتبط بالمهام مع استجابة وأولوية مبررة" },
    { id: "reason", label: "افتراضات وقرار ونطاق موثقة" },
    {
      id: "revision",
      label: "تعديل فعلي للخطة وتفسير الأزمة والمفاضلات",
      revisedOnly: true,
    },
  ],
  unexpectedEvent: {
    id: "supplier-capacity-v1",
    text: "قبل بدء التنفيذ، تأخر المورد التقني: الموصل لن يتاح قبل الحد الزمني 8 بدلًا من 2. انخفضت قدرة مازن إلى 3 ساعات يوميًا بدلًا من 6 طوال أفق الخطة. يطلب الراعي الحفاظ على إطلاق يوم 30. راجع النطاق والجدول وتوزيع العمل والمخاطر، أو وثّق تفاوضًا غير معتمد على الموعد أو الميزانية.",
    requirements: [
      "حدث القدرة اليومية وساعات المهام التابعة وتأثير التأخير.",
      "فسّر ما أبقيته أو غيرته والمعلومات والموافقات التي تحتاجها.",
    ],
  },
} satisfies AssessmentTask;
const unique = (v: string[]) => new Set(v).size === v.length;
export function calculateProject(p: ProjectPlan, revised: boolean) {
  const map = new Map(p.tasks.map((t) => [t.id, t]));
  const references =
    unique(p.tasks.map((t) => t.id)) &&
    p.tasks.every(
      (t) =>
        unique(t.dependencies) &&
        t.dependencies.every((d) => d !== t.id && map.has(d)),
    );
  const visiting = new Set<string>(),
    done = new Set<string>(),
    ordered: ProjectRow[] = [];
  let cycle = false;
  function visit(t: ProjectRow) {
    if (visiting.has(t.id)) {
      cycle = true;
      return;
    }
    if (done.has(t.id)) return;
    visiting.add(t.id);
    for (const d of t.dependencies) {
      const parent = map.get(d);
      if (parent) visit(parent);
    }
    visiting.delete(t.id);
    done.add(t.id);
    ordered.push(t);
  }
  p.tasks.forEach(visit);
  const readyDay = revised ? 8 : 2;
  const launches = p.tasks.filter((t) => t.phase === "launch" && t.milestone);
  const requiredForLaunch = new Set<string>();
  function includePrerequisites(key: string) {
    if (requiredForLaunch.has(key)) return;
    requiredForLaunch.add(key);
    for (const parent of map.get(key)?.dependencies ?? [])
      includePrerequisites(parent);
  }
  if (launches.length === 1) includePrerequisites(launches[0].id);
  const deliveryLinks =
    references &&
    !cycle &&
    launches.length === 1 &&
    p.tasks
      .filter((t) => t.scope === "core")
      .every((t) => requiredForLaunch.has(t.id));
  const earliest = new Map<string, number>();
  if (references && !cycle)
    for (const t of ordered)
      earliest.set(
        t.id,
        Math.max(
          t.supplier ? readyDay : 0,
          ...t.dependencies.map((d) => earliest.get(d)! + map.get(d)!.days),
        ),
      );
  const rows = p.tasks.map((t) => ({
    ...t,
    end: t.start + t.days,
    effortHours: t.days * t.hours,
    laborCost: t.days * t.hours * team.find((m) => m.id === t.owner)!.rate,
    cost:
      t.days * t.hours * team.find((m) => m.id === t.owner)!.rate + t.fixedCost,
    earliestStart: earliest.get(t.id) ?? null,
  }));
  const timing =
    references &&
    !cycle &&
    rows.every(
      (t) =>
        t.start >= (t.supplier ? readyDay : 0) &&
        t.dependencies.every(
          (d) => t.start >= map.get(d)!.start + map.get(d)!.days,
        ),
    );
  const conflicts: {
    member: Member;
    day: number;
    used: number;
    capacity: number;
  }[] = [];
  const capacities = team.map((m) => ({
    ...m,
    maximum: revised && m.id === "developer" ? 3 : m.capacity,
    available: p.resources[m.id],
  }));
  for (const m of capacities)
    for (let day = 0; day < 180; day++) {
      const used = rows
        .filter((t) => t.owner === m.id && t.start <= day && day < t.end)
        .reduce((s, t) => s + t.hours, 0);
      const capacity = Math.min(m.available, m.maximum);
      if (used > capacity)
        conflicts.push({ member: m.id, day, used, capacity });
    }
  const totalCost = rows.reduce((s, t) => s + t.cost, 0),
    finish = Math.max(0, ...rows.map((t) => t.end));
  return {
    rows,
    references,
    cycle,
    deliveryLinks,
    timing,
    capacities,
    conflicts,
    totalCost,
    finish,
    effortHours: rows.reduce((s, t) => s + t.effortHours, 0),
    remainingBudget: p.terms.budget - totalCost,
    originalBudgetVariance: totalCost - 18000,
    originalDeadlineVariance: finish - 30,
    baselineCompliant:
      p.tasks.length > 0 &&
      references &&
      !cycle &&
      timing &&
      deliveryLinks &&
      capacities.every((m) => m.available <= m.maximum) &&
      conflicts.length === 0 &&
      finish <= 30 &&
      totalCost <= 18000,
    proposalRequired: p.terms.mode === "proposal",
    earliestFinish:
      references && !cycle
        ? Math.max(0, ...rows.map((t) => earliest.get(t.id)! + t.days))
        : null,
    readyDay,
    riskOrder: [...p.risks]
      .map((r) => ({ ...r, score: r.probability * r.impact }))
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)),
  };
}
export function scheduleProject(a: Artifact, revised: boolean): Artifact {
  const p = readProject(a),
    c = calculateProject(p, revised);
  if (!c.references || c.cycle)
    throw Error("صحح مراجع الاعتماديات والدورات قبل الجدولة.");
  return {
    ...a,
    files: {
      ...a.files,
      tasks: JSON.stringify(
        p.tasks.map((t) => ({
          ...t,
          start: c.rows.find((r) => r.id === t.id)!.earliestStart!,
        })),
      ),
    },
  };
}
export function checkProject(a: Artifact, revised: boolean, first?: Artifact) {
  const p = readProject(a),
    c = calculateProject(p, revised);
  const results = [
    p.tasks.length > 0 &&
      c.references &&
      Object.keys(phases).every((phase) =>
        p.tasks.some(
          (t) =>
            t.phase === phase &&
            t.scope === "core" &&
            (phase === "launch" ? t.milestone : !t.milestone),
        ),
      ) &&
      p.tasks.some(
        (t) => t.milestone && t.phase === "launch" && t.dependencies.length > 0,
      ) &&
      p.tasks.every(
        (t) =>
          t.title.trim().length >= 3 &&
          t.deliverable.trim().length >= 10 &&
          (t.milestone
            ? t.days === 0 && t.hours === 0 && t.fixedCost === 0
            : t.days > 0 && t.hours > 0),
      ),
    c.references && !c.cycle && c.timing && c.deliveryLinks,
    c.capacities.every((m) => m.available <= m.maximum) &&
      c.conflicts.length === 0,
    c.finish <= p.terms.deadline &&
      c.totalCost <= p.terms.budget &&
      (p.terms.mode === "original"
        ? p.terms.deadline === 30 && p.terms.budget === 18000
        : p.terms.approvalNote.trim().length >= 30),
    p.risks.length > 0 &&
      unique(p.risks.map((r) => r.id)) &&
      p.risks.every(
        (r) =>
          r.title.trim().length >= 5 &&
          r.response.trim().length >= 20 &&
          r.rationale.trim().length >= 20 &&
          r.relatedTasks.length > 0 &&
          unique(r.relatedTasks) &&
          r.relatedTasks.every((id) => p.tasks.some((t) => t.id === id)),
      ),
    p.assumptions.trim().length >= 20 &&
      p.scopeChanges.trim().length >= 20 &&
      p.explanation.trim().length >= 40,
    !!first &&
      ["tasks", "resources", "risks", "terms"].some(
        (k) => a.files[k] !== first.files[k],
      ) &&
      p.explanation.trim().length >= 60,
  ];
  return projectTask.evaluationRules.flatMap((r, i) =>
    !revised && r.revisedOnly
      ? []
      : [
          {
            id: r.id,
            label: r.label,
            passed: results[i],
            detail:
              "فحص حسابي وبنيوي فقط؛ التقديرات وجودة القيادة والتفاوض والاستجابة للمراجعة البشرية.",
          },
        ],
  );
}
export const projectAttemptSchema = attemptSchema.superRefine((a, ctx) => {
  try {
    if (
      a.trackId !== "projects" ||
      a.taskId !== "event-platform" ||
      a.taskVersion !== 1 ||
      a.difficulty !== "beginner"
    )
      throw Error();
    projectArtifactSchema.parse(a.draft);
    if (a.artifacts.length < 2 && a.rationale !== a.draft.files.explanation)
      throw Error();
    for (const [i, s] of a.artifacts.entries()) {
      const checks = checkProject(
        s.artifact,
        i === 1,
        a.artifacts[0]?.artifact,
      );
      if (
        JSON.stringify(checks) !== JSON.stringify(s.checks) ||
        checks.some((c) => !c.passed) ||
        s.rationale !== s.artifact.files.explanation.trim()
      )
        throw Error();
    }
    if (
      a.artifacts.length &&
      a.attemptHistory[2]?.reference !== projectTask.unexpectedEvent.id
    )
      throw Error();
  } catch {
    ctx.addIssue({
      code: "custom",
      message: "خطة المشروع أو النسخ المثبتة أو فحوصها غير صالحة.",
    });
  }
});
export function commitProject(
  a: AssessmentAttempt,
  checked: Artifact,
  checkedAt: string,
  at: string,
) {
  a = projectAttemptSchema.parse(a);
  const checks = checkProject(
    a.draft,
    a.artifacts.length === 1,
    a.artifacts[0]?.artifact,
  );
  if (checks.some((c) => !c.passed))
    throw Error(
      "صحح الفحوص البنيوية والحسابية قبل تثبيت الخطة؛ التفاوض يحتاج طلبًا واضحًا.",
    );
  const saved = submitArtifact(a, projectTask, checks, checked, checkedAt, at);
  if (saved.artifacts.length === 1)
    saved.draft = {
      ...saved.draft,
      files: { ...saved.draft.files, explanation: "" },
    };
  return projectAttemptSchema.parse(saved);
}
function diff<T extends { id: string }>(a: T[], b: T[]) {
  return {
    added: b.filter((x) => !a.some((y) => y.id === x.id)).map((x) => x.id),
    removed: a.filter((x) => !b.some((y) => y.id === x.id)).map((x) => x.id),
    edited: b
      .filter((x) =>
        a.some((y) => y.id === x.id && JSON.stringify(x) !== JSON.stringify(y)),
      )
      .map((x) => x.id),
  };
}
export function buildProjectReport(a: AssessmentAttempt) {
  a = projectAttemptSchema.parse(a);
  const plans = a.artifacts.map((s, i) => {
    const plan = readProject(s.artifact);
    return {
      stage: s.stage,
      rationale: s.rationale,
      plan,
      calculation: calculateProject(plan, i === 1),
    };
  });
  return {
    ...buildEvidenceReport(a, projectTask),
    draft: a.artifacts.length < 2 ? readProject(a.draft) : null,
    plans,
    comparison:
      plans.length === 2
        ? {
            finish: {
              before: plans[0].calculation.finish,
              after: plans[1].calculation.finish,
            },
            cost: {
              before: plans[0].calculation.totalCost,
              after: plans[1].calculation.totalCost,
            },
            effort: {
              before: plans[0].calculation.effortHours,
              after: plans[1].calculation.effortHours,
            },
            resources: {
              before: plans[0].plan.resources,
              after: plans[1].plan.resources,
            },
            tasks: diff(plans[0].plan.tasks, plans[1].plan.tasks),
            risks: diff(plans[0].plan.risks, plans[1].plan.risks),
            scope: {
              before: plans[0].plan.scopeChanges,
              after: plans[1].plan.scopeChanges,
            },
            terms: { before: plans[0].plan.terms, after: plans[1].plan.terms },
          }
        : null,
    reportChecks: {
      independentBaselines: plans.length === 2,
      reconstructable:
        plans.length === 2 &&
        plans.every((p) => p.calculation.references && !p.calculation.cycle),
    },
    humanReview: {
      status: "required",
      criteria: [
        "واقعية تقديرات المدة والعمل والتكلفة وقدرة الموارد على الأدوار المسندة",
        "ملاءمة الاستجابة للمخاطر وأولوياتها",
        "المفاضلات في النطاق والتكلفة والموعد ووضوح حدود الموافقات",
        "جودة التواصل والتفاوض والقيادة وإدارة أصحاب المصلحة؛ لا تقيسها الفحوص الحتمية",
      ],
    },
  };
}
