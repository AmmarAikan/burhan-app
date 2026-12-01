"use client";
import type { Artifact } from "@/lib/assessment/attempt";
import {
  readDesign,
  initialEvidence,
  newEvidence,
  nodeKinds,
  widgetKinds,
  type Issue,
  type FlowNode,
  type Widget,
} from "@/lib/uiux-task/task";
import styles from "./uiux.module.css";
function move<T>(items: T[], index: number, delta: number) {
  const copy = [...items];
  [copy[index], copy[index + delta]] = [copy[index + delta], copy[index]];
  return copy;
}
function Order({
  index,
  count,
  noun,
  shift,
}: {
  index: number;
  count: number;
  noun: string;
  shift: (d: number) => void;
}) {
  return (
    <span className={styles.actions}>
      <button
        type="button"
        className="button"
        disabled={index === 0}
        onClick={() => shift(-1)}
        aria-label={`ارفع ${noun} ${index + 1}`}
      >
        ↑
      </button>
      <button
        type="button"
        className="button"
        disabled={index === count - 1}
        onClick={() => shift(1)}
        aria-label={`اخفض ${noun} ${index + 1}`}
      >
        ↓
      </button>
    </span>
  );
}
export function DesignEditor({
  artifact,
  revised,
  change,
}: {
  artifact: Artifact;
  revised: boolean;
  change: (a: Artifact) => void;
}) {
  const d = readDesign(artifact);
  const set = (field: string, value: string) =>
    change({ ...artifact, files: { ...artifact.files, [field]: value } });
  const writeIssues = (items: Issue[]) =>
    set("analysis", JSON.stringify(items));
  const issue = (index: number, patch: Partial<Issue>) =>
    writeIssues(d.issues.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  const writeFlow = (items: FlowNode[]) => set("flow", JSON.stringify(items));
  const node = (index: number, patch: Partial<FlowNode>) =>
    writeFlow(d.flow.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  const writeWidgets = (items: Widget[]) =>
    set("wireframe", JSON.stringify(items));
  const widget = (index: number, patch: Partial<Widget>) =>
    writeWidgets(
      d.widgets.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    );
  return (
    <>
      <section className={styles.panel} aria-label="تحليل تجربة المستخدم">
        <h2>1. تحليل تجربة المستخدم</h2>
        <p>
          رتّب المشكلات بأزرار الأسهم حسب التأثير؛ كل مشكلة تحتاج دليلًا واحتياجًا
          وتحسينًا وافتراضًا قابلًا للاختبار (10 أحرف على الأقل لكل وصف).
        </p>
        {d.issues.map((v, i) => (
          <fieldset className={styles.item} key={v.id}>
            <legend>
              المشكلة {i + 1} · الأولوية {v.priority}
            </legend>
            {(
              [
                { key: "problem", label: "وصف المشكلة", max: 220 },
                { key: "need", label: "احتياج المستخدم", max: 200 },
                { key: "proposal", label: "التحسين المقترح وسببه", max: 260 },
                {
                  key: "assumption",
                  label: "الافتراض المطلوب اختباره",
                  max: 200,
                },
              ] as const
            ).map((f) => (
              <label className={styles.field} key={f.key}>
                {f.label}
                <textarea
                  aria-label={`${f.label} ${i + 1}`}
                  rows={2}
                  maxLength={f.max}
                  value={v[f.key]}
                  onChange={(e) => issue(i, { [f.key]: e.target.value })}
                />
              </label>
            ))}
            <fieldset>
              <legend>مراجع الأدلة للمشكلة {i + 1}</legend>
              <div className={styles.actions}>
                {[...initialEvidence, ...(revised ? newEvidence : [])].map(
                  (e) => (
                    <label key={e.id}>
                      <input
                        type="checkbox"
                        aria-label={`دليل ${e.id} للمشكلة ${i + 1}`}
                        checked={v.evidence.includes(e.id)}
                        onChange={(event) =>
                          issue(i, {
                            evidence: event.target.checked
                              ? [...v.evidence, e.id]
                              : v.evidence.filter((k) => k !== e.id),
                          })
                        }
                      />
                      {e.id}
                    </label>
                  ),
                )}
              </div>
            </fieldset>
            <Order
              index={i}
              count={d.issues.length}
              noun="المشكلة"
              shift={(delta) =>
                writeIssues(
                  move(d.issues, i, delta).map((v, index) => ({
                    ...v,
                    priority: index + 1,
                  })),
                )
              }
            />
            <button
              className="button"
              type="button"
              onClick={() =>
                writeIssues(
                  d.issues
                    .filter((_, index) => index !== i)
                    .map((v, index) => ({ ...v, priority: index + 1 })),
                )
              }
              aria-label={`احذف المشكلة ${i + 1}`}
            >
              حذف المشكلة
            </button>
          </fieldset>
        ))}
        <button
          className="button"
          type="button"
          disabled={d.issues.length >= 6}
          onClick={() =>
            writeIssues([
              ...d.issues,
              {
                id: crypto.randomUUID().slice(0, 8),
                problem: "",
                evidence: [],
                priority: d.issues.length + 1,
                need: "",
                proposal: "",
                assumption: "",
              },
            ])
          }
        >
          أضف مشكلة
        </button>
        <small>حتى 6 مشكلات؛ لا يثبت ربط المرجع أن تفسيرك له صحيح.</small>
      </section>
      <section className={styles.panel} aria-label="محرر User Flow">
        <h2>2. User Flow</h2>
        <p>
          ابنِ خطواتك وروابطها. نوع «قرار» له انتقال عادي وآخر للخطأ، وحالة الخطأ
          تعود لمحاولة التصحيح. النجاح نهاية بلا روابط. ترتيب القائمة لا يغيّر
          الروابط.
        </p>
        {d.flow.map((v, i) => (
          <fieldset key={v.id} className={styles.item}>
            <legend>
              خطوة {i + 1} · <code>{v.id}</code>
            </legend>
            <label className={styles.field}>
              اسم الخطوة
              <input
                aria-label={`اسم خطوة ${i + 1}`}
                maxLength={100}
                value={v.label}
                onChange={(e) => node(i, { label: e.target.value })}
              />
            </label>
            <label className={styles.field}>
              نوع الخطوة
              <select
                aria-label={`نوع خطوة ${i + 1}`}
                value={v.kind}
                onChange={(e) => {
                  const kind = e.target.value as FlowNode["kind"];
                  node(i, {
                    kind,
                    next: kind === "success" ? "" : v.next,
                    alternate: kind === "decision" ? v.alternate : "",
                  });
                }}
              >
                {Object.entries(nodeKinds).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {v.kind !== "success" &&
              (v.kind === "decision"
                ? (["next", "alternate"] as const)
                : (["next"] as const)
              ).map((edge) => (
                <label className={styles.field} key={edge}>
                  {edge === "next" ? "الانتقال التالي" : "الانتقال عند الخطأ"}
                  <select
                    aria-label={`${edge === "next" ? "التالي" : "البديل"} لخطوة ${i + 1}`}
                    value={v[edge]}
                    onChange={(e) => node(i, { [edge]: e.target.value })}
                  >
                    <option value="">اختر خطوة</option>
                    {d.flow
                      .filter((n) => n.id !== v.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.id} — {n.label || "غير مسماة"}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
            <Order
              index={i}
              count={d.flow.length}
              noun="الخطوة"
              shift={(delta) => writeFlow(move(d.flow, i, delta))}
            />
            <button
              type="button"
              className="button"
              aria-label={`احذف الخطوة ${i + 1}`}
              onClick={() =>
                writeFlow(
                  d.flow
                    .filter((n) => n.id !== v.id)
                    .map((n) => ({
                      ...n,
                      next: n.next === v.id ? "" : n.next,
                      alternate: n.alternate === v.id ? "" : n.alternate,
                    })),
                )
              }
            >
              حذف الخطوة وروابطها
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          className="button"
          disabled={d.flow.length >= 12}
          onClick={() =>
            writeFlow([
              ...d.flow,
              {
                id: "step-" + crypto.randomUUID().slice(0, 8),
                label: "",
                kind: "step",
                next: "",
                alternate: "",
              },
            ])
          }
        >
          أضف خطوة
        </button>
        <small>
          حتى 12 خطوة. حذف خطوة يمسح الروابط إليها في المسودة فقط؛ راجع الفحوص
          بعدها.
        </small>
      </section>
      <section className={styles.panel} aria-label="Wireframe Builder">
        <h2>3. Wireframe Builder</h2>
        <p>
          ابدأ من مساحة فارغة. أضف عناصر وعدّل تسمياتها وحجمها وترتيبها؛ ليست
          المعاينة تصميمًا جاهزًا أو حكمًا على الجودة.
        </p>
        <div className={styles.palette}>
          {Object.entries(widgetKinds).map(([type, label]) => (
            <button
              key={type}
              type="button"
              className="button"
              disabled={d.widgets.length >= 18}
              onClick={() =>
                writeWidgets([
                  ...d.widgets,
                  {
                    id: "el-" + crypto.randomUUID().slice(0, 8),
                    type: type as Widget["type"],
                    label: "",
                    required: false,
                    inputType: "text",
                    width: "full",
                    height: "compact",
                    forField: "",
                  },
                ])
              }
            >
              أضف {label}
            </button>
          ))}
        </div>
        {d.widgets.map((v, i) => (
          <fieldset key={v.id} className={styles.item}>
            <legend>
              عنصر {i + 1} · {widgetKinds[v.type]} <code>{v.id}</code>
            </legend>
            <label className={styles.field}>
              التسمية / النص
              <input
                aria-label={`تسمية العنصر ${i + 1}`}
                value={v.label}
                maxLength={120}
                onChange={(e) => widget(i, { label: e.target.value })}
              />
            </label>
            {v.type === "input" && (
              <label className={styles.field}>
                نوع الحقل
                <select
                  aria-label={`نوع حقل العنصر ${i + 1}`}
                  value={v.inputType}
                  onChange={(e) =>
                    widget(i, {
                      inputType: e.target.value as Widget["inputType"],
                    })
                  }
                >
                  <option value="text">نص</option>
                  <option value="email">بريد إلكتروني</option>
                </select>
              </label>
            )}
            {["input", "checkbox"].includes(v.type) && (
              <label>
                <input
                  type="checkbox"
                  aria-label={`العنصر ${i + 1} مطلوب`}
                  checked={v.required}
                  onChange={(e) => widget(i, { required: e.target.checked })}
                />
                حقل مطلوب
              </label>
            )}
            <label className={styles.field}>
              عرض العنصر
              <select
                aria-label={`عرض العنصر ${i + 1}`}
                value={v.width}
                onChange={(e) =>
                  widget(i, { width: e.target.value as Widget["width"] })
                }
              >
                <option value="full">كامل الصف</option>
                <option value="half">نصف الصف</option>
              </select>
            </label>
            {["input", "checkbox", "button"].includes(v.type) && (
              <label className={styles.field}>
                ارتفاع التفاعل
                <select
                  aria-label={`ارتفاع العنصر ${i + 1}`}
                  value={v.height}
                  onChange={(e) =>
                    widget(i, { height: e.target.value as Widget["height"] })
                  }
                >
                  <option value="compact">مضغوط — 32px</option>
                  <option value="comfortable">مريح — 48px</option>
                </select>
              </label>
            )}
            {v.type === "error" && (
              <label className={styles.field}>
                الحقل المرتبط بالخطأ
                <select
                  aria-label={`ربط خطأ العنصر ${i + 1}`}
                  value={v.forField}
                  onChange={(e) => widget(i, { forField: e.target.value })}
                >
                  <option value="">اختر الحقل</option>
                  {d.widgets
                    .filter((w) => w.type === "input")
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.label || w.id}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <Order
              index={i}
              count={d.widgets.length}
              noun="العنصر"
              shift={(delta) => writeWidgets(move(d.widgets, i, delta))}
            />
            <button
              type="button"
              className="button"
              aria-label={`احذف العنصر ${i + 1}`}
              onClick={() =>
                writeWidgets(
                  d.widgets
                    .filter((w) => w.id !== v.id)
                    .map((w) => ({
                      ...w,
                      forField: w.forField === v.id ? "" : w.forField,
                    })),
                )
              }
            >
              حذف العنصر
            </button>
          </fieldset>
        ))}
        <label className={styles.field}>
          تخطيط نسخة الهاتف
          <select
            aria-label="أعمدة الهاتف"
            value={artifact.files.mobileColumns}
            onChange={(e) => set("mobileColumns", e.target.value)}
          >
            <option value="2">يسمح بعمودين للعناصر النصفية</option>
            <option value="1">عمود واحد</option>
          </select>
        </label>
        <small>
          حتى 18 عنصرًا؛ النص آمن ويُعرض كما كتبته، ولا ينفذ HTML أو JavaScript.
        </small>
      </section>
      <label className={styles.field}>
        تبرير التصميم{" "}
        {revised ? "وتفسير التغيير بالأدلة الجديدة" : "واختياراتك"}
        <textarea
          aria-label="تبرير التصميم"
          rows={4}
          minLength={30}
          maxLength={1200}
          value={d.explanation}
          onChange={(e) => set("explanation", e.target.value)}
        />
        <small>30–1200 حرف؛ جودة التبرير للمراجعة البشرية.</small>
      </label>
    </>
  );
}
