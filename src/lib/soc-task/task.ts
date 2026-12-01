import { z } from "zod";
import {
  attemptSchema,
  buildEvidenceReport,
  sourceSchema,
  type Artifact,
  type AssessmentAttempt,
  type AssessmentTask,
  type ObjectiveCheck,
} from "../assessment/attempt";
import { accounts, hosts, initialEvents, visibleEvents } from "./scenario";

export const verdicts = {
  "": "حدد التصنيف",
  benign: "نشاط متوقع / إيجابية كاذبة",
  suspicious: "نشاط مشبوه يحتاج تحقيقًا",
  incident: "حادث محتمل يستحق التصعيد",
  inconclusive: "أدلة غير كافية للتصنيف",
} as const;
export const severities = {
  "": "حدد الخطورة",
  low: "منخفضة",
  medium: "متوسطة",
  high: "مرتفعة",
  critical: "حرجة",
} as const;
const bounded = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => sourceSchema.safeParse(s).success);
const eventId = z.string().regex(/^(EVT|NEW)-\d{3}$/);
export const claimSchema = z
  .object({
    kind: z.enum(["observation", "inference", "assumption"]),
    text: bounded(500),
    evidenceIds: z.array(eventId).max(20),
  })
  .strict();
export const scopeSchema = z
  .object({
    host: z.enum(["", ...hosts]),
    account: z.enum(["", ...accounts]),
    basis: z.enum(["observed", "suspected"]),
    evidenceIds: z.array(eventId).max(20),
  })
  .strict();
export type SocClaim = z.infer<typeof claimSchema>;
export type SocScope = z.infer<typeof scopeSchema>;
const claimsSchema = z.array(claimSchema).max(8);
const scopesSchema = z.array(scopeSchema).max(6);
function jsonField<T extends z.ZodType>(schema: T) {
  return bounded(8000).refine((s) => {
    try {
      return schema.safeParse(JSON.parse(s)).success;
    } catch {
      return false;
    }
  }, "بنية البيانات المنظمة غير صالحة.");
}
export const socFilesSchema = z
  .object({
    evidence: bounded(1200),
    timeline: bounded(1200),
    notes: bounded(2000),
    claims: jsonField(claimsSchema),
    scope: jsonField(scopesSchema),
    primaryVerdict: z.enum([
      "",
      "benign",
      "suspicious",
      "incident",
      "inconclusive",
    ]),
    backupVerdict: z.enum([
      "",
      "benign",
      "suspicious",
      "incident",
      "inconclusive",
    ]),
    primaryEvidence: bounded(1200),
    backupEvidence: bounded(1200),
    severity: z.enum(["", "low", "medium", "high", "critical"]),
    response: bounded(2000),
    responseEvidence: bounded(1200),
    missing: bounded(1200),
    reason: bounded(1200),
    change: bounded(1200),
  })
  .strict();
export const socArtifactSchema = z
  .object({ kind: z.literal("soc-triage"), files: socFilesSchema })
  .strict();
