import { recordSchema, cloudReport, type CloudRecord } from "../cloud/codec";
import { type AssessmentAttempt } from "../assessment/attempt";
import { checkProject } from "../project-task/task";
import { checkUiux } from "../uiux-task/task";
import { checkAnalysis } from "../data-task/task";
import { checkSoc } from "../soc-task/task";
import { attemptSchema as adaptiveSchema } from "../adaptive/attempt";
import { cases, revisedLimits } from "../adaptive/cases";
import { evaluatePlan } from "../adaptive/plan";
import { caseChanges } from "../adaptive/server-cases";
import type { Curriculum } from "./policy";

// Pure, fail-closed evaluation of the stored evidence, NOT the client progress or
// the record's state/check flags. Task schemas also recalculate check equality.
export function verifyCompletion(
  raw: unknown,
  uid: string,
  policy: Curriculum,
  now = Date.now(),
): CloudRecord {
  if (policy.blocked) throw Error("server-proof-required");
  const r = recordSchema.parse(raw);
  if (r.ownerUid !== uid || r.kind !== policy.kind)
    throw Error("wrong-owner-or-task");
  if (r.state !== "complete") throw Error("incomplete");
  if (
    Date.parse(r.createdAt) > now ||
    Date.parse(r.updatedAt) > now ||
    r.createdAt > r.updatedAt
  )
    throw Error("invalid-time");
  const p = JSON.parse(r.payloadJson);
  const completedBy = Math.min(now, Date.parse(r.updatedAt));
  // Building the task's actual evidence report verifies that the report can be restored.
  if (r.kind === "marketing-adaptive") {
    const a = adaptiveSchema.parse(p);
    if (
      a.key.version !== policy.taskVersion ||
      !a.first ||
      !a.change ||
      !a.second ||
      !a.question ||
      !a.completedAt
    )
      throw Error("incomplete");
    const times = [
      a.startedAt,
      a.first.savedAt,
      a.change.revealedAt,
      a.second.savedAt,
      a.question.generatedAt,
      a.completedAt,
    ];
    if (
      times.some(
        (t, i) => Date.parse(t) > completedBy || (i > 0 && t < times[i - 1]),
      )
    )
      throw Error("invalid-time");
    const expectedChange = caseChanges[a.key.caseId];
    // Display wording never defines constraints; replay only the trusted server case.
    if (
      a.change.data.budget !== expectedChange.budget ||
      a.change.data.channel !== expectedChange.channel ||
      a.change.data.cap !== expectedChange.cap
    )
      throw Error("unexpected-event-mismatch");
    if (
      [
        ...evaluatePlan(a.first.plan, cases[a.key.caseId].initial),
        ...evaluatePlan(
          a.second.plan,
          revisedLimits(cases[a.key.caseId], expectedChange),
        ),
      ].some((c) => !c.pass)
    )
      throw Error("failed-checks");
  } else {
    const a = p as AssessmentAttempt;
    if (
      a.trackId !== policy.trackId ||
      a.taskId !== policy.taskId ||
      a.taskVersion !== policy.taskVersion ||
      a.artifacts.length !== 2
    )
      throw Error("wrong-version-or-incomplete");
    if (a.attemptHistory.some((e) => Date.parse(e.at) > completedBy))
      throw Error("invalid-time");
    for (const [i, s] of a.artifacts.entries()) {
      const checks =
        r.kind === "project"
          ? checkProject(s.artifact, i === 1, a.artifacts[0].artifact)
          : r.kind === "uiux"
            ? checkUiux(s.artifact, i === 1, a.artifacts[0].artifact)
            : r.kind === "data"
              ? checkAnalysis(s.artifact, i === 1)
              : r.kind === "soc"
                ? checkSoc(s.artifact, i === 1)
                : [];
      if (
        !checks.length ||
        checks.some((c) => !c.passed) ||
        JSON.stringify(checks) !== JSON.stringify(s.checks)
      )
        throw Error("failed-checks");
    }
  }
  cloudReport(r);
  return r;
}
