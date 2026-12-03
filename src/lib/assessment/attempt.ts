import { z } from "zod";

export const sourceSchema = z
  .string()
  .max(10_000)
  .refine((s) => s.split("\n").length <= 300, "الحد الأقصى 300 سطر لكل ملف.");
export const artifactSchema = z
  .object({
    kind: z.string().min(1).max(60),
    // SOC uses 16 bounded evidence fields. Task-specific schemas still enforce
    // exact keys; the shared 300-line, 10k-character and cloud byte limits remain.
    files: z
      .record(z.string().min(1).max(60), sourceSchema)
      .refine((v) => Object.keys(v).length <= 20),
  })
  .strict();
export const checkSchema = z
  .object({
    id: z.string().min(1).max(80),
    label: z.string().min(1).max(240),
    passed: z.boolean(),
    detail: z.string().max(500),
  })
  .strict();
const snapshotSchema = z
  .object({
    id: z.string().min(1).max(80),
    stage: z.enum(["initial", "revised"]),
    artifact: artifactSchema,
    rationale: z.string().trim().min(20).max(1200),
    checks: z.array(checkSchema).min(1).max(40),
    checkedAt: z.iso.datetime(),
    savedAt: z.iso.datetime(),
  })
  .strict();
const eventSchema = z
  .object({
    type: z.enum([
      "started",
      "initial-submitted",
      "event-revealed",
      "revised-submitted",
    ]),
    at: z.iso.datetime(),
    reference: z.string().max(100),
  })
  .strict();
export const attemptSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.uuid(),
    trackId: z.string().max(60),
    taskId: z.string().max(80),
    taskVersion: z.number().int().positive(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    startedAt: z.iso.datetime(),
    draft: artifactSchema,
    rationale: z.string().max(1200),
    artifacts: z.array(snapshotSchema).max(2),
    attemptHistory: z.array(eventSchema).max(4),
  })
  .strict()
  .superRefine((a, ctx) => {
    const expected = [
      "started",
      ...(a.artifacts.length ? ["initial-submitted", "event-revealed"] : []),
      ...(a.artifacts.length === 2 ? ["revised-submitted"] : []),
    ];
    if (
      a.attemptHistory.map((e) => e.type).join() !== expected.join() ||
      a.artifacts.some(
        (s, i) =>
          s.stage !== (i === 0 ? "initial" : "revised") ||
          s.id !== `${a.id}:${s.stage}` ||
          s.checkedAt > s.savedAt ||
          s.checkedAt < a.startedAt ||
          a.attemptHistory[i === 0 ? 1 : 3]?.reference !== s.id ||
          a.attemptHistory[i === 0 ? 1 : 3]?.at !== s.savedAt ||
          s.checks.length !== new Set(s.checks.map((c) => c.id)).size,
      ) ||
      a.attemptHistory[0]?.reference !== a.taskId ||
      a.attemptHistory[0]?.at !== a.startedAt ||
      (a.artifacts.length === 2 &&
        JSON.stringify(a.draft) !== JSON.stringify(a.artifacts[1].artifact)) ||
      a.attemptHistory.some(
        (e, i) =>
          e.at < a.startedAt || (i > 0 && e.at < a.attemptHistory[i - 1].at),
      )
    ) {
      ctx.addIssue({
        code: "custom",
        message: "تسلسل المحاولة أو مراجعها غير صالح.",
      });
    }
  });

export type Artifact = z.infer<typeof artifactSchema>;
export type ObjectiveCheck = z.infer<typeof checkSchema>;
export type AssessmentAttempt = z.infer<typeof attemptSchema>;
export type AssessmentTask = {
  trackId: string;
  taskId: string;
  taskVersion: number;
  difficulty: AssessmentAttempt["difficulty"];
  title: string;
  scenarioData: Record<string, string | number>;
  requirements: readonly string[];
  constraints: readonly string[];
  evaluationRules: readonly {
    id: string;
    label: string;
    revisedOnly?: boolean;
  }[];
  unexpectedEvent: {
    id: string;
    text: string;
    requirements: readonly string[];
  };
};