export type SocFiles = z.infer<typeof socFilesSchema>;
export function ids(value: string) {
  return value.trim() ? value.trim().split(/[\s,،]+/) : [];
}
export function readSoc(artifact: Artifact) {
  const { files } = socArtifactSchema.parse(artifact);
  return {
    files,
    evidence: ids(files.evidence),
    timeline: ids(files.timeline),
    claims: claimsSchema.parse(JSON.parse(files.claims)),
    scope: scopesSchema.parse(JSON.parse(files.scope)),
  };
}
export const socStorageKey = "burhan:assessment:soc-triage:v1";
export const emptySoc: Artifact = {
  kind: "soc-triage",
  files: {
    evidence: "",
    timeline: "",
    notes: "",
    claims: JSON.stringify(
      ["observation", "inference", "assumption"].map((kind) => ({
        kind,
        text: "",
        evidenceIds: [],
      })),
    ),
    scope: JSON.stringify([
      { host: "", account: "", basis: "observed", evidenceIds: [] },
    ]),
    primaryVerdict: "",
    backupVerdict: "",
    primaryEvidence: "",
    backupEvidence: "",
    severity: "",
    response: "",
    responseEvidence: "",
    missing: "",
    reason: "",
    change: "",
  },
};
export const socTask = {
  trackId: "cyber",
  taskId: "soc-triage",
  taskVersion: 1,
  difficulty: "beginner",
  title: "SOC Alert Triage & Incident Investigation",
  scenarioData: {
    company: "رِواق للتقنية — شركة افتراضية",
    role: "SOC Analyst L1",
    date: "2026-11-10",
    timezone: "UTC",
    source: "سجلات اصطناعية موحدة من Windows Security وEDR وFirewall وDNS",
    initialEvents: JSON.stringify(initialEvents),
  },
  requirements: [
    "افحص التنبيهين وحدد السجلات ذات العلاقة؛ لا تفترض أن كل فشل دخول أو PowerShell نشاط خبيث.",
    "كوّن خطًا زمنيًا من ثلاثة أحداث مختارة على الأقل، حسب وقت الحدث UTC لا ترتيب وصول السجلات.",
    "اكتب ملاحظة مرصودة واستنتاجًا وافتراضًا مميزًا بوضوح؛ اربط الملاحظات والاستنتاجات بسجلات مختارة.",
    "حدد نطاق الأجهزة والحسابات مع دليل مشترك لكل زوج؛ رصد الحساب في سجل لا يعني ثبوت اختراقه.",
    "صنف كل تنبيه واربطه بأدلته، وقدّر خطورة الحالة مع تبرير لا يقل عن 20 حرفًا.",
    "اقترح احتواءً أو تصعيدًا مناسبًا لدور L1، واربطه بالأدلة، واذكر المعلومات الناقصة قبل الجزم.",
    "بعد المستجد، راجع الأدلة ووضح ما الذي تغير ولماذا رفعت الخطورة أو خفضتها أو أبقيتها.",
  ],
  constraints: [
    "الفحوص حتمية للمعرفات والروابط والترتيب واكتمال الحقول فقط. لا تقيس جودة التحقيق أو صحة التبرير أو ملاءمة الاستجابة؛ المراجعة المهنية بشرية.",
    "جميع الأسماء والسجلات اصطناعية؛ عناوين IP للتوثيق ونطاقات .example. لا اتصال بالأجهزة أو النطاقات ولا تنفيذ لأوامر الاحتواء.",
    "الأوقات UTC كما وردت في السجلات؛ تزامن ساعات المصادر غير مثبت، والترابط الزمني وحده لا يثبت السببية أو هوية الفاعل.",
    "الحفظ المحلي قابل للتعديل والمحاكاة غير مراقبة. بيانات المستجد محلية وليست سر اختبار محميًا من فحص الشيفرة. لا شهادة أو إثبات هوية أو قرار توظيف.",
    "لا تُجمع سجلات حقيقية ولا ترسل البيانات إلى Gemini. حفظ الحساب اختياري بعد مراجعتك؛ لا تدخل أسرارًا أو بيانات شخصية.",
  ],
  evaluationRules: [
    { id: "evidence", label: "اختيار ثلاثة معرفات سجلات صالحة دون تكرار" },
    {
      id: "timeline-links",
      label: "الخط الزمني مرتبط بثلاثة أدلة مختارة على الأقل دون تكرار",
    },
    { id: "timeline-order", label: "ترتيب الخط الزمني حسب وقت الحدث" },
    {
      id: "claim-types",
      label: "تمييز الملاحظة والاستنتاج والافتراض واكتمال نصوصها",
    },
    {
      id: "claim-links",
      label: "مراجع الملاحظات والاستنتاجات من الأدلة المختارة",
    },
    {
      id: "scope",
      label: "الجهاز والحساب ومراجعهما المشتركة موجودة في السجلات",
    },
    { id: "primary", label: "تصنيف ALERT-101 مع سجل مرتبط به" },
    { id: "backup", label: "تصنيف ALERT-102 مستقلًا مع سجل مرتبط به" },
    { id: "decision", label: "تحديد الخطورة واكتمال تبريرها طولًا" },
    { id: "response", label: "اكتمال خطة الاستجابة ووجود مراجع مختارة" },
    { id: "missing", label: "اكتمال المعلومات الناقصة طولًا" },
    {
      id: "revision",
      label: "تفسير مراجعة القرار وربطه بسجل جديد",
      revisedOnly: true,
    },
  ],
  unexpectedEvent: {
    id: "soc-late-telemetry-v1",
    text: "وصلت سجلات متأخرة وسياقات تحقق من فريقَي الدعم والنسخ. قد تفسر بعض النشاط، لكنها لا تجعل كل نشاط الجهاز معتمدًا. افصل كل عملية وجلسة، وحدّث خطك الزمني وتصنيفك وخطة الاستجابة.",
    requirements: [
      "راجع السجلات NEW-001 إلى NEW-006 ولا تخلط وقت وصولها بوقت حدوثها.",
      "ميز النشاط المصرح عن النشاط الذي لم يشمله التغيير؛ اشرح أثر ذلك على القرار وحدود اليقين.",
    ],
  },
} as const satisfies AssessmentTask;

