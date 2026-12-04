import {
  createAssessment,
  submitArtifact,
} from "../src/lib/assessment/attempt";
import { webTask } from "../src/lib/web-task/task";
import { solutionHtml, solutionCss } from "./web-task-fixtures";
export function completedWeb(id = crypto.randomUUID()) {
  const at = (n: number) => `2026-12-01T10:0${n}:00.000Z`;
  const artifact = (revised: boolean) => ({
    kind: "html-css" as const,
    files: { html: solutionHtml(revised), css: solutionCss(revised) },
  });
  let a = createAssessment(webTask, artifact(false), id, at(0));
  for (let i = 0; i < 2; i++) {
    a = {
      ...a,
      draft: artifact(i === 1),
      rationale:
        "تعديل النموذج واختبار عرض الهاتف والحاسوب والتحقق من جميع الحقول.",
    };
    const checks = webTask.evaluationRules
      .filter((r) => i === 1 || !("revisedOnly" in r))
      .map((r) => ({
        id: r.id,
        label: r.label,
        passed: true,
        detail: "اجتاز الفحص في المتصفح ضمن الشروط المعلنة.",
      }));
    a = submitArtifact(
      a,
      webTask,
      checks,
      a.draft,
      at(i * 2 + 1),
      at(i * 2 + 2),
    );
  }
  return a;
}
