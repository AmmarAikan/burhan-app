import {
  createAssessment,
  submitArtifact,
  type Artifact,
} from "../src/lib/assessment/attempt";
import {
  checkSoc,
  emptySoc,
  socTask,
  socAttemptSchema,
} from "../src/lib/soc-task/task";
import { visibleEvents } from "../src/lib/soc-task/scenario";

// Synthetic candidate work for verification only; never imported by the task UI.
export function socWork(revised = false): Artifact {
  const selected = [
    "EVT-001",
    "EVT-004",
    "EVT-005",
    "EVT-008",
    "EVT-010",
    "EVT-011",
    ...(revised
      ? ["NEW-001", "NEW-002", "NEW-003", "NEW-004", "NEW-005", "NEW-006"]
      : []),
  ];
  const events = visibleEvents(revised);
  return {
    kind: "soc-triage",
    files: {
      ...emptySoc.files,
      evidence: selected.join("\n"),
      timeline: selected
        .toSorted((a, b) =>
          events
            .find((e) => e.id === a)!
            .time.localeCompare(events.find((e) => e.id === b)!.time),
        )
        .join("\n"),
      notes: 'نص يُعرض حرفيًا: <img src=x onerror="window.socInjected=true">',
      claims: JSON.stringify([
        {
          kind: "observation",
          text: "رصدت دخولًا ناجحًا على الجهاز من المصدر نفسه بعد فشل سابق.",
          evidenceIds: ["EVT-001", "EVT-004"],
        },
        {
          kind: "inference",
          text: revised
            ? "النشاط المصرح لا يفسر المهمة المجدولة؛ يلزم تصعيد النشاط اللاحق للتحقق."
            : "التتابع يستحق التحقق ولا يثبت أن صاحب الحساب نفذ نشاطًا ضارًا.",
          evidenceIds: revised
            ? ["NEW-001", "NEW-003", "NEW-004"]
            : ["EVT-004", "EVT-005"],
        },
        {
          kind: "assumption",
          text: "نفترض تزامن ساعات المصادر لحين التحقق من إعداداتها وسجل الوقت.",
          evidenceIds: [],
        },
      ]),
      scope: JSON.stringify([
        {
          host: "WS-27",
          account: "lab.noura",
          basis: "observed",
          evidenceIds: ["EVT-004"],
        },
      ]),
      primaryVerdict: revised ? "incident" : "suspicious",
      backupVerdict: revised ? "benign" : "inconclusive",
      primaryEvidence: revised ? "NEW-003\nNEW-004" : "EVT-004\nEVT-005",
      backupEvidence: revised ? "NEW-002" : "EVT-008\nEVT-010\nEVT-011",
      severity: revised ? "high" : "medium",
      response:
        "أحفظ مراجع الأدلة وأصعّد إلى المحلل المناوب للتحقق من اعتماد النشاط؛ أطلب قرار احتواء متناسبًا من المسؤول وفق إجراءات الفريق.",
      responseEvidence: revised ? "NEW-003\nNEW-004" : "EVT-004\nEVT-005",
      missing:
        "أحتاج محتوى الملف والتحقق من مالك الجلسة واعتماد التغيير وسياق الوجهة قبل الجزم باختراق أو تسريب.",
      reason: revised
        ? "رفعت الخطورة بسبب مهمة مجدولة غير مشمولة بالتغيير المعتمد مع جلسة مرتبطة؛ سجلات النسخ الاحتياطي تفسر تنبيهه ولا تفسر النشاط الآخر."
        : "التتابع الزمني بين الدخول والنشاط يستحق التحقيق؛ سياق المصادقة وتغيير النسخ غير متوفرين ولا يكفي فشل الدخول وحده للجزم.",
      change: revised
        ? "استبعدت تفسير نشاط جمع الصحة كدليل كافٍ على الاختراق، وراجعت التنبيه الثاني كإيجابية كاذبة وفق التغيير؛ المهمة المجدولة الجديدة رفعت أولوية التصعيد."
        : "",
    },
  };
}
export function socCompleted(id = "77777777-7777-4777-8777-777777777777") {
  const started = createAssessment(
    socTask,
    emptySoc,
    id,
    "2026-11-10T10:00:00.000Z",
  );
  const first = socWork();
  const initial = submitArtifact(
    { ...started, draft: first, rationale: first.files.reason },
    socTask,
    checkSoc(first, false),
    first,
    "2026-11-10T10:01:00.000Z",
    "2026-11-10T10:02:00.000Z",
  );
  const second = socWork(true);
  return socAttemptSchema.parse(
    submitArtifact(
      { ...initial, draft: second, rationale: second.files.reason },
      socTask,
      checkSoc(second, true),
      second,
      "2026-11-10T10:03:00.000Z",
      "2026-11-10T10:04:00.000Z",
    ),
  );
}