function allReferences(artifact: Artifact) {
  const d = readSoc(artifact);
  return [
    ...d.evidence,
    ...d.timeline,
    ...ids(d.files.primaryEvidence),
    ...ids(d.files.backupEvidence),
    ...ids(d.files.responseEvidence),
    ...d.claims.flatMap((c) => c.evidenceIds),
    ...d.scope.flatMap((s) => s.evidenceIds),
  ];
}
export function checkSoc(
  artifact: Artifact,
  revised: boolean,
): ObjectiveCheck[] {
  const d = readSoc(artifact),
    f = d.files,
    events = visibleEvents(revised);
  const map = new Map(events.map((e) => [e.id, e]));
  const unique = (values: string[]) => new Set(values).size === values.length;
  const links = (values: string[]) =>
    values.length > 0 &&
    unique(values) &&
    values.every((id) => map.has(id) && d.evidence.includes(id));
  const alertLinked = (text: string, alert: string) =>
    links(ids(text)) && ids(text).some((id) => map.get(id)?.alert === alert);
  const outcomes = [
    d.evidence.length >= 3 &&
      unique(d.evidence) &&
      d.evidence.every((id) => map.has(id)),
    d.timeline.length >= 3 && links(d.timeline),
    d.timeline.length >= 3 &&
      d.timeline.every(
        (id, i) =>
          map.has(id) &&
          (!i ||
            (!!map.get(d.timeline[i - 1]) &&
              map.get(d.timeline[i - 1])!.time <= map.get(id)!.time)),
      ),
    ["observation", "inference", "assumption"].every((k) =>
      d.claims.some((c) => c.kind === k),
    ) && d.claims.every((c) => c.text.trim().length >= 10),
    d.claims.length > 0 &&
      d.claims.every(
        (c) =>
          (c.kind === "assumption" && !c.evidenceIds.length) ||
          links(c.evidenceIds),
      ),
    d.scope.length > 0 &&
      d.scope.every(
        (s) =>
          s.host &&
          s.account &&
          links(s.evidenceIds) &&
          s.evidenceIds.some(
            (id) =>
              map.get(id)?.host === s.host &&
              map.get(id)?.account === s.account,
          ),
      ),
    !!f.primaryVerdict && alertLinked(f.primaryEvidence, "ALERT-101"),
    !!f.backupVerdict && alertLinked(f.backupEvidence, "ALERT-102"),
    !!f.severity && f.reason.trim().length >= 20,
    f.response.trim().length >= 20 && links(ids(f.responseEvidence)),
    f.missing.trim().length >= 20,
    ...(revised
      ? [
          f.change.trim().length >= 20 &&
            d.evidence.some((id) => id.startsWith("NEW-")) &&
            d.claims.some((c) =>
              c.evidenceIds.some((id) => id.startsWith("NEW-")),
            ),
        ]
      : []),
  ];
  return socTask.evaluationRules
    .filter((r) => revised || !("revisedOnly" in r && r.revisedOnly))
    .map((r, i) => ({
      id: r.id,
      label: r.label,
      passed: Boolean(outcomes[i]),
      detail: outcomes[i]
        ? "استوفى الشرط البنيوي المعلن؛ جودة المعنى والقرار تحتاج مراجعة بشرية."
        : "لم يستوفِ الشرط المعلن؛ راجع المعرفات والروابط والترتيب واكتمال الحقول. لا حكم آلي على جودة التحقيق.",
    }));
}

