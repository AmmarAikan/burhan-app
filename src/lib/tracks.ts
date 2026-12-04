export const tracks = [
  {
    id: "marketing", name: "التسويق الرقمي",
    brief: "وزّع الميزانية، ثم عدّل خطتك بعد مستجد في الحملة.",
    href: "/simulation", ready: true,
    requirements: ["قراءة بيانات الحملة وتوزيع الميزانية مع تبرير القرار.", "تعديل الخطة بعد المستجد والإجابة عن سؤال المتابعة.", "مراجعة تقرير الأدلة الناتج عن المحاولة."],
  },
  {
    id: "web", name: "تطوير الويب",
    brief: "أصلح نموذج تسجيل متجاوب باستخدام HTML وCSS، ثم عدّله بعد مستجد وراجع أدلة النسختين.",
    href: "/tracks/web-development", ready: true,
    requirements: ["إصلاح حقول الاسم والبريد وتسمياتها وإرشادات التحقق والتخطيط.", "إضافة هاتف اختياري وتحسين أهداف اللمس بعد تثبيت النسخة الأولى.", "تشغيل الفحوص ومقارنة النسختين في تقرير أدلة محلي."],
  },
  {
    id: "data", name: "تحليل البيانات",
    brief: "حلّل الطلبات والمرتجعات في ثلاث مناطق، ثم راجع المؤشرات والأولوية بعد تصحيح السجلات ووثّق توصيتك.",
    href: "/tracks/data/tasks/operations-analysis", ready: true,
    requirements: ["حساب صافي الطلبات ومعدلات المرتجعات لكل منطقة والمعدل الإجمالي الموزون.", "مراجعة الحسابات والأولوية بعد تصحيح سجل العمليات وحفظ النسختين.", "تقديم توصية وتبرير وحدود للاستنتاج مع تقرير أدلة قابل للتنزيل."],
  },
  {
    id: "english", name: "اللغة الإنجليزية المهنية",
    brief: "اقرأ حالة عميل، واكتب ردًا، واستمع للمستجد، ثم عدّل بريدك وارفع تسجيلًا محليًا في تقرير أدلة موحد.",
    href: "/tracks/english", ready: true,
    requirements: ["قراءة وكتابة أولى واستماع ثم كتابة معدلة وتسجيل Speaking من 30–60 ثانية.", "نتيجتا Reading وListening مستقلتان؛ فحوص الكتابة بنيوية والمراجعة اللغوية بشرية.", "الصوت محلي، مع تحقق مؤقت للشهادة بموافقة صريحة؛ لا يحفظ في الحساب. مهمة البريد القديمة ومحاولاتها متاحة."],
  },
  {
    id: "cyber", name: "الأمن السيبراني",
    brief: "حقق في تنبيهين من سجلات اصطناعية، واربط قراراتك بالأدلة ثم راجعها بعد سجلات جديدة.",
    href: "/tracks/cyber/tasks/soc-triage", ready: true,
    requirements: ["فرز سجلات Windows وEDR وFirewall وDNS وبناء خط زمني.", "تمييز الملاحظة والاستنتاج والافتراض وتصنيف التنبيهين مع خطة استجابة.", "مراجعة القرار بعد مستجد ومقارنة النسختين في تقرير أدلة؛ الجودة للمراجعة البشرية."],
  },
  {
    id: "design", name: "التصميم وتجربة المستخدم",
    brief: "حلّل أدلة استخدام، وابنِ User Flow وWireframe تفاعليًا، ثم راجع تصميمك بعد اختبار جديد ووثّق النسختين.",
    href: "/tracks/design/tasks/event-registration", ready: true,
    requirements: ["ربط مشكلات التسجيل بالأدلة وترتيب الأولويات والافتراضات.", "بناء تدفق مترابط وواجهة منخفضة الدقة من عناصر قابلة للتحرير والمعاينة.", "تثبيت التصميم الأول ثم مراجعته بعد مستجد ومقارنة النسختين في تقرير أدلة؛ الجودة للمراجعة البشرية."],
  },
  {
    id: "projects", name: "إدارة المشاريع",
    brief: "خطّط إطلاق منصة فعاليات بجدول وموارد وميزانية ومخاطر، ثم تعامل مع أزمة ووثّق خطتين.",
    href: "/tracks/projects/tasks/event-platform", ready: true,
    requirements: ["إعداد خطة تحدد المهام والأولويات والاعتماديات.", "توضيح المخاطر والافتراضات المؤثرة في التنفيذ.", "مراجعة الخطة بعد تغيّر الموارد أو المتطلبات وتبرير القرار."],
  },
] as const;

export function getTrack(id: string) {
  return tracks.find((track) => track.id === (id === "web-development" ? "web" : id));
}

// Earlier local task drafts are retained below. The catalog and detail pages
// only use the metadata above; these drafts do not make a task available.
export type PracticeTrack = "web" | "data" | "english";
export type Field = { id: string; name: string; hint?: string; rows?: number; numeric?: boolean; ltr?: boolean; max?: number };
export type Work = { values: Record<string, string>; reason: string };
export type Check = { label: string; passed: boolean };
export type TrackCase = { summary: string; update: string; fields: Field[]; criteria: string[]; initial: Work; followup: string };

