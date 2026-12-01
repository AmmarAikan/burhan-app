export const sources = ["Windows Security", "EDR", "Firewall", "DNS"] as const;
export type SocSource = (typeof sources)[number];
export type SocEvent = {
  id: string;
  time: string;
  source: SocSource;
  type: string;
  host: string;
  account: string;
  summary: string;
  fields: Record<string, string>;
  alert: "ALERT-101" | "ALERT-102" | "baseline";
  recordKind: "event" | "context";
};
const event = (
  id: string,
  clock: string,
  source: SocSource,
  type: string,
  host: string,
  account: string,
  summary: string,
  fields: Record<string, string>,
  alert: SocEvent["alert"] = "ALERT-101",
  recordKind: SocEvent["recordKind"] = "event",
): SocEvent => ({
  id,
  time: `2026-11-10T${clock}Z`,
  source,
  type,
  host,
  account,
  summary,
  fields,
  alert,
  recordKind,
});

// Fictional, normalized records, not an actual collector export. No lookups,
// executable payloads, real identities or routable production addresses.
export const initialEvents: readonly SocEvent[] = [
  event(
    "EVT-001",
    "09:00:02",
    "Windows Security",
    "4625",
    "WS-27",
    "lab.noura",
    "فشل تسجيل دخول بعيد؛ كلمة مرور غير صحيحة.",
    {
      sourceIp: "192.0.2.44",
      destinationIp: "192.0.2.27",
      logonType: "10",
      status: "0xC000006D",
      subStatus: "0xC000006A",
      domain: "RIWAQ-LAB",
    },
  ),
  event(
    "EVT-002",
    "09:00:05",
    "Windows Security",
    "4625",
    "WS-27",
    "lab.noura",
    "محاولة دخول بعيد ثانية لم تنجح.",
    {
      sourceIp: "192.0.2.44",
      logonType: "10",
      status: "0xC000006D",
      subStatus: "0xC000006A",
    },
  ),
  event(
    "EVT-003",
    "09:00:11",
    "Windows Security",
    "4625",
    "WS-27",
    "lab.noura",
    "محاولة دخول بعيد ثالثة لم تنجح.",
    {
      sourceIp: "192.0.2.44",
      logonType: "10",
      status: "0xC000006D",
      subStatus: "0xC000006A",
    },
  ),
  event(
    "EVT-004",
    "09:01:12",
    "Windows Security",
    "4624",
    "WS-27",
    "lab.noura",
    "دخول بعيد ناجح للحساب نفسه؛ المصدر الظاهر نفسه.",
    {
      sourceIp: "192.0.2.44",
      logonType: "10",
      logonId: "0x7A31",
      authentication: "Negotiate",
    },
  ),
  event(
    "EVT-005",
    "09:02:00",
    "EDR",
    "process-start",
    "WS-27",
    "lab.noura",
    "بدأ PowerShell سكربت فحص من ProgramData؛ لا يتوفر اعتماد التغيير بعد.",
    {
      processId: "6032",
      parent: "explorer.exe",
      image: "powershell.exe",
      commandLine:
        "powershell.exe -NoProfile -File C:\\ProgramData\\Riwaq\\collect-health.ps1",
      logonId: "0x7A31",
      hashLabel: "SYNTHETIC-HASH-HEALTH-01",
      signature: "لم تصل نتيجة التحقق بعد",
    },
  ),
  event(
    "EVT-006",
    "09:02:05",
    "DNS",
    "dns-query",
    "WS-27",
    "lab.noura",
    "استعلام اسم من عملية الفحص؛ الاسم وحده لا يثبت الضرر.",
    {
      clientIp: "192.0.2.27",
      processId: "6032",
      query: "health-cache.example",
      answer: "198.51.100.77",
    },
  ),
  event(
    "EVT-007",
    "09:02:06",
    "Firewall",
    "connection-allowed",
    "WS-27",
    "lab.noura",
    "اتصال TCP/443 مسموح إلى وجهة الاستعلام.",
    {
      sourceIp: "192.0.2.27",
      destinationIp: "198.51.100.77",
      destinationPort: "443",
      protocol: "TCP",
      bytesOut: "2048",
      observer: "FW-LAB",
      contentInspection: "غير متاح",
    },
  ),
  event(
    "EVT-008",
    "09:00:03",
    "Windows Security",
    "4625",
    "BKP-02",
    "svc.backup",
    "فشل دخول شبكة لحساب خدمة النسخ الاحتياطي.",
    {
      sourceIp: "192.0.2.30",
      logonType: "3",
      status: "0xC000006D",
      subStatus: "0xC000006A",
      job: "backup-nightly",
    },
    "ALERT-102",
  ),
  event(
    "EVT-009",
    "09:00:33",
    "Windows Security",
    "4625",
    "BKP-02",
    "svc.backup",
    "أعاد عامل النسخ محاولة الدخول.",
    {
      sourceIp: "192.0.2.30",
      logonType: "3",
      status: "0xC000006D",
      subStatus: "0xC000006A",
    },
    "ALERT-102",
  ),
  event(
    "EVT-010",
    "09:01:03",
    "Windows Security",
    "4624",
    "BKP-02",
    "svc.backup",
    "دخول شبكة ناجح، مختلف عن جلسة WS-27.",
    { sourceIp: "192.0.2.30", logonType: "3", logonId: "0xB102" },
    "ALERT-102",
  ),
  event(
    "EVT-011",
    "09:01:20",
    "EDR",
    "process-start",
    "BKP-02",
    "svc.backup",
    "عامل نسخ احتياطي معروف بدأ عمله اليومي.",
    {
      image: "backup-agent.exe",
      processId: "4100",
      publisher: "Riwaq Lab Software",
      job: "backup-nightly",
      logonId: "0xB102",
    },
    "ALERT-102",
  ),
  event(
    "EVT-012",
    "09:00:40",
    "DNS",
    "dns-query",
    "WS-14",
    "lab.sami",
    "استعلام من متصفح جهاز آخر.",
    { query: "news.example", answer: "203.0.113.20", clientIp: "192.0.2.14" },
    "baseline",
  ),
  event(
    "EVT-013",
    "09:00:41",
    "Firewall",
    "connection-allowed",
    "WS-14",
    "lab.sami",
    "اتصال متصفح جهاز آخر؛ لا ربط جلسة مع WS-27.",
    {
      sourceIp: "192.0.2.14",
      destinationIp: "203.0.113.20",
      destinationPort: "443",
      observer: "FW-LAB",
    },
    "baseline",
  ),
  event(
    "EVT-014",
    "09:02:20",
    "EDR",
    "agent-health",
    "WS-14",
    "SYSTEM",
    "نبضة حالة طبيعية لوكيل الحماية.",
    { state: "healthy", agent: "EDR-LAB" },
    "baseline",
  ),
];

