import { z } from "zod";
import {
  attemptSchema,
  createAssessment,
  submitArtifact,
  buildEvidenceReport,
  type AssessmentTask,
  type Artifact,
} from "../assessment/attempt";
import {
  checkMail,
  emptyEmail,
  englishArtifactSchema,
} from "../english-task/mail";

export const fourStorageKey = "burhan:assessment:english-four-skills:v2";
export const fourRoute = "/tracks/english/tasks/four-skills";
export const fourTask = {
  trackId: "professional-english",
  taskId: "customer-service-four-skills",
  taskVersion: 2,
  difficulty: "beginner",
  title: "Professional English Assessment 2.0",
  scenarioData: {
    company: "Riwaq Home — Fictional Customer Service Company",
    customer: "Alex Morgan",
    orderId: "RW-2048",
    originalEmail:
      "Hello, my order RW-2048 has not arrived yet. Could you explain the delay and let me know when I should expect delivery? Thank you, Alex.",
    orderStatus: "The parcel is in transit and delayed at the sorting hub.",
    deliveryDate: "2026-12-03",
    policy:
      "Acknowledge the inconvenience. Explain the known shipment status without inventing details. Give December 3, 2026 as an estimate, never a guarantee. Follow up by reply in the same email thread. Do not invent compensation or request payment details.",
  },
  requirements: [
    "Reading ثم البريد الأول ثم Listening ثم البريد المعدل ثم Speaking وتقرير الأدلة.",
    "الفحوص البنيوية لا تقيم اللغة أو النطق؛ المراجعة البشرية مطلوبة.",
  ],
  constraints: [
    "محاولة غير مراقبة وقابلة للتعديل محليًا؛ لا إثبات هوية أو شهادة أو CEFR.",
    "الصوت محلي؛ التحقق من أهلية الشهادة يتيح إرسال نسخة مؤقتة بموافقة صريحة، دون تضمينها في الحساب أو JSON أو إرسالها للمراجعين.",
  ],
  evaluationRules: [
    "parts",
    "lengths",
    "order",
    "date",
    "resolution",
    "options",
  ].map((id) => ({ id, label: id })),
  unexpectedEvent: {
    id: "listening-unlocked-v2",
    text: "تُفتح مرحلة الاستماع بعد تثبيت البريد الأول، ويظهر نصها بعد تثبيت إجابات الاستماع.",
    requirements: [],
  },
} satisfies AssessmentTask;
export const readingQuestions = [
  {
    id: "order",
    label: "What is the order reference?",
    options: ["RW-2048", "RW-2408", "RW-2084"],
  },
  {
    id: "date",
    label: "What is the original estimated delivery date?",
    options: ["December 2, 2026", "December 3, 2026", "December 4, 2026"],
  },
  {
    id: "followup",
    label: "How should Alex follow up?",
    options: [
      "Reply in the same email thread",
      "Send payment details",
      "Start a public post",
    ],
  },
] as const;
export const listeningQuestions = [
  {
    id: "date",
    label: "What is the new estimated delivery date?",
    options: ["December 3", "December 7", "December 9"],
  },
  {
    id: "wait",
    label: "Can Alex wait for the delivery?",
    options: ["Yes", "No", "Not mentioned"],
  },
  {
    id: "refund",
    label: "Which refund option is available?",
    options: ["No refund", "Partial refund", "Full refund"],
  },
] as const;
const readingAnswersSchema = z
  .object({
    order: z.enum(["", ...readingQuestions[0].options]),
    date: z.enum(["", ...readingQuestions[1].options]),
    followup: z.enum(["", ...readingQuestions[2].options]),
  })
  .strict();
export const listeningAnswersSchema = z
  .object({
    date: z.enum(["", ...listeningQuestions[0].options]),
    wait: z.enum(["", ...listeningQuestions[1].options]),
    refund: z.enum(["", ...listeningQuestions[2].options]),
  })
  .strict();
export type ReadingAnswers = z.infer<typeof readingAnswersSchema>;
export type ListeningAnswers = z.infer<typeof listeningAnswersSchema>;
const resultSchema = z
  .object({
    correct: z.number().int().min(0).max(3),
    total: z.literal(3),
    outcomes: z.array(z.boolean()).length(3),
    submittedAt: z.iso.datetime(),
  })
  .strict()
  .refine((s) => s.outcomes.filter(Boolean).length === s.correct);
export const updateSchema = z
  .object({
    transcript: z.string().max(1000),
    estimatedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    options: z.tuple([z.literal("wait"), z.literal("refund")]),
  })
  .strict();