export const dataRows = [
  { name: "الشمال", orders: 120, returns: 6, corrected: 12, revenue: 14400, cost: 9000 },
  { name: "الوسط", orders: 200, returns: 18, corrected: 18, revenue: 24000, cost: 15800 },
  { name: "الجنوب", orders: 80, returns: 4, corrected: 4, revenue: 10000, cost: 6200 },
] as const;

export const cases: Record<PracticeTrack, TrackCase> = {
  web: {
    summary: "فريق الفعاليات يحتاج إلى بطاقة عربية لتسجيل الحضور. أضف عنوانًا وزرًا بالنص «سجّل الآن». اجعل لون الزر #2563eb، وغيّر نص الحالة إلى «تم التسجيل» عند الضغط.",
    update: "وصل تحديث من فريق الفعاليات: امتلأت القاعة. غيّر نص الزر إلى «انضم لقائمة الانتظار» ولونه إلى #7c3aed، واجعل الضغط يعرض «تم الانضمام لقائمة الانتظار».",
    fields: [
      { id: "html", name: "HTML", hint: "استخدم h2 وbutton بالمعرّف action وفقرة بالمعرّف status.", rows: 5, ltr: true, max: 1800 },
      { id: "css", name: "CSS", hint: "اضبط background أو background-color للمحدد #action.", rows: 4, ltr: true },
      { id: "js", name: "JavaScript", hint: "سجّل حدث click باستخدام addEventListener واضبط textContent لعنصر status. المختبر يدعم الصيغة المعروضة في المثال.", rows: 5, ltr: true },
    ],
    initial: { values: { html: "<h2>لقاء الفريق</h2>\n<button id=\"action\">ابدأ</button>\n<p id=\"status\" aria-live=\"polite\"></p>", css: "#action { background-color: #475569; }", js: "document.getElementById('action').addEventListener('click', () => {\n  document.getElementById('status').textContent = 'بانتظار التحديث';\n});" }, reason: "" },
    criteria: ["وضوح الحالة قبل الضغط وبعده", "ملاءمة البطاقة للجوال وقابليتها للاستخدام بلوحة المفاتيح", "تفسير أثر التعديل على تجربة الزائر"],
    followup: "كيف تتحقق من أن مستخدم لوحة المفاتيح يعرف أن ضغطه على الزر نجح؟ اربط إجابتك بما نفذته.",
  },
  data: {
    summary: "راجع جدول العمليات: احسب صافي الطلبات لكل منطقة (الطلبات ناقص المرتجعات)، ثم معدل المرتجعات لجميع المناطق (مجموع المرتجعات ÷ مجموع الطلبات × 100). حدّد المنطقة الأعلى معدلًا واكتب توصية.",
    update: "صحّح فريق العمليات عدد مرتجعات الشمال من 6 إلى 12 بعد مطابقة السجل. أعد الحساب وحدّد ما إذا تغيرت المنطقة التي تحتاج إلى الأولوية.",
    fields: [
      { id: "north", name: "صافي طلبات الشمال", numeric: true }, { id: "central", name: "صافي طلبات الوسط", numeric: true },
      { id: "south", name: "صافي طلبات الجنوب", numeric: true }, { id: "rate", name: "معدل المرتجعات الإجمالي (%)", numeric: true, hint: "اكتب الرقم فقط، إلى منزلتين عشريتين على الأكثر." },
      { id: "priority", name: "المنطقة الأعلى في معدل المرتجعات", hint: "الشمال، الوسط، أو الجنوب." },
      { id: "recommendation", name: "التوصية لفريق العمليات", rows: 3 },
    ],
    initial: { values: {}, reason: "" },
    criteria: ["ربط التوصية بالبيانات المعروضة", "تفسير ما يمكن استنتاجه من المعدل وما يحتاج إلى بيانات إضافية", "تحديد إجراء يمكن لفريق العمليات التحقق منه"],
    followup: "كيف غيّر تحديث مرتجعات الشمال ترتيب الأولويات؟ وما البيانات الإضافية التي تحتاجها قبل اتخاذ قرار تشغيلي؟",
  },
  english: {
    summary: "أنت تنسّق مراجعة مشروع. اكتب إلى العميل Alex بالإنجليزية: أكّد أن التقرير سيصل يوم Tuesday، واطلب ملاحظاته على المسودة. اكتب عنوانًا، تحية، متنًا، وتوقيعًا.",
    update: "طلب فريق الجودة يومين إضافيين، وأصبح الموعد Thursday. أعد صياغة الرسالة بنبرة مسؤولة، مع عرض إرسال ملخص قبل الموعد وطلب تأكيد العميل.",
    fields: [
      { id: "subject", name: "Subject — عنوان الرسالة", ltr: true, max: 160 },
      { id: "greeting", name: "Greeting — التحية", ltr: true, max: 100 },
      { id: "body", name: "Body — متن الرسالة", ltr: true, rows: 7, max: 1800 },
      { id: "signoff", name: "Sign-off — التوقيع", ltr: true, max: 120 },
    ],
    initial: { values: {}, reason: "" },
    criteria: ["وضوح هدف الرسالة والطلب التالي", "ملاءمة النبرة لعلاقة مهنية مع العميل", "شرح التأخير من دون تحميل الطرف الآخر المسؤولية"],
    followup: "أي جملة في رسالتك المعدّلة تحافظ على ثقة العميل؟ اشرح كيف ستتغير إذا اعترض على الموعد الجديد.",
  },
};