export const additionalEvents: readonly SocEvent[] = [
  event(
    "NEW-001",
    "09:07:00",
    "EDR",
    "investigation-context",
    "WS-27",
    "lab.noura",
    "تحقق فريق الدعم: جلسة 0x7A31 معتمدة تحت CHG-104، و192.0.2.44 بوابة VPN مشتركة. فشل كلمة المرور لا يحدد الشخص وحده.",
    {
      ticket: "CHG-104",
      mfa: "أُكد نجاح MFA للجلسة من فريق الهوية",
      approvedActivity: "collect-health.ps1 فقط",
      processId: "6032",
      hashLabel: "SYNTHETIC-HASH-HEALTH-01",
      signature: "توقيع مختبر معتمد؛ البصمة تطابق السكربت المصرح",
    },
    "ALERT-101",
    "context",
  ),
  event(
    "NEW-002",
    "09:07:10",
    "EDR",
    "investigation-context",
    "BKP-02",
    "svc.backup",
    "أكد مسؤول النسخ تبديل سر الخدمة قبل الفشل، وتطابق المهمة اليومية مع CHG-105. لا علاقة جلسة أو جهاز بتنبيه WS-27 وفق المتاح.",
    {
      ticket: "CHG-105",
      job: "backup-nightly",
      logonId: "0xB102",
      ownerVerified: "فريق النسخ الاحتياطي",
    },
    "ALERT-102",
    "context",
  ),
  event(
    "NEW-003",
    "09:03:10",
    "Windows Security",
    "4698",
    "WS-27",
    "lab.noura",
    "وصل سجل متأخر لإنشاء مهمة مجدولة باسم CacheUpdate في الجلسة 0x7A31؛ غير مشمولة بنطاق CHG-104.",
    {
      subjectLogonId: "0x7A31",
      taskName: "\\Riwaq\\CacheUpdate",
      taskAction:
        "wscript.exe C:\\Users\\lab.noura\\AppData\\Roaming\\Cache\\update.vbs",
      changeCoverage: "غير مشمولة بـ CHG-104",
      ingestion: "وصلت الدفعة متأخرة؛ رتب حسب وقت الحدث",
    },
  ),
  event(
    "NEW-004",
    "09:03:12",
    "EDR",
    "process-start",
    "WS-27",
    "lab.noura",
    "بدأ wscript من مجلد المستخدم؛ مختلف عن PowerShell المعتمد.",
    {
      image: "wscript.exe",
      processId: "7216",
      parent: "taskeng.exe",
      commandLine:
        "wscript.exe C:\\Users\\lab.noura\\AppData\\Roaming\\Cache\\update.vbs",
      logonId: "0x7A31",
      signature: "لا توقيع موثوق للسكربت؛ محتواه غير متاح",
    },
  ),
  event(
    "NEW-005",
    "09:03:15",
    "DNS",
    "dns-query",
    "WS-27",
    "lab.noura",
    "استعلام من العملية 7216 إلى اسم لم يظهر في الدفعة الأولى.",
    {
      processId: "7216",
      query: "sync-gateway.example",
      answer: "203.0.113.90",
      clientIp: "192.0.2.27",
      reputation: "لم تُقدم بيانات سمعة",
    },
  ),
  event(
    "NEW-006",
    "09:03:16",
    "Firewall",
    "connection-allowed",
    "WS-27",
    "lab.noura",
    "اتصال مسموح يطابق عنوان الاستعلام الجديد؛ حجم النقل لا يثبت تسريب بيانات.",
    {
      sourceIp: "192.0.2.27",
      destinationIp: "203.0.113.90",
      destinationPort: "443",
      bytesOut: "4096",
      observer: "FW-LAB",
      contentInspection: "غير متاح",
    },
  ),
];
export const alerts = [
  {
    id: "ALERT-101",
    title: "دخول بعيد ونشاط لاحق على WS-27",
    host: "WS-27",
    account: "lab.noura",
    assignedSeverity: "أولوية آلية أولية: متوسطة، وليست حكمًا بحدوث اختراق",
  },
  {
    id: "ALERT-102",
    title: "فشل دخول خدمة النسخ على BKP-02",
    host: "BKP-02",
    account: "svc.backup",
    assignedSeverity: "تنبيه تجميعي يحتاج استبعاد النشاط المتوقع أيضًا",
  },
] as const;
export function visibleEvents(revised: boolean): readonly SocEvent[] {
  return revised ? [...initialEvents, ...additionalEvents] : initialEvents;
}
export const hosts = ["WS-27", "BKP-02", "WS-14"] as const;
export const accounts = [
  "lab.noura",
  "svc.backup",
  "lab.sami",
  "SYSTEM",
] as const;

export type LogFilters = {
  query: string;
  source: string;
  type: string;
  host: string;
  from: string;
  to: string;
};
export const emptyFilters: LogFilters = {
  query: "",
  source: "",
  type: "",
  host: "",
  from: "",
  to: "",
};
export function filterEvents(events: readonly SocEvent[], filters: LogFilters) {
  const q = filters.query.trim().toLocaleLowerCase();
  // Fixed-date UTC time filters; string search is literal, never regex or HTML.
  return events
    .filter(
      (e) =>
        (!q || JSON.stringify(e).toLocaleLowerCase().includes(q)) &&
        (!filters.source || e.source === filters.source) &&
        (!filters.type || e.type === filters.type) &&
        (!filters.host || e.host === filters.host) &&
        (!filters.from ||
          e.time.slice(11, 19) >=
            (filters.from.length === 5
              ? filters.from + ":00"
              : filters.from)) &&
        (!filters.to ||
          e.time.slice(11, 19) <=
            (filters.to.length === 5 ? filters.to + ":59" : filters.to)),
    )
    .toSorted(
      (a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id),
    );
}