export const recordingSchema = z
  .object({
    id: z.uuid(),
    duration: z.number().min(30).max(60),
    bytes: z
      .number()
      .int()
      .positive()
      .max(10 * 1024 * 1024),
    format: z.enum(["mp3", "m4a", "wav", "webm"]),
    mime: z.enum(["audio/mpeg", "audio/mp4", "audio/wav", "audio/webm"]),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    savedAt: z.iso.datetime(),
    storage: z.literal("local-only"),
    humanReview: z.literal("pending"),
  })
  .strict()
  .refine(
    (s) =>
      ({
        mp3: "audio/mpeg",
        m4a: "audio/mp4",
        wav: "audio/wav",
        webm: "audio/webm",
      })[s.format] === s.mime,
  );
const fourBaseSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.uuid(),
    taskVersion: z.literal(2),
    phase: z.enum([
      "reading",
      "initial-writing",
      "listening",
      "revised-writing",
      "speaking",
      "report",
    ]),
    writing: attemptSchema,
    readingDraft: readingAnswersSchema,
    reading: z
      .object({ answers: readingAnswersSchema, result: resultSchema })
      .strict()
      .nullable(),
    listeningDraft: listeningAnswersSchema,
    listening: z
      .object({
        answers: listeningAnswersSchema,
        result: resultSchema,
        update: updateSchema,
      })
      .strict()
      .nullable(),
    speaking: recordingSchema.nullable(),
  })
  .strict();