export function isPracticeTrack(id: string): id is PracticeTrack {
  return Object.hasOwn(cases, id);
}

function normalNumber(raw: string) {
  const value = raw.trim().replace(/[٠-٩]/g, (n) => String(n.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, (n) => String(n.charCodeAt(0) - 1776)).replace("٫", ".");
  return /^\d{1,8}(\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}

export function checkWork(track: PracticeTrack, work: Work, revised: boolean): Check[] {
  const v = work.values;
  if (track === "data") {
    const newReturns = dataRows.map((row) => revised ? row.corrected : row.returns);
    const orders = dataRows.reduce((sum, row) => sum + row.orders, 0);
    const rate = Number((100 * newReturns.reduce((sum, count) => sum + count, 0) / orders).toFixed(2));
    const top = dataRows.reduce((best, row, i) => newReturns[i] / row.orders > newReturns[best] / dataRows[best].orders ? i : best, 0);
    return [
      ...dataRows.map((row, i) => ({ label: `صافي الطلبات: ${row.name}`, passed: normalNumber(v[["north", "central", "south"][i]] ?? "") === row.orders - newReturns[i] })),
      { label: "معدل المرتجعات الإجمالي", passed: normalNumber(v.rate ?? "") === rate },
      { label: "المنطقة الأعلى في معدل المرتجعات", passed: v.priority?.trim() === dataRows[top].name },
      { label: "إرفاق توصية", passed: Boolean(v.recommendation?.trim()) },
    ];
  }
  if (track === "english") {
    const body = v.body ?? "";
    return [
      { label: "اكتمال العنوان والتحية والمتن والتوقيع", passed: [v.subject, v.greeting, v.body, v.signoff].every((segment) => Boolean(segment?.trim())) },
      { label: "ذكر اسم العميل في التحية", passed: /\balex\b/i.test(v.greeting ?? "") },
      { label: "ظهور الموعد المطلوب في المتن", passed: (revised ? /\bthursday\b/i : /\btuesday\b/i).test(body) },
      { label: revised ? "وجود إشارة لفظية إلى الملخص والتأكيد" : "وجود إشارة لفظية إلى الملاحظات", passed: revised ? /\b(summary|overview|recap)\b/i.test(body) && /\b(confirm|confirmation)\b/i.test(body) : /\b(feedback|comments|thoughts|suggestions)\b/i.test(body) },
    ];
  }
  const compiled = prepareCard(v);
  return [
    { label: "عنوان وزر وعنصر حالة في صيغة المختبر", passed: Boolean(compiled.title && compiled.button && compiled.status) },
    { label: "نص زر الإجراء", passed: compiled.button === (revised ? "انضم لقائمة الانتظار" : "سجّل الآن") },
    { label: "لون زر الإجراء", passed: compiled.color === (revised ? "#7c3aed" : "#2563eb") },
    { label: "النص الناتج عن حدث الضغط", passed: compiled.response === (revised ? "تم الانضمام لقائمة الانتظار" : "تم التسجيل") },
  ];
}

export function prepareCard(values: Work["values"]) {
  const html = values.html ?? "";
  const css = values.css ?? "";
  const js = values.js ?? "";
  const title = html.match(/<h2\s*>([^<>]+)<\/h2\s*>/i)?.[1].trim();
  const button = html.match(/<button\s+id=(['"])action\1\s*>([^<>]+)<\/button\s*>/i)?.[2].trim();
  const status = /<p\s+id=(['"])status\1(?:\s+aria-live=(['"])polite\2)?\s*>[^<>]*<\/p\s*>/i.test(html);
  const rules = css.match(/#action\s*\{([^{}]*)\}/i)?.[1];
  const color = rules?.match(/(?:^|;)\s*background(?:-color)?\s*:\s*(#[\da-f]{6})\s*(?=;|$)/i)?.[1].toLowerCase();
  const response = js.match(/^\s*document\.getElementById\(\s*(['"])action\1\s*\)\.addEventListener\(\s*(['"])click\2\s*,\s*\(\s*\)\s*=>\s*\{\s*document\.getElementById\(\s*(['"])status\3\s*\)\.textContent\s*=\s*(['"])([^'"<>\r\n]+)\4\s*;?\s*\}\s*\)\s*;?\s*$/)?.[5].trim();
  return { title, button, status, color, response };
}
