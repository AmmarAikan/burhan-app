// Owner-approved Batch13 completion policy. A track currently has ONE primary task.
// Historical alternate tasks (classic marketing / legacy email) do not count.
export const POLICY_VERSION = "b13-completion-1";
export const curriculum = [
  {
    trackId: "marketing",
    name: "التسويق الرقمي",
    kind: "marketing-adaptive",
    taskId: "adaptive-campaign",
    taskVersion: 1,
    trackVersion: 1,
    href: "/simulation",
    blocked: "",
  },
  {
    trackId: "projects",
    name: "إدارة المشاريع",
    kind: "project",
    taskId: "event-platform",
    taskVersion: 1,
    trackVersion: 1,
    href: "/tracks/projects/tasks/event-platform",
    blocked: "",
  },
  {
    trackId: "design",
    name: "تصميم تجربة المستخدم UI/UX",
    kind: "uiux",
    taskId: "event-registration",
    taskVersion: 1,
    trackVersion: 1,
    href: "/tracks/design/tasks/event-registration",
    blocked: "",
  },
  {
    trackId: "web-development",
    name: "تطوير الويب",
    kind: "web",
    taskId: "responsive-registration",
    taskVersion: 1,
    trackVersion: 1,
    href: "/tracks/web-development/tasks/registration",
    blocked:
      "يلزم فحص خادمي موثوق لتخطيط الصفحة في المتصفح؛ نتائج التخطيط المحلية لا تكفي للإصدار.",
  },
  {
    trackId: "data-analysis",
    name: "تحليل البيانات",
    kind: "data",
    taskId: "operations-analysis",
    taskVersion: 1,
    trackVersion: 1,
    href: "/tracks/data/tasks/operations-analysis",
    blocked: "",
  },
  {
    trackId: "professional-english",
    name: "اللغة الإنجليزية المهنية",
    kind: "english-four-skills",
    taskId: "customer-service-four-skills",
    taskVersion: 2,
    trackVersion: 1,
    href: "/tracks/english/tasks/four-skills",
    blocked:
      "الصوت محفوظ على الجهاز فقط؛ يلزم إثبات خادمي للتسجيل قبل إصدار شهادة المسار. بيانات التسجيل الوصفية وحدها لا تكفي.",
  },
  {
    trackId: "cyber",
    name: "الأمن السيبراني SOC",
    kind: "soc",
    taskId: "soc-triage",
    taskVersion: 1,
    trackVersion: 1,
    href: "/tracks/cyber/tasks/soc-triage",
    blocked: "",
  },
] as const;
export type Curriculum = (typeof curriculum)[number];
export type Eligibility = {
  trackId: string;
  trackName: string;
  href: string;
  status: "issued" | "eligible" | "missing" | "blocked";
  reason: string;
  attemptId?: string;
};
export function canonicalTrack(id: string) {
  return (
    (
      {
        data: "data-analysis",
        english: "professional-english",
        web: "web-development",
      } as Record<string, string>
    )[id] ?? id
  );
}
