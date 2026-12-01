import { createAssessment, type Artifact } from "../src/lib/assessment/attempt";
import {
  emptyProject,
  defaultResources,
  projectTask,
  commitProject,
  type ProjectRow,
  type Risk,
} from "../src/lib/project-task/task";
export const projectRows: ProjectRow[] = [
  {
    id: "analysis",
    title: "تحليل المتطلبات",
    deliverable: "وثيقة المتطلبات ومعايير قبول التسجيل",
    phase: "requirements",
    start: 0,
    days: 2,
    owner: "analyst",
    hours: 4,
    fixedCost: 0,
    dependencies: [],
    priority: 1,
    milestone: false,
    supplier: false,
    scope: "core",
  },
  {
    id: "design",
    title: "تصميم الواجهات",
    deliverable: "تصميم شاشات التسجيل والتأكيد للمراجعة",
    phase: "design",
    start: 2,
    days: 3,
    owner: "designer",
    hours: 4,
    fixedCost: 0,
    dependencies: ["analysis"],
    priority: 2,
    milestone: false,
    supplier: false,
    scope: "core",
  },
  {
    id: "build",
    title: "تطوير المنصة",
    deliverable: "نسخة منصة تعمل مع الموصل التقني",
    phase: "development",
    start: 5,
    days: 6,
    owner: "developer",
    hours: 6,
    fixedCost: 1000,
    dependencies: ["design"],
    priority: 3,
    milestone: false,
    supplier: true,
    scope: "core",
  },
  {
    id: "qa",
    title: "اختبار التسجيل",
    deliverable: "نتائج اختبارات التسجيل والتأكيد والعيوب",
    phase: "testing",
    start: 11,
    days: 3,
    owner: "qa",
    hours: 4,
    fixedCost: 0,
    dependencies: ["build"],
    priority: 4,
    milestone: false,
    supplier: false,
    scope: "core",
  },
  {
    id: "training",
    title: "تدريب العمليات",
    deliverable: "تسليم دليل وتشغيل جلسة تدريب للفريق",
    phase: "training",
    start: 14,
    days: 2,
    owner: "trainer",
    hours: 4,
    fixedCost: 0,
    dependencies: ["qa"],
    priority: 5,
    milestone: false,
    supplier: false,
    scope: "core",
  },
  {
    id: "launch",
    title: "إطلاق الفعالية",
    deliverable: "قرار إطلاق موثق وفق قبول العمليات",
    phase: "launch",
    start: 16,
    days: 0,
    owner: "pm",
    hours: 0,
    fixedCost: 0,
    dependencies: ["training"],
    priority: 6,
    milestone: true,
    supplier: false,
    scope: "core",
  },
  {
    id: "optional",
    title: "تصميم التحليلات الاختيارية",
    deliverable: "تصور إضافي لرسوم وتقارير اختيارية",
    phase: "design",
    start: 5,
    days: 2,
    owner: "designer",
    hours: 4,
    fixedCost: 0,
    dependencies: ["design"],
    priority: 7,
    milestone: false,
    supplier: false,
    scope: "optional",
  },
];
export const projectRisks: Risk[] = [
  {
    id: "vendor",
    title: "تأخر الموصل ونقص قدرة التطوير",
    probability: 3,
    impact: 4,
    response: "أراجع التسليم مع المورد وأجهز خيارًا للنطاق والتصعيد للراعي.",
    owner: "pm",
    rationale: "التكامل على مسار الإطلاق؛ أراجع أولوية الخطر مع مسؤول التطوير.",
    relatedTasks: ["build"],
  },
];
export const projectExplanation =
  "أفصل مراحل التحليل والتصميم والتنفيذ والاختبار والتدريب، وأراجع التقديرات مع الفريق قبل اعتماد الإطلاق. الميزانية تشمل عمل الفريق والتكامل ولا أفترض أن موافقة الراعي تلقائية.";
export function projectFixture(revised = false): Artifact {
  const rows = structuredClone(projectRows);
  if (revised) {
    rows.pop();
    Object.assign(rows[2], { start: 8, days: 12, hours: 3 });
    rows[3].start = 20;
    rows[4].start = 23;
    rows[5].start = 25;
  }
  return {
    ...structuredClone(emptyProject),
    files: {
      ...emptyProject.files,
      tasks: JSON.stringify(rows),
      risks: JSON.stringify(
        projectRisks.map((r) => ({
          ...r,
          ...(revised
            ? {
                probability: 4,
                impact: 5,
                response:
                  "أعيد التنسيق يوميًا بعد تأخر المورد وأحافظ على العمل المطلوب وأؤجل التحليلات الاختيارية.",
              }
            : {}),
        })),
      ),
      resources: JSON.stringify({
        ...defaultResources,
        ...(revised ? { developer: 3 } : {}),
      }),
      assumptions:
        "هذه تقديرات فريق افتراضي بأيام عمل متساوية، وأتحقق من مهارات كل شخص قبل نقل المسؤوليات.",
      scopeChanges: revised
        ? "أؤجل تصميم التحليلات الاختيارية وأحافظ على التسجيل والتأكيد والتدريب ومعايير الجودة."
        : "أحتفظ بالنطاق الأساسي وأضيف تصور التحليلات كعمل اختياري يمكن التفاوض عليه.",
      explanation:
        projectExplanation +
        (revised
          ? " استجبت إلى تأخر المورد حتى اليوم 8 ونقص قدرة المطور إلى 3 ساعات؛ أبقيت عمل التطوير 36 ساعة بزيادة مدته إلى 12 يومًا ونقلت الاختبار والتدريب، مع إطلاق في اليوم 25 ودون افتراض زيادة الميزانية."
          : ""),
    },
  };
}
export function completedProject(id = "77777777-7777-4777-8777-777777777777") {
  let a = createAssessment(
    projectTask,
    structuredClone(emptyProject),
    id,
    "2026-12-02T00:00:00.000Z",
  );
  a = {
    ...a,
    draft: projectFixture(),
    rationale: projectFixture().files.explanation,
  };
  a = commitProject(
    a,
    a.draft,
    "2026-12-02T00:01:00.000Z",
    "2026-12-02T00:02:00.000Z",
  );
  a = {
    ...a,
    draft: projectFixture(true),
    rationale: projectFixture(true).files.explanation,
  };
  return commitProject(
    a,
    a.draft,
    "2026-12-02T00:03:00.000Z",
    "2026-12-02T00:04:00.000Z",
  );
}