export const socAttemptSchema = attemptSchema.superRefine((a, ctx) => {
  const issue = () =>
    ctx.addIssue({
      code: "custom",
      message: "محاولة SOC أو مراجعها أو نتائج فحوصها غير صالحة.",
    });
  if (
    a.trackId !== socTask.trackId ||
    a.taskId !== socTask.taskId ||
    a.taskVersion !== 1 ||
    a.difficulty !== "beginner"
  )
    issue();
  const validate = (artifact: Artifact, revised: boolean) => {
    if (!socArtifactSchema.safeParse(artifact).success) {
      issue();
      return false;
    }
    const allowed = new Set(visibleEvents(revised).map((e) => e.id));
    if (allReferences(artifact).some((id) => !allowed.has(id))) issue();
    return true;
  };
  if (
    validate(a.draft, a.artifacts.length > 0) &&
    a.artifacts.length < 2 &&
    a.rationale !== a.draft.files.reason
  )
    issue();
  for (const s of a.artifacts)
    if (validate(s.artifact, s.stage === "revised")) {
      if (
        JSON.stringify(s.checks) !==
          JSON.stringify(checkSoc(s.artifact, s.stage === "revised")) ||
        s.rationale !== s.artifact.files.reason.trim()
      )
        issue();
    }
  if (
    a.artifacts.length &&
    a.attemptHistory[2]?.reference !== socTask.unexpectedEvent.id
  )
    issue();
});
export const fieldLabels: Record<string, string> = {
  evidence: "الأدلة المختارة",
  timeline: "التسلسل الزمني",
  notes: "ملاحظات مساحة العمل",
  claims: "الملاحظات والاستنتاجات والافتراضات",
  scope: "نطاق الأجهزة والحسابات",
  primaryVerdict: "تصنيف ALERT-101",
  backupVerdict: "تصنيف ALERT-102",
  primaryEvidence: "أدلة ALERT-101",
  backupEvidence: "أدلة ALERT-102",
  severity: "الخطورة",
  response: "خطة الاستجابة",
  responseEvidence: "أدلة الاستجابة",
  missing: "المعلومات الناقصة",
  reason: "تبرير القرار",
  change: "تفسير المراجعة",
};
export function buildSocReport(attempt: AssessmentAttempt) {
  const report = buildEvidenceReport(socAttemptSchema.parse(attempt), socTask);
  const [first, second] = report.artifacts;
  const before = first ? readSoc(first.artifact) : null,
    after = second ? readSoc(second.artifact) : null;
  return {
    ...report,
    draft: report.complete ? null : readSoc(attempt.draft),
    sourceData: [
      { stage: "initial", events: initialEvents },
      ...(first ? [{ stage: "revised", events: visibleEvents(true) }] : []),
    ],
    investigations: report.artifacts.map((s) => ({
      stage: s.stage,
      ...readSoc(s.artifact),
      eventReferences: readSoc(s.artifact).evidence.map((id) => ({
        id,
        reference: `burhan:soc-triage:v1/${id}`,
        record: visibleEvents(s.stage === "revised").find((e) => e.id === id)!,
      })),
    })),
    decisionChange:
      before && after
        ? {
            severity: {
              before: before.files.severity,
              after: after.files.severity,
            },
            primary: {
              before: before.files.primaryVerdict,
              after: after.files.primaryVerdict,
            },
            backup: {
              before: before.files.backupVerdict,
              after: after.files.backupVerdict,
            },
            addedEvidence: after.evidence.filter(
              (id) => !before.evidence.includes(id),
            ),
            removedEvidence: before.evidence.filter(
              (id) => !after.evidence.includes(id),
            ),
          }
        : null,
    reportChecks: [
      { id: "versions", label: "وجود نسختين مستقلتين", passed: !!second },
      {
        id: "checks",
        label: "إعادة حساب الفحوص من النسخ المسجلة",
        passed: report.artifacts.every(
          (s) =>
            JSON.stringify(s.checks) ===
            JSON.stringify(checkSoc(s.artifact, s.stage === "revised")),
        ),
      },
    ],
    humanReview: {
      status: "required",
      automaticSemanticReview: "not-implemented",
      criteria: [
        "دقة ربط الجلسات والعمليات ومناقشة البدائل",
        "تجنب الإيجابيات الكاذبة والتمييز بين ما رُصد وما استُنتج",
        "تناسب الخطورة والاحتواء والتصعيد مع الأدلة ودور L1",
        "تفسير المستجد والمعلومات الناقصة وحدود الثقة",
      ],
    },
    limits: socTask.constraints,
  };
}
