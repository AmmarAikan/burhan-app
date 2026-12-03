export type PdfRow = { label: string; value: string };
export type PdfSection = { title: string; rows: PdfRow[] };
export type PdfModel = {
  title: string;
  id: string;
  complete: boolean;
  sections: PdfSection[];
};
const names: Record<string, string> = {
  trackId: "المسار",
  taskId: "المهمة",
  taskVersion: "إصدار المهمة",
  difficulty: "الصعوبة",
  attemptId: "معرّف المحاولة",
  id: "المعرّف",
  exportReference: "مرجع التصدير — ليس معرّف محاولة أصليًا",
  sample: "مثال اصطناعي ثابت للعرض",
  rationale: "تبرير القرار",
  explanation: "التفسير",
  stage: "النسخة",
  savedAt: "وقت التثبيت",
  checkedAt: "وقت الفحص",
  startedAt: "بداية المحاولة",
  completedAt: "وقت الإكمال",
  initial: "الأولى",
  revised: "المعدّلة",
  artifact: "المخرج",
  files: "ملفات المخرج",
  label: "الفحص",
  passed: "اجتياز الفحص",
  detail: "تفاصيل الفحص",
  reference: "مرجع الدليل",
  requirements: "المتطلبات",
  constraints: "القيود",
  scenarioData: "بيانات الحالة",
  sourceData: "بيانات المصدر",
  humanReview: "المراجعة البشرية",
  criteria: "معايير المراجعة",
  subject: "العنوان",
  greeting: "التحية",
  body: "المتن",
  signoff: "التوقيع",
  recommendation: "التوصية",
  priority: "الأولوية",
  limitations: "حدود الاستنتاج",
  first: "النسخة الأولى",
  second: "النسخة المعدّلة",
  answer: "إجابة المتابعة",
  question: "سؤال المتابعة",
  event: "الحدث",
  type: "النوع",
  at: "التوقيت",
  text: "النص",
  before: "قبل",
  after: "بعد",
  changed: "تغير",
  file: "الحقل أو الملف",
  lines: "فروق السطور",
  kind: "النوع",
  added: "مضاف",
  removed: "محذوف",
  same: "دون تغيير",
  complete: "اكتمال التسليم",
  name: "الاسم",
  title: "العنوان",
  date: "التاريخ",
  rows: "الصفوف",
  orders: "الطلبات",
  returns: "المرتجعات",
  net: "الصافي",
  rate: "المعدل",
  region: "المنطقة",
  reading: "القراءة",
  listening: "الاستماع",
  speaking: "التحدث",
  writing: "الكتابة",
  correct: "إجابات صحيحة",
  total: "الإجمالي",
  outcomes: "النتائج",
  submittedAt: "وقت التسليم",
  plan: "الخطة",
  plans: "الخطط",
  calculation: "الحسابات",
  tasks: "المهام",
  risks: "المخاطر",
  resources: "الموارد",
  budget: "الميزانية",
  cost: "التكلفة",
  finish: "الانتهاء",
  effortHours: "ساعات العمل",
  issues: "المشكلات",
  flow: "تدفق المستخدم",
  widgets: "عناصر الواجهة",
  designs: "التصاميم",
  evidence: "الأدلة",
  checks: "الفحوص",
  comparison: "المقارنة",
  northNet: "صافي الشمال",
  centralNet: "صافي الوسط",
  southNet: "صافي الجنوب",
  northRate: "معدل الشمال",
  centralRate: "معدل الوسط",
  southRate: "معدل الجنوب",
  totalRate: "المعدل الإجمالي",
  "initial-submitted": "تثبيت النسخة الأولى",
  "revised-submitted": "تثبيت النسخة المعدّلة",
  "event-revealed": "إظهار المستجد",
  started: "بدء المحاولة",
  beginner: "مبتدئ",
  intermediate: "متوسط",
  advanced: "متقدم",
  required: "تحتاج مراجعة بشرية",
  pending: "بانتظار المراجعة",
  status: "الحالة",
  source: "المصدر",
  host: "الجهاز",
  account: "الحساب الاصطناعي",
  summary: "ملخص السجل",
  time: "التوقيت",
  fields: "حقول السجل",
  alert: "التنبيه",
  recordKind: "نوع السجل",
  calculations: "الحسابات المشتقة",
  capacities: "قدرات الفريق",
  capacity: "القدرة",
  maximum: "الحد الأقصى",
  available: "المتاح",
  conflicts: "التعارضات",
  totalCost: "التكلفة الإجمالية",
  remainingBudget: "الميزانية المتبقية",
  originalBudgetVariance: "فرق الميزانية الأصلية",
  originalDeadlineVariance: "فرق الموعد الأصلي",
  baselineCompliant: "الالتزام بالحدود الأصلية",
  proposalRequired: "يتطلب موافقة على طلب تغيير",
  earliestFinish: "أقرب انتهاء وفق الاعتماديات",
  readyDay: "يوم توفر المورد",
  riskOrder: "ترتيب المخاطر",
  owner: "المسؤول",
  start: "البداية",
  end: "النهاية",
};
const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
function flatten(value: unknown, prefix = "", rows: PdfRow[] = []): PdfRow[] {
  if (value === undefined || value === null) return rows;
  if (Array.isArray(value)) {
    value.forEach((v, i) => flatten(v, `${prefix} · ${i + 1}`, rows));
    return rows;
  }
  if (typeof value === "object") {
    const object = Object.fromEntries(
      Object.entries(record(value)).filter(
        ([k]) =>
          ![
            "ownerUid",
            "email",
            "photoURL",
            "blob",
            "blobKey",
            "payloadJson",
          ].includes(k),
      ),
    );
    if (
      typeof object.id === "string" &&
      typeof object.source === "string" &&
      object.fields &&
      typeof object.time === "string"
    ) {
      rows.push({
        label: `${object.id} · ${object.time} · ${object.source}`,
        value: flatten(
          Object.fromEntries(
            Object.entries(object).filter(
              ([k]) => !["id", "time", "source"].includes(k),
            ),
          ),
        )
          .map((r) => `${r.label}: ${r.value}`)
          .join("\n"),
      });
      return rows;
    }
    if (
      typeof object.label === "string" &&
      (typeof object.passed === "boolean" || typeof object.pass === "boolean")
    ) {
      rows.push({
        label: [prefix, object.label].filter(Boolean).join(" · "),
        value: [
          (object.passed ?? object.pass) ? "اجتاز" : "لم يجتز",
          object.detail,
          object.reference ?? object.id,
        ]
          .filter((v) => v !== undefined && v !== "")
          .join(" · "),
      });
      return rows;
    }
    if (
      prefix &&
      !prefix.includes("ملفات المخرج") &&
      Object.values(object).every((v) => v === null || typeof v !== "object")
    ) {
      rows.push({
        label: prefix,
        value: Object.entries(object)
          .map(
            ([k, v]) =>
              `${names[k] ?? k}: ${typeof v === "boolean" ? (v ? "نعم" : "لا") : typeof v === "string" && ["stage", "status", "difficulty", "type"].includes(k) ? (names[v] ?? v) : (v ?? "—")}`,
          )
          .join(" · "),
      });
      return rows;
    }
    Object.entries(object).forEach(([k, v]) => {
      // Account identity, audio bytes and local device storage references never belong in an export.
      if (
        [
          "ownerUid",
          "email",
          "photoURL",
          "blob",
          "blobKey",
          "payloadJson",
        ].includes(k)
      )
        return;
      flatten(
        v,
        prefix ? `${prefix} / ${names[k] ?? k}` : (names[k] ?? k),
        rows,
      );
    });
    return rows;
  }
  let text =
    typeof value === "boolean" ? (value ? "نعم" : "لا") : String(value);
  if (
    typeof value === "string" &&
    !prefix.includes(names.files) &&
    [names.stage, names.status, names.difficulty, names.type].includes(
      prefix.split(" / ").at(-1) ?? "",
    )
  )
    text = names[value] ?? text;
  rows.push({ label: prefix || "القيمة", value: text || "—" });
  return rows;
}
function checksOf(value: unknown): { label: string; passed: boolean }[] {
  if (Array.isArray(value)) return value.flatMap(checksOf);
  const v = record(value);
  if (
    typeof v.label === "string" &&
    (typeof v.passed === "boolean" || typeof v.pass === "boolean")
  )
    return [{ label: v.label, passed: Boolean(v.passed ?? v.pass) }];
  return Object.values(v).flatMap((x) =>
    x && typeof x === "object" ? checksOf(x) : [],
  );
}
const titles: Record<string, string> = {
  web: "تطوير الويب — نموذج التسجيل",
  data: "تحليل بيانات العمليات",
  english: "الإنجليزية المهنية — البريد",
  four: "الإنجليزية المهنية — المهارات الأربع",
  soc: "تحقيق الأمن السيبراني SOC",
  uiux: "تصميم تجربة المستخدم",
  project: "إدارة مشروع منصة الفعاليات",
  marketing: "محاكاة التسويق الرقمي",
  adaptive: "محاكاة التسويق التكيفية",
  account: "تقرير أدلة الحساب",
};
export function makePdfModel(input: object, filename: string): PdfModel {
  const envelope = record(input),
    r = record(envelope.report ?? input),
    writing = record(r.writing),
    a = record(r.attempt),
    s = record(r.session);
  const main = Object.keys(writing).length ? writing : r;
  const originalId = r.attemptId ?? a.id ?? s.id ?? r.id;
  const id = String(originalId ?? filename.replace(/\.json$/, ""));
  const hint = filename.includes("four")
    ? "four"
    : (Object.keys(titles).find((k) => filename.includes("-" + k + "-")) ??
      "marketing");
  const title = titles[hint];
  const complete = Boolean(
    r.complete ??
    main.complete ??
    a.completedAt ??
    s.completedAt ??
    r.completedAt,
  );
  const checks = checksOf(main.artifacts ?? r.checks ?? r.facts ?? []);
  const unique = (passed: boolean) => [
    ...new Set(checks.filter((c) => c.passed === passed).map((c) => c.label)),
  ];
  const sections: PdfSection[] = [];
  const add = (title: string, value: unknown) => {
    const rows = flatten(value);
    if (rows.length) sections.push({ title, rows });
  };
  add("ملخص المحاولة", {
    sample: r.sample,
    ...(originalId ? { attemptId: id } : { exportReference: id }),
    trackId: main.trackId ?? r.trackId ?? title,
    taskId: main.taskId ?? r.taskId ?? title,
    taskVersion: main.taskVersion ?? r.taskVersion ?? a.key,
    difficulty: main.difficulty,
    complete,
    completedAt: r.completedAt ?? a.completedAt ?? s.completedAt,
    cloudSavedAt: envelope.cloudSavedAt,
    cloudRevision: envelope.cloudRevision,
  });
  add("بيانات المهمة ومتطلباتها", {
    scenarioData: main.scenarioData ?? r.scenarioData,
    sourceData: r.sourceData,
    requirements: main.requirements,
    constraints: main.constraints,
  });
  add(
    "نتائج الفحوص الموضوعية",
    main.evidence ?? r.checks ?? record(r.facts).checks,
  );
  add("القراءة والاستماع والتحدث", {
    reading: r.reading,
    listening: r.listening,
    speaking: r.speaking,
    audioAvailability: r.audioAvailability,
  });
  const artifacts = main.artifacts;
  if (Array.isArray(artifacts))
    artifacts.forEach((v, i) =>
      add(
        i === 0
          ? "النسخة الأولى — المخرجات والتبرير والفحوص"
          : "النسخة المعدّلة — المخرجات والتبرير والفحوص",
        (() => {
          const snapshot = record(v);
          const { checks: _, ...content } = snapshot;
          void _;
          return content;
        })(),
      ),
    );
  else {
    add("النسخة الأولى", a.first ?? s.first ?? r.first);
    add("النسخة المعدّلة", a.second ?? s.second ?? r.second);
  }
  add("المسودة الحالية — غير مثبتة", {
    draft: r.draft ?? main.draft,
    rationale: r.rationale ?? main.rationale,
  });
  add("المستجد", {
    unexpectedEvent: main.unexpectedEvent ?? r.unexpectedEvent,
    change: a.change ?? r.change,
  });
  add("الحسابات والتصميم والمقارنة", {
    // Full source outputs are already preserved above. Derived calculations add
    // evidence without repeating the same serialized plan/design a second time.
    calculations: Array.isArray(r.plans)
      ? r.plans.map((p) => {
          const c = record(record(p).calculation);
          return {
            stage: record(p).stage,
            totalCost: c.totalCost,
            finish: c.finish,
            effortHours: c.effortHours,
            remainingBudget: c.remainingBudget,
            originalBudgetVariance: c.originalBudgetVariance,
            originalDeadlineVariance: c.originalDeadlineVariance,
            baselineCompliant: c.baselineCompliant,
            proposalRequired: c.proposalRequired,
            earliestFinish: c.earliestFinish,
            readyDay: c.readyDay,
            capacities: c.capacities,
            conflicts: c.conflicts,
            rows: Array.isArray(c.rows)
              ? c.rows.map((row) => {
                  const t = record(row);
                  return {
                    id: t.id,
                    title: t.title,
                    owner: t.owner,
                    start: t.start,
                    end: t.end,
                    effortHours: t.effortHours,
                    cost: t.cost,
                  };
                })
              : undefined,
          };
        })
      : undefined,
    comparison: r.comparison,
    designChanges: r.designChanges,
    priorityChange: r.priorityChange,
    decisionChange: r.decisionChange,
  });
  const differences = main.differences ?? r.differences;
  if (Array.isArray(differences)) {
    const rows: PdfRow[] = differences.flatMap((d) => {
      const field = record(d),
        lines = Array.isArray(field.lines) ? field.lines.map(record) : [];
      const changed = lines.filter((l) => l.kind !== "same");
      const summary = `${changed.filter((l) => l.kind === "added").length} سطر مضاف، ${changed.filter((l) => l.kind === "removed").length} سطر محذوف. النسختان الكاملتان محفوظتان أعلاه.`;
      const detail = changed
        .map((l) => (l.kind === "added" ? "+ " : "− ") + String(l.text ?? ""))
        .join("\n");
      return [
        { label: String(field.file ?? "حقل"), value: summary },
        ...(detail && detail.length <= 1500
          ? [{ label: "تفاصيل السطور المتغيرة", value: detail }]
          : detail
            ? [
                {
                  label: "مرجع المقارنة الكاملة",
                  value:
                    "المحتوى طويل؛ راجع هذا الحقل في النسخة الأولى والمعدّلة أعلاه، أو نزّل JSON الذي يحتفظ بفروق كل السطور.",
                },
              ]
            : []),
      ];
    });
    if (rows.length) sections.push({ title: "الفروق بين النسختين", rows });
  }
  add("إجابة المتابعة", {
    question: a.question ?? s.question ?? r.question,
    answer: a.answer ?? s.answer ?? r.answer,
  });
  add("الأدلة وسجل المحاولة", {
    attemptHistory: main.attemptHistory ?? r.attemptHistory,
    startedAt: a.startedAt,
    firstSavedAt: record(a.first).savedAt,
    eventRevealedAt: record(a.change).revealedAt,
    secondSavedAt: record(a.second).savedAt,
    completedAt: a.completedAt,
    reportChecks: main.reportChecks ?? r.reportChecks,
  });
  add(
    "نقاط مثبتة بالفحوص",
    unique(true).length
      ? unique(true)
      : "لا فحوص مجتازة مسجلة في هذا التقرير؛ لا يُستنتج مستوى مهني من التسليم.",
  );
  add(
    "مجالات التحسين",
    unique(false).length
      ? unique(false)
      : "لا إخفاقات ضمن نتائج الفحوص الموجودة. تظل جودة القرارات والمخرجات للمراجعة البشرية.",
  );
  add("المراجعة البشرية وحدود التقييم", {
    humanReview: r.humanReview,
    linguisticReview: r.linguisticReview,
    limits: r.limits ?? main.constraints,
    notice:
      "محاولة غير مراقبة وبيانات قابلة للتعديل. الفحوص الآلية محدودة ولا تثبت الهوية أو أصالة العمل أو الكفاءة المهنية. هذا تقرير أدلة وليس شهادة معتمدة أو قرار توظيف. لا يُضمّن الملف الصوت الشخصي ولا هوية الحساب الخاصة.",
  });
  return { title, id, complete, sections };
}
