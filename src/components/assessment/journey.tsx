"use client";
import { useEffect } from "react";
import { Check, LockKeyhole } from "lucide-react";
import type { AttemptKind } from "@/lib/cloud/codec";
import { journeyProgress } from "@/lib/assessment/progress";
import styles from "./journey.module.css";

export function AssessmentJourney({
  kind,
  payload,
  storage = "available",
  checksFresh,
  rationaleReady,
}: {
  kind: AttemptKind;
  payload: unknown | null;
  storage?: string;
  checksFresh?: boolean;
  rationaleReady?: boolean;
}) {
  const p = journeyProgress(kind, payload);
  const unsafe = storage !== "available";
  const hasPayload = !!payload;
  useEffect(() => {
    if (!unsafe || !hasPayload) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const intercept = (e: MouseEvent) => {
      const link = (e.target as Element).closest("a[href]");
      if (
        link &&
        !link.getAttribute("href")?.startsWith("#") &&
        !window.confirm(
          "التخزين غير متاح. قد تفقد تعديلات هذه الجلسة عند المغادرة. هل تريد المتابعة؟",
        )
      )
        e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", intercept, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", intercept, true);
    };
  }, [unsafe, hasPayload]);
  return (
    <>
      <section className={styles.journey} aria-label="دليل مراحل المحاولة">
        <ol className={styles.steps}>
          {p.labels.map((label, i) => (
            <li
              key={label}
              aria-current={i === p.current ? "step" : undefined}
              data-state={
                i < p.current ? "done" : i === p.current ? "current" : "locked"
              }
            >
              <span aria-hidden>
                {i < p.current ? (
                  <Check size={16} />
                ) : i > p.current ? (
                  <LockKeyhole size={14} />
                ) : (
                  i + 1
                )}
              </span>
              <div>
                {label}
                <small>
                  {i < p.current
                    ? "مكتملة"
                    : i === p.current
                      ? "المرحلة الحالية"
                      : "تُفتح بعد المتطلبات السابقة"}
                </small>
              </div>
            </li>
          ))}
        </ol>
        <div className={styles.guidance}>
          <div>
            <strong>
              {!payload ? "ابدأ بفهم المهمة" : p.labels[p.current]}
            </strong>
            <p>
              {p.complete
                ? "راجع النسخ المثبتة والفحوص والفروق، ثم نزّل تقرير الأدلة. اكتمال التسليم لا يعني اجتياز الفحوص."
                : kind === "english-four-skills"
                  ? "أنجز متطلبات المرحلة الظاهرة، ثم استخدم زر التثبيت أو المتابعة الخاص بها. تبقى إجابات المراحل المثبتة محفوظة."
                  : p.current === 1 && p.total === 2
                    ? "اقرأ المستجد، وعدّل عملك وفسّر قرارك، ثم أعد الفحص واعتمد النسخة المعدّلة. النسخة الأولى محفوظة."
                    : "راجع البيانات والمتطلبات، وأنجز المخرج وتبرير القرار. شغّل الفحوص قبل اعتماد النسخة؛ لا يلزم اجتيازها كلها لتوثيق التسليم حيث يسمح المحرك."}
            </p>
          </div>
          {!!payload &&
            !p.complete &&
            (checksFresh !== undefined || rationaleReady !== undefined) && (
              <ul aria-label="متطلبات الانتقال">
                {checksFresh !== undefined && (
                  <li>
                    {checksFresh ? "✓" : "○"} فحص يطابق المخرج الحالي{" "}
                    {checksFresh ? "متاح" : "مطلوب قبل الاعتماد"}
                  </li>
                )}
                {rationaleReady !== undefined && (
                  <li>
                    {rationaleReady ? "✓" : "○"} تبرير القرار{" "}
                    {rationaleReady
                      ? "مستوفٍ للحد الأدنى"
                      : "لم يستوفِ الحد الأدنى بعد"}
                  </li>
                )}
              </ul>
            )}
        </div>
        <details>
          <summary>كيف يُحسب التقدم؟</summary>
          <p>
            المراحل الإلزامية المكتملة ÷ {p.total} × 100. مرحلة التقرير تعرض
            النتائج ولا تمنح تقدمًا لمجرد فتحها. تقدم المحاولة منفصل عن نتائج
            الفحوص ومستوى المهارة. تقدم المسار في إنجازاتي يجمع المهام المتاحة
            فيه.
          </p>
        </details>
      </section>
      {!!payload && (
        <aside className={styles.dock} aria-label="تقدم المحاولة الحالية">
          <div>
            <strong>{p.labels[p.current]}</strong>
            <span>
              {p.completed} / {p.total} مراحل مطلوبة · {p.percent}%
            </span>
          </div>
          <progress
            max={p.total}
            value={p.completed}
            aria-label="نسبة تقدم المحاولة"
          />
          <span role="status">
            {storage === "invalid"
              ? "تعذر قبول النسخة المحلية"
              : unsafe
                ? "غير محفوظة على الجهاز — صدّر الأدلة قبل المغادرة"
                : "مسودة محفوظة محليًا · الحفظ السحابي اختياري"}
          </span>
        </aside>
      )}
    </>
  );
}
