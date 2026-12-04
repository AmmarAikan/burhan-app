import {
  createAssessment,
  submitArtifact,
} from "../src/lib/assessment/attempt";
import { emptyData, dataTask, checkAnalysis } from "../src/lib/data-task/task";
import { analysisFiles, dataRationale } from "./data-fixtures";
import { newAttempt, attemptSchema } from "../src/lib/adaptive/attempt";
import {
  adaptiveFallback,
  followUpContext,
} from "../src/lib/adaptive/follow-up";
import { type Plan } from "../src/lib/adaptive/plan";
export function completedData(id = crypto.randomUUID(), fail = false) {
  let a = createAssessment(dataTask, emptyData, id, "2026-12-01T10:00:00.000Z");
  for (const [i, revised] of [false, true].entries()) {
    const draft = { kind: emptyData.kind, files: analysisFiles(revised) };
    if (fail && revised) draft.files.northNet = "0";
    a = submitArtifact(
      { ...a, draft, rationale: dataRationale },
      dataTask,
      checkAnalysis(draft, revised),
      draft,
      `2026-12-01T10:0${i * 2 + 1}:00.000Z`,
      `2026-12-01T10:0${i * 2 + 2}:00.000Z`,
    );
  }
  return a;
}
export function completedMarketing(id = crypto.randomUUID()) {
  const plan = (v: number[]): Plan => ({
    rows: {
      search: {
        spend: v[0],
        metric: "conversions",
        target: 10,
        reference: "cpa",
      },
      social: {
        spend: v[1],
        metric: "conversions",
        target: 10,
        reference: "cpa",
      },
      email: {
        spend: v[2],
        metric: "conversions",
        target: 10,
        reference: "cpa",
      },
    },
    rationale: dataRationale,
  });
  const key = { caseId: "riwaq", version: 1 } as const,
    first = plan([450, 350, 200]),
    second = plan([400, 200, 100]),
    change = {
      budget: 700,
      channel: "email" as const,
      cap: 100,
      message: "مستجد اصطناعي لاختبار إتمام المسار.",
    };
  return attemptSchema.parse({
    ...newAttempt(key, id, "2026-12-01T10:00:00.000Z"),
    first: { plan: first, savedAt: "2026-12-01T10:01:00.000Z" },
    change: { data: change, revealedAt: "2026-12-01T10:02:00.000Z" },
    second: { plan: second, savedAt: "2026-12-01T10:03:00.000Z" },
    question: {
      ...adaptiveFallback(
        followUpContext(key, change, first, second),
        "sample",
      ),
      generatedAt: "2026-12-01T10:03:30.000Z",
    },
    answer: dataRationale,
    completedAt: "2026-12-01T10:04:00.000Z",
  });
}
