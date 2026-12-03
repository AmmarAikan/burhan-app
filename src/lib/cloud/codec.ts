export { profilePreference, profileSchema, type Profile } from "./profile";
import { z } from "zod";
import {
  projectAttemptSchema,
  projectStorageKey,
  projectRoute,
  buildProjectReport,
} from "../project-task/task";
import {
  uiuxAttemptSchema,
  uiuxStorageKey,
  uiuxRoute,
  buildUiuxReport,
} from "../uiux-task/task";
import {
  fourAttemptSchema,
  fourStorageKey,
  fourRoute,
  buildFourReport,
} from "../english-four/task";
import {
  socAttemptSchema,
  socStorageKey,
  buildSocReport,
} from "../soc-task/task";
import { webAttemptSchema, webStorageKey, webTask } from "../web-task/task";
import {
  englishAttemptSchema,
  englishStorageKey,
  buildEnglishReport,
} from "../english-task/task";
import {
  dataAttemptSchema,
  dataStorageKey,
  buildDataReport,
} from "../data-task/task";
import {
  adaptiveStorageKey,
  attemptSchema as adaptiveSchema,
} from "../adaptive/attempt";
import { sessionSchema, STORAGE_KEY } from "../session";
import {
  buildEvidenceReport,
  type AssessmentAttempt,
} from "../assessment/attempt";
import { completedReport, reportFacts } from "../report";
import { evaluatePlan } from "../adaptive/plan";
import { cases, revisedLimits } from "../adaptive/cases";
export const kinds = [
  "project",
  "uiux",
  "web",
  "english",
  "english-four-skills",
  "data",
  "soc",
  "marketing-adaptive",
  "marketing-classic",
] as const;
export type AttemptKind = (typeof kinds)[number];
export const kindSchema = z.enum(kinds);
export const adapters = {
  project: {
    key: projectStorageKey,
    schema: projectAttemptSchema,
    title: "إدارة مشروع منصة الفعاليات",
    route: projectRoute,
  },
  uiux: {
    key: uiuxStorageKey,
    schema: uiuxAttemptSchema,
    title: "تصميم تجربة المستخدم UI/UX",
    route: uiuxRoute,
  },
  "english-four-skills": {
    key: fourStorageKey,
    schema: fourAttemptSchema,
    title: "الإنجليزية المهنية — المهارات الأربع",
    route: fourRoute,
  },
  soc: {
    key: socStorageKey,
    schema: socAttemptSchema,
    title: "تحقيق الأمن السيبراني SOC",
    route: "/tracks/cyber/tasks/soc-triage",
  },
  web: {
    key: webStorageKey,
    schema: webAttemptSchema,
    title: "تطوير الويب",
    route: "/tracks/web-development/tasks/registration",
  },
  english: {
    key: englishStorageKey,
    schema: englishAttemptSchema,
    title: "الإنجليزية المهنية",
    route: "/tracks/english/tasks/customer-email",
  },
  data: {
    key: dataStorageKey,
    schema: dataAttemptSchema,
    title: "تحليل البيانات",
    route: "/tracks/data/tasks/operations-analysis",
  },
  "marketing-adaptive": {
    key: adaptiveStorageKey,
    schema: adaptiveSchema,
    title: "التسويق التكيفي",
    route: "/simulation",
  },
  "marketing-classic": {
    key: STORAGE_KEY,
    schema: sessionSchema,
    title: "التسويق الكلاسيكي (لقطة مستقلة)",
    route: "/simulation/classic",
  },
} as const;
export const MAX_PAYLOAD_BYTES = 180_000;
export function parsePayload(kind: AttemptKind, raw: unknown) {
  const json = JSON.stringify(raw);
  if (!json || new TextEncoder().encode(json).length > MAX_PAYLOAD_BYTES)
    throw new Error("المحاولة أكبر من الحد المسموح (180KB) أو غير صالحة.");
  return adapters[kind].schema.parse(raw);
}
export function payloadComplete(kind: AttemptKind, raw: unknown): boolean {
  const p = parsePayload(kind, raw);
  if (kind === "marketing-classic")
    return sessionSchema.parse(p).step === "report";
  if (kind === "marketing-adaptive")
    return !!adaptiveSchema.parse(p).completedAt;
  if (kind === "english-four-skills")
    return fourAttemptSchema.parse(p).phase === "report";
  return (p as AssessmentAttempt).artifacts.length === 2;
}
export const recordSchema = z
  .object({
    schemaVersion: z.literal(1),
    ownerUid: z.string().min(1).max(128),
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    kind: kindSchema,
    revision: z.number().int().positive(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    state: z.enum(["in-progress", "complete"]),
    payloadJson: z.string().max(MAX_PAYLOAD_BYTES),
  })
  .strict()
  .superRefine((r, ctx) => {
    try {
      const p = parsePayload(r.kind, JSON.parse(r.payloadJson));
      if (
        (payloadComplete(r.kind, p) ? "complete" : "in-progress") !== r.state ||
        (r.kind !== "marketing-classic" && "id" in p && p.id !== r.id)
      )
        throw new Error();
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "بيانات المحاولة أو إصدارها غير صالح.",
      });
    }
  });
export type CloudRecord = z.infer<typeof recordSchema>;
export type CloudSummary = Omit<CloudRecord, "payloadJson"> & {
  // Derived at read time; optional for older responses, never persisted/migrated.
  progress?: { completed: number; total: number; percent: number };
};
export const saveRequestSchema = z
  .object({
    id: recordSchema.shape.id,
    kind: kindSchema,
    payload: z.unknown(),
    expectedRevision: z.number().int().nonnegative(),
  })
  .strict();
export function cloudReport(record: CloudRecord): object {
  const r = recordSchema.parse(record),
    raw = JSON.parse(r.payloadJson);
  let report: object;
  if (r.kind === "project")
    report = buildProjectReport(projectAttemptSchema.parse(raw));
  else if (r.kind === "uiux")
    report = buildUiuxReport(uiuxAttemptSchema.parse(raw));
  else if (r.kind === "english-four-skills")
    report = buildFourReport(fourAttemptSchema.parse(raw));
  else if (r.kind === "web")
    report = buildEvidenceReport(webAttemptSchema.parse(raw), webTask);
  else if (r.kind === "english")
    report = buildEnglishReport(englishAttemptSchema.parse(raw));
  else if (r.kind === "data")
    report = buildDataReport(dataAttemptSchema.parse(raw));
  else if (r.kind === "soc")
    report = buildSocReport(socAttemptSchema.parse(raw));
  else if (r.kind === "marketing-classic") {
    const session = sessionSchema.parse(raw),
      completed = completedReport(session);
    report = {
      taskVersion: 1,
      session,
      complete: !!completed,
      facts: completed ? reportFacts(completed) : null,
    };
  } else {
    const a = adaptiveSchema.parse(raw),
      c = cases[a.key.caseId];
    report = {
      taskVersion: a.key.version,
      attempt: a,
      complete: !!a.completedAt,
      checks: {
        initial: a.first ? evaluatePlan(a.first.plan, c.initial) : [],
        revised:
          a.second && a.change
            ? evaluatePlan(a.second.plan, revisedLimits(c, a.change.data))
            : [],
      },
    };
  }
  return {
    schemaVersion: 1,
    cloudRevision: r.revision,
    cloudSavedAt: r.updatedAt,
    report,
    notice:
      "أدلة صرّح صاحب الحساب بحفظها؛ لا تحقق خادمي من أصالة العمل أو الهوية المهنية، وليست شهادة أو قرار توظيف.",
  };
}