export const phases = [
  "reading",
  "initial-writing",
  "listening",
  "revised-writing",
  "speaking",
  "report",
] as const;
export type FourAttempt = z.infer<typeof fourBaseSchema>;
export type RecordingMetadata = z.infer<typeof recordingSchema>;
export function readingOutcomes(a: ReadingAnswers) {
  return [
    a.order === "RW-2048",
    a.date === "December 3, 2026",
    a.followup === "Reply in the same email thread",
  ];
}
export function score(outcomes: boolean[], at: string) {
  return {
    correct: outcomes.filter(Boolean).length,
    total: 3 as const,
    outcomes,
    submittedAt: at,
  };
}
const equal = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export const fourAttemptSchema = fourBaseSchema.superRefine((a, ctx) => {
  const fail = () =>
    ctx.addIssue({
      code: "custom",
      message: "تسلسل اختبار المهارات الأربع أو أدلته غير صالح.",
    });
  const n = phases.indexOf(a.phase),
    w = a.writing;
  if (
    a.id !== w.id ||
    w.taskId !== fourTask.taskId ||
    w.taskVersion !== 2 ||
    w.trackId !== fourTask.trackId ||
    w.difficulty !== "beginner"
  )
    fail();
  if (
    n >= 1 !== !!a.reading ||
    n >= 3 !== !!a.listening ||
    (n === 5 && !a.speaking) ||
    (n < 4 && a.speaking)
  )
    fail();
  if (w.artifacts.length !== (n < 2 ? 0 : n < 4 ? 1 : 2)) fail();
  if (n === 0 && (!equal(w.draft, emptyEmail) || w.rationale !== "")) fail();
  if (
    a.reading &&
    (!equal(a.reading.answers, a.readingDraft) ||
      !equal(a.reading.result.outcomes, readingOutcomes(a.reading.answers)) ||
      a.reading.result.submittedAt < w.startedAt)
  )
    fail();
  if (
    a.listening &&
    (!equal(a.listening.answers, a.listeningDraft) ||
      a.listening.result.submittedAt < w.artifacts[0]?.savedAt)
  )
    fail();
  if (!a.listening && Object.values(a.listeningDraft).some(Boolean) && n < 2)
    fail();
  for (const artifact of [w.draft, ...w.artifacts.map((s) => s.artifact)])
    if (!englishArtifactSchema.safeParse(artifact).success) fail();
  w.artifacts.forEach((s, i) => {
    if (!englishArtifactSchema.safeParse(s.artifact).success) return;
    const expected = checkMail(s.artifact, {
      date:
        i === 0
          ? fourTask.scenarioData.deliveryDate
          : (a.listening?.update.estimatedDate ?? ""),
      revised: i === 1,
    });
    if (
      !equal(s.checks, expected) ||
      expected.slice(0, 2).some((c) => !c.passed)
    )
      fail();
  });
  if (
    w.artifacts.length &&
    w.attemptHistory[2]?.reference !== fourTask.unexpectedEvent.id
  )
    fail();
  if (n === 2 && !equal(w.draft, w.artifacts[0]?.artifact)) fail();
  if (
    a.reading &&
    w.artifacts[0] &&
    a.reading.result.submittedAt > w.artifacts[0].savedAt
  )
    fail();
  if (
    a.listening &&
    w.artifacts[1] &&
    a.listening.result.submittedAt > w.artifacts[1].savedAt
  )
    fail();
  // Recording time is device metadata, not a trusted cross-device/server clock.
});
export function createFour(id: string, at: string): FourAttempt {
  return fourAttemptSchema.parse({
    schemaVersion: 1,
    id,
    taskVersion: 2,
    phase: "reading",
    writing: createAssessment(fourTask, emptyEmail, id, at),
    readingDraft: { order: "", date: "", followup: "" },
    reading: null,
    listeningDraft: { date: "", wait: "", refund: "" },
    listening: null,
    speaking: null,
  });
}
export function lockReading(attempt: FourAttempt, at: string) {
  const a = fourAttemptSchema.parse(attempt);
  at = [z.iso.datetime().parse(at), a.writing.startedAt].sort().at(-1)!;
  if (a.phase !== "reading" || Object.values(a.readingDraft).some((v) => !v))
    throw new Error("أجب عن أسئلة القراءة الثلاثة قبل الاعتماد.");
  if (
    readingQuestions.some(
      (q) => !(q.options as readonly string[]).includes(a.readingDraft[q.id]),
    )
  )
    throw new Error("إجابة قراءة غير مدعومة.");
  return fourAttemptSchema.parse({
    ...a,
    phase: "initial-writing",
    reading: {
      answers: structuredClone(a.readingDraft),
      result: score(readingOutcomes(a.readingDraft), at),
    },
  });
}
export function writingChecks(a: FourAttempt) {
  return checkMail(a.writing.draft, {
    date:
      a.phase === "initial-writing"
        ? fourTask.scenarioData.deliveryDate
        : (a.listening?.update.estimatedDate ?? ""),
    revised: a.phase === "revised-writing",
  });
}
export function lockWriting(
  attempt: FourAttempt,
  checked: Artifact,
  checkedAt: string,
  at: string,
) {
  const a = fourAttemptSchema.parse(attempt);
  const previous = [
    a.writing.startedAt,
    a.reading?.result.submittedAt ?? "",
    a.listening?.result.submittedAt ?? "",
    ...a.writing.attemptHistory.map((e) => e.at),
  ]
    .sort()
    .at(-1)!;
  checkedAt = [z.iso.datetime().parse(checkedAt), previous].sort().at(-1)!;
  at = [z.iso.datetime().parse(at), checkedAt].sort().at(-1)!;
  if (
    !["initial-writing", "revised-writing"].includes(a.phase) ||
    !equal(a.writing.draft, checked)
  )
    throw new Error("أعد فحص البريد بعد آخر تعديل.");
  const checks = writingChecks(a);
  if (checks.slice(0, 2).some((c) => !c.passed))
    throw new Error(
      "أكمل Subject وGreeting وEmail Body وClosing ضمن حدود الأحرف قبل الاعتماد.",
    );
  if (a.writing.rationale.trim().length < 20)
    throw new Error("اكتب تبريرًا من 20 حرفًا على الأقل.");
  return fourAttemptSchema.parse({
    ...a,
    phase: a.phase === "initial-writing" ? "listening" : "speaking",
    writing: submitArtifact(
      a.writing,
      fourTask,
      checks,
      checked,
      checkedAt,
      at,
    ),
  });
}
export function attachSpeaking(
  attempt: FourAttempt,
  metadata: RecordingMetadata,
) {
  const a = fourAttemptSchema.parse(attempt);
  if (!["speaking", "report"].includes(a.phase))
    throw new Error("مرحلة التسجيل غير متاحة بعد.");
  return fourAttemptSchema.parse({
    ...a,
    speaking: recordingSchema.parse(metadata),
  });
}
export function finishFour(attempt: FourAttempt) {
  const a = fourAttemptSchema.parse(attempt);
  if (a.phase !== "speaking" || !a.speaking)
    throw new Error("احفظ تسجيلًا محليًا صالحًا أولًا.");
  return fourAttemptSchema.parse({ ...a, phase: "report" });
}
export const humanCriteria = [
  "الدقة الواقعية داخل الرسالتين",
  "وضوح اللغة",
  "النبرة المهنية",
  "كيفية عرض خيارات العميل",
  "مدى فهم المتحدث",
  "صحة ذكر الموعد المتوقع",
  "شرح الخيارات شفهيًا",
  "طلب تفضيل العميل",
];
export function buildFourReport(attempt: FourAttempt) {
  const a = fourAttemptSchema.parse(attempt);
  const writing = buildEvidenceReport(a.writing, fourTask);
  return {
    schemaVersion: 1,
    taskVersion: 2,
    attemptId: a.id,
    complete: a.phase === "report",
    reading: a.reading,
    writing: {
      ...writing,
      unexpectedEvent: a.listening
        ? { id: "listening-update-v2", text: a.listening.update.transcript }
        : null,
    },
    listening: a.listening,
    speaking: a.speaking,
    audioAvailability:
      "local original; never embedded in reports/account; optional consented temporary certificate verification; may be unavailable in this browser/account",
    humanReview: { status: "pending", criteria: humanCriteria },
    limits: fourTask.constraints,
  };
}
