"use client";
import { useId, useState } from "react";
import type { FlowNode, Widget } from "@/lib/uiux-task/task";
import { nodeKinds } from "@/lib/uiux-task/task";
import styles from "./uiux.module.css";

export function FlowPreview({ nodes }: { nodes: FlowNode[] }) {
  const [current, setCurrent] = useState("");
  const [trail, setTrail] = useState<string[]>([]);
  const node = nodes.find((n) => n.id === current);
  function go(id: string) {
    setCurrent(id);
    setTrail((t) => [...t.slice(-19), id]);
  }
  return (
    <section className={styles.panel} aria-label="معاينة User Flow">
      <h3>User Flow — المسار الذي صممته</h3>
      {!nodes.length ? (
        <p>لا توجد خطوات؛ أضفها في المحرر.</p>
      ) : (
        <ol>
          {nodes.map((n) => (
            <li key={n.id}>
              <strong>{n.label || "خطوة بلا اسم"}</strong> · {nodeKinds[n.kind]}
              <small>
                التالي:{" "}
                {nodes.find((s) => s.id === n.next)?.label || n.next || "—"}{" "}
                {n.kind === "decision" && (
                  <>
                    {" "}
                    · البديل عند الخطأ:{" "}
                    {nodes.find((s) => s.id === n.alternate)?.label ||
                      n.alternate ||
                      "—"}
                  </>
                )}
              </small>
            </li>
          ))}
        </ol>
      )}
      <button
        className="button"
        type="button"
        onClick={() => {
          setTrail([]);
          setCurrent(nodes.find((n) => n.kind === "start")?.id ?? "");
        }}
      >
        جرّب المسار من البداية
      </button>
      <div role="status" aria-live="polite">
        {node ? (
          <>
            <p>أنت عند: {node.label || node.id}</p>
            {node.kind === "success" && (
              <p>وصلت إلى حالة النجاح التي أضفتها.</p>
            )}
          </>
        ) : current ? (
          <p>الرابط يشير إلى خطوة محذوفة؛ صحح التدفق.</p>
        ) : (
          <p>ابدأ المحاكاة لرؤية انتقالاتك؛ لا تسجيل حقيقي.</p>
        )}
      </div>
      {node?.next && (
        <button type="button" className="button" onClick={() => go(node.next)}>
          انتقل: {nodes.find((n) => n.id === node.next)?.label || node.next}
        </button>
      )}
      {node?.kind === "decision" && node.alternate && (
        <button
          type="button"
          className="button"
          onClick={() => go(node.alternate)}
        >
          مسار الخطأ:{" "}
          {nodes.find((n) => n.id === node.alternate)?.label || node.alternate}
        </button>
      )}
      {trail.length > 0 && (
        <p>أثر التجربة: {trail.join(" ← ")} (آخر 20 انتقالًا)</p>
      )}
    </section>
  );
}
export function WireframePreview({
  widgets,
  mobileColumns,
  device,
  name,
}: {
  widgets: Widget[];
  mobileColumns: 1 | 2;
  device: "mobile" | "desktop";
  name: string;
}) {
  const prefix = useId();
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const invalid = (w: Widget) =>
    (w.required && !values[w.id]) ||
    (w.type === "input" &&
      w.inputType === "email" &&
      !!values[w.id] &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(values[w.id])));
  return (
    <figure className={styles.figure} aria-label={name}>
      <figcaption>
        {name} · {device === "mobile" ? "Mobile" : "Desktop"}
      </figcaption>
      <p className={styles.hint}>
        محتوى من تصميم المرشح. تجربة منخفضة الدقة بسلوك تحقق موحد؛ لا ترسل
        بيانات ولا تستخدم معلومات شخصية.
      </p>
      <div className={styles.canvasScroll}>
        <form
          className={styles.frame}
          data-device={device}
          data-columns={mobileColumns}
          aria-label={"نموذج تجريبي: " + name}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setStatus(
              widgets.some(
                (w) => ["input", "checkbox"].includes(w.type) && invalid(w),
              )
                ? "error"
                : "success",
            );
          }}
        >
          {widgets.length === 0 && <p>مساحة فارغة؛ أضف عناصر لبناء تصميمك.</p>}
          {widgets.map((w) => {
            const fieldId = prefix + w.id;
            const errors = widgets.filter(
              (m) => m.type === "error" && m.forField === w.id,
            );
            const cls =
              styles.widget +
              " " +
              (w.width === "half" ? styles.half : "") +
              " " +
              (w.height === "comfortable"
                ? styles.comfortable
                : styles.compact);
            if (w.type === "error")
              return status === "error" ? (
                <p
                  id={fieldId}
                  key={w.id}
                  className={styles.previewError}
                  role="alert"
                >
                  {w.label || "رسالة بلا تسمية"}
                </p>
              ) : null;
            if (w.type === "success")
              return status === "success" ? (
                <p key={w.id} className={styles.previewSuccess} role="status">
                  {w.label || "رسالة بلا تسمية"}
                </p>
              ) : null;
            return (
              <div key={w.id} className={cls}>
                {w.type === "heading" ? (
                  <h3>{w.label || "عنوان بلا تسمية"}</h3>
                ) : w.type === "text" ? (
                  <p>{w.label || "نص فارغ"}</p>
                ) : w.type === "button" ? (
                  <button type="submit">{w.label || "زر بلا تسمية"}</button>
                ) : w.type === "checkbox" ? (
                  <label>
                    <input
                      type="checkbox"
                      checked={!!values[w.id]}
                      required={w.required}
                      onChange={(e) => {
                        setValues((v) => ({ ...v, [w.id]: e.target.checked }));
                        setStatus("idle");
                      }}
                    />
                    {w.label || "خيار بلا تسمية"}
                    {w.required && " (مطلوب)"}
                  </label>
                ) : (
                  <>
                    <label htmlFor={fieldId}>
                      {w.label || "حقل بلا تسمية"}
                      {w.required && " (مطلوب)"}
                    </label>
                    <input
                      id={fieldId}
                      type={w.inputType}
                      value={String(values[w.id] ?? "")}
                      required={w.required}
                      maxLength={200}
                      aria-invalid={status === "error" && !!invalid(w)}
                      aria-describedby={
                        status === "error" && errors.length
                          ? errors.map((m) => prefix + m.id).join(" ")
                          : undefined
                      }
                      onChange={(e) => {
                        setValues((v) => ({ ...v, [w.id]: e.target.value }));
                        setStatus("idle");
                      }}
                    />
                  </>
                )}
              </div>
            );
          })}
        </form>
      </div>
    </figure>
  );
}