export function createAssessment(
  task: AssessmentTask,
  artifact: Artifact,
  id: string,
  at: string,
): AssessmentAttempt {
  return attemptSchema.parse({
    schemaVersion: 1,
    id,
    trackId: task.trackId,
    taskId: task.taskId,
    taskVersion: task.taskVersion,
    difficulty: task.difficulty,
    startedAt: at,
    draft: artifact,
    rationale: "",
    artifacts: [],
    attemptHistory: [{ type: "started", at, reference: task.taskId }],
  });
}

export function submitArtifact(
  attempt: AssessmentAttempt,
  task: AssessmentTask,
  checks: ObjectiveCheck[],
  checkedArtifact: Artifact,
  checkedAt: string,
  at: string,
): AssessmentAttempt {
  if (
    attempt.artifacts.length >= 2 ||
    attempt.taskId !== task.taskId ||
    attempt.taskVersion !== task.taskVersion ||
    attempt.trackId !== task.trackId ||
    JSON.stringify(attempt.draft) !== JSON.stringify(checkedArtifact)
  )
    throw new Error("نتائج الفحص لا تطابق النسخة الحالية.");
  const revised = attempt.artifacts.length === 1;
  const rules = task.evaluationRules.filter((r) => revised || !r.revisedOnly);
  if (
    checks.length !== rules.length ||
    rules.some((r, i) => checks[i]?.id !== r.id)
  )
    throw new Error("نتائج الفحص غير مكتملة.");
  const stage = revised ? "revised" : "initial";
  const id = `${attempt.id}:${stage}`;
  return attemptSchema.parse({
    ...attempt,
    rationale: "",
    artifacts: [
      ...attempt.artifacts,
      {
        id,
        stage,
        artifact: structuredClone(attempt.draft),
        rationale: attempt.rationale,
        checks,
        checkedAt,
        savedAt: at,
      },
    ],
    attemptHistory: [
      ...attempt.attemptHistory,
      {
        type: revised ? "revised-submitted" : "initial-submitted",
        at,
        reference: id,
      },
      ...(!revised
        ? [{ type: "event-revealed", at, reference: task.unexpectedEvent.id }]
        : []),
    ],
  });
}

export function diffLines(before: string, after: string) {
  // Source limits keep the LCS table bounded to at most 301 × 301 cells.
  const a = sourceSchema.parse(before).split("\n"),
    b = sourceSchema.parse(after).split("\n");
  const table = Array.from(
    { length: a.length + 1 },
    () => new Uint16Array(b.length + 1),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i][j] =
        a[i] === b[j]
          ? 1 + table[i + 1][j + 1]
          : Math.max(table[i + 1][j], table[i][j + 1]);
  const result: { kind: "same" | "added" | "removed"; text: string }[] = [];
  let i = 0,
    j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      result.push({ kind: "same", text: a[i++] });
      j++;
    } else if (
      j < b.length &&
      (i === a.length || table[i][j + 1] >= table[i + 1][j])
    )
      result.push({ kind: "added", text: b[j++] });
    else result.push({ kind: "removed", text: a[i++] });
  }
  return result;
}

export function buildEvidenceReport(
  attempt: AssessmentAttempt,
  task: AssessmentTask,
) {
  const [first, second] = attempt.artifacts;
  return {
    schemaVersion: 1,
    attemptId: attempt.id,
    trackId: attempt.trackId,
    taskId: attempt.taskId,
    taskVersion: attempt.taskVersion,
    difficulty: attempt.difficulty,
    scenarioData: task.scenarioData,
    requirements: task.requirements,
    constraints: task.constraints,
    evaluationRules: task.evaluationRules,
    unexpectedEvent: first ? task.unexpectedEvent : null,
    artifacts: attempt.artifacts,
    attemptHistory: attempt.attemptHistory,
    complete: Boolean(second),
    draft: second ? null : attempt.draft,
    rationale: second ? null : attempt.rationale,
    differences:
      first && second
        ? Object.keys(first.artifact.files).map((file) => ({
            file,
            lines: diffLines(
              first.artifact.files[file],
              second.artifact.files[file] ?? "",
            ),
          }))
        : [],
    evidence: attempt.artifacts.flatMap((snapshot) =>
      snapshot.checks.map((check) => ({
        ...check,
        reference: `${snapshot.id}/${check.id}`,
      })),
    ),
  };
}
