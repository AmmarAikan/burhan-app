import type { AssessmentAttempt } from "./attempt";
import type { AttemptKind } from "../cloud/codec";
import type { Attempt } from "../adaptive/attempt";
import type { FourAttempt } from "../english-four/task";
import type { Session } from "../session";

export type JourneyProgress = {
  labels: string[];
  completed: number;
  total: number;
  percent: number;
  current: number;
  complete: boolean;
};
export const kindTrack: Record<AttemptKind, string> = {
  project: "projects",
  uiux: "design",
  web: "web",
  english: "english",
  "english-four-skills": "english",
  data: "data",
  soc: "cyber",
  "marketing-adaptive": "marketing",
  "marketing-classic": "marketing",
};
// Inputs come from the existing validated stores/codec. Reading a page is never a milestone.
export function journeyProgress(
  kind: AttemptKind,
  payload: unknown | null,
): JourneyProgress {
  let labels = ["تسليم النسخة الأولى", "تسليم النسخة المعدّلة", "تقرير الأدلة"];
  let completed = 0,
    total = 2;
  if (kind === "english-four-skills") {
    labels = [
      "Reading",
      "Initial Writing",
      "Listening",
      "Revised Writing",
      "Speaking",
      "Evidence Report",
    ];
    total = 5;
    if (payload)
      completed = [
        "reading",
        "initial-writing",
        "listening",
        "revised-writing",
        "speaking",
        "report",
      ].indexOf((payload as FourAttempt).phase);
  } else if (kind === "marketing-adaptive" || kind === "marketing-classic") {
    labels = [
      "الخطة الأولى",
      "المستجد",
      "الخطة المعدّلة",
      "إجابة المتابعة",
      "تقرير الأدلة",
    ];
    total = 4;
    if (payload && kind === "marketing-adaptive") {
      const a = payload as Attempt;
      completed = a.completedAt
        ? 4
        : a.second
          ? 3
          : a.change
            ? 2
            : a.first
              ? 1
              : 0;
    } else if (payload) {
      const s = payload as Session;
      // Classic reveals the event with the first decision. Brief navigation earns no credit.
      completed =
        s.completedAt && s.step === "report"
          ? 4
          : s.second
            ? 3
            : s.first
              ? 2
              : 0;
    }
  } else if (payload)
    completed = (payload as AssessmentAttempt).artifacts.length;
  completed = Math.max(0, Math.min(total, completed));
  return {
    labels,
    completed,
    total,
    percent: Math.floor((completed / total) * 100),
    current: completed,
    complete: completed === total,
  };
}

export type CheckInsight = { label: string; passed: boolean; stage: string };
// Only stored check results are summarized; these are not scores of professional competence.
export function storedInsights(payload: unknown): CheckInsight[] {
  if (!payload || typeof payload !== "object") return [];
  const p = payload as {
    artifacts?: AssessmentAttempt["artifacts"];
    writing?: { artifacts: AssessmentAttempt["artifacts"] };
    reading?: { result: { outcomes: boolean[] } };
    listening?: { result: { outcomes: boolean[] } };
  };
  const submitted = (p.artifacts ?? p.writing?.artifacts ?? []).flatMap((s) =>
    s.checks.map((c) => ({ label: c.label, passed: c.passed, stage: s.stage })),
  );
  return [
    ...submitted,
    ...(["reading", "listening"] as const).flatMap((skill) =>
      (p[skill]?.result.outcomes ?? []).map((passed, i) => ({
        label: `${skill === "reading" ? "Reading" : "Listening"} — السؤال ${i + 1}`,
        passed,
        stage: skill,
      })),
    ),
  ];
}
