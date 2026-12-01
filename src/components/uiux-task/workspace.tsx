"use client";
import Link from "next/link";
import { useState } from "react";
import { createAssessment, type Artifact } from "@/lib/assessment/attempt";
import {
  uiuxTask,
  emptyUiux,
  uiuxStorageKey,
  initialEvidence,
  newEvidence,
  readDesign,
  checkUiux,
  commitDesign,
  uiuxAttemptSchema,
} from "@/lib/uiux-task/task";
import { useUiuxAttempt, saveUiuxAttempt } from "@/lib/uiux-task/store";
import { AccountSaveLink } from "../account/save-link";
import { DesignEditor } from "./editor";
import { WireframePreview, FlowPreview } from "./preview";
import { UiuxReport } from "./report";
import styles from "./uiux.module.css";
export function UiuxWorkspace() {
  const { attempt, storage } = useUiuxAttempt();
  const [error, setError] = useState(""),
    [restart, setRestart] = useState(false),
    [consent, setConsent] = useState(false),
    [report, setReport] = useState(false),
    [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [checked, setChecked] = useState<{
    artifact: Artifact;
    at: string;
  } | null>(null);
  const revised = attempt?.artifacts.length === 1,
    complete = attempt?.artifacts.length === 2;
  const fresh =
    !!checked &&
    JSON.stringify(checked.artifact) === JSON.stringify(attempt?.draft);
  function start() {
    try {
      if ((attempt || storage === "invalid") && !consent)
        throw Error("وافق على بدء نسخة جديدة وحفظ السابقة احتياطيًا أولًا.");
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(uiuxStorageKey);
      } catch {
        /* Memory-only guest session remains usable. */
      }
      if (raw !== null)
        localStorage.setItem(
          "burhan:restore-backup:uiux:" + crypto.randomUUID(),
          raw,
        );
      saveUiuxAttempt(() =>
        createAssessment(
          uiuxTask,
          structuredClone(emptyUiux),
          crypto.randomUUID(),
          new Date().toISOString(),
        ),
      );
      setError("");
      setRestart(false);
      setConsent(false);
      setChecked(null);
      setReport(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر البدء دون فقد السابقة.");
    }
  }
  function change(artifact: Artifact) {
    try {
      saveUiuxAttempt((a) => {
        if (
          !a ||
          a.id !== attempt?.id ||
          a.artifacts.length !== attempt.artifacts.length ||
          a.artifacts.length === 2
        )
          throw Error("تغيرت المحاولة في تبويب آخر؛ أعد التحميل.");
        return uiuxAttemptSchema.parse({
          ...a,
          draft: artifact,
          rationale: artifact.files.explanation,
        });
      });
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر حفظ التعديل.");
    }
  }
  function submit() {
    try {
      if (!checked || !fresh) throw Error("افحص التصميم الحالي قبل اعتماده.");
      saveUiuxAttempt((a) => {
        if (!a || a.id !== attempt?.id) throw Error("تغيرت المحاولة.");
        return commitDesign(
          a,
          checked.artifact,
          checked.at,
          new Date().toISOString(),
        );
      });
      setChecked(null);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر اعتماد النسخة.");
    }
  }
  const d = attempt ? readDesign(attempt.draft) : null;
  return (
    <main id="main" className={`page-width ${styles.page}`} dir="rtl">
      <AccountSaveLink kind="uiux" />
      <Link href="/tracks/design">مسار التصميم وتجربة المستخدم</Link>
      <header className={styles.hero}>
        <p>UI/UX · مبتدئ · الإصدار 1</p>
        <h1>تصميم تجربة التسجيل في فعالية</h1>
        <p>حلّل الأدلة، وابنِ التدفق والواجهة، ثم راجع تصميمك بناءً على مستجد.</p>
      </header>
      <aside className={styles.notice}>
        شركة وبيانات اصطناعية. لا تدخل بيانات شخصية. العمل محلي كزائر؛ النقل
        للحساب اختياري وبموافقتك. لا تقييم آلي للإبداع أو الجودة أو الوصول، ولا
        تسجيل فعلي من Wireframe.
      </aside>
      {storage !== "available" && (
        <p role="alert">
          {storage === "invalid"
            ? "بيانات محلية غير صالحة؛ بقيت محفوظة دون حذف. بدء نسخة جديدة يحتاج موافقتك ونسخة احتياطية."
            : "التخزين المحلي ممتلئ أو مرفوض؛ عمل الجلسة باقٍ في الذاكرة، لكن reload قد يفقده. صدّر التقرير."}
        </p>
      )}
      {!attempt || restart ? (
        <section className={styles.panel}>
          <h2>مهمتك لدى مَلتقى</h2>
          <p>
            صفحة التسجيل طويلة، ترتيب الحقول مربك، وزرها وأخطاؤها وتأكيدها غير
            واضحة. المطلوب تصميم من صنعك، وليس اختيار حل جاهز.
          </p>
          {(attempt || storage === "invalid") && (
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              أوافق على بدء نسخة جديدة مع حفظ السابقة احتياطيًا
            </label>
          )}
          <div className={styles.actions}>
            <button type="button" className="button primary" onClick={start}>
              ابدأ مهمة UI/UX
            </button>
            {restart && (
              <button
                type="button"
                className="button"
                onClick={() => setRestart(false)}
              >
                العودة للمحاولة
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          <ol className={styles.steps} aria-label="مراحل UI/UX">
            <li aria-current={!revised && !complete ? "step" : undefined}>
              1. التحليل والتصميم الأول
            </li>
            <li aria-current={revised ? "step" : undefined}>
              2. المستجد والتصميم المعدل
            </li>
            <li aria-current={complete ? "step" : undefined}>
              3. تقرير الأدلة
            </li>
          </ol>
          {complete || report ? (
            <>
              <UiuxReport attempt={attempt} />
              {!complete && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setReport(false)}
                >
                  العودة للمحرر
                </button>
              )}
            </>
          ) : (
            <>
              <section className={styles.panel} aria-label="أدلة الاستخدام">
                <h2>بيانات الاستخدام وملاحظات المستخدمين</h2>
                <ul>
                  {initialEvidence.map((e) => (
                    <li key={e.id}>
                      <strong>{e.id}</strong> — {e.text}
                    </li>
                  ))}
                </ul>
                <p>
                  لا تكشف هذه البيانات السبب وحدها. وثّق الافتراضات بدل عرضها
                  كحقائق.
                </p>
              </section>
              {revised && (
                <aside className={styles.notice} aria-label="مستجد UI/UX">
                  <h2>المستجد — اختبار الهاتف</h2>
                  <p>{uiuxTask.unexpectedEvent.text}</p>
                  <ul>
                    {newEvidence.map((e) => (
                      <li key={e.id}>
                        <strong>{e.id}</strong> — {e.text}
                      </li>
                    ))}
                  </ul>
                  <details>
                    <summary>مراجعة التصميم الأول المثبت</summary>
                    <p>{attempt.artifacts[0].rationale}</p>
                    <FlowPreview
                      nodes={readDesign(attempt.artifacts[0].artifact).flow}
                    />
                    <WireframePreview
                      widgets={
                        readDesign(attempt.artifacts[0].artifact).widgets
                      }
                      mobileColumns={
                        readDesign(attempt.artifacts[0].artifact).mobileColumns
                      }
                      device={device}
                      name="Wireframe الأول المثبت"
                    />
                  </details>
                </aside>
              )}
              <DesignEditor
                artifact={attempt.draft}
                revised={revised}
                change={change}
              />
              <section
                className={styles.panel}
                aria-label="معاينة التصميم الحالي"
              >
                <h2>4. جرّب تصميمك</h2>
                <label className={styles.field}>
                  جهاز المعاينة
                  <select
                    aria-label="جهاز المعاينة"
                    value={device}
                    onChange={(e) =>
                      setDevice(e.target.value as "mobile" | "desktop")
                    }
                  >
                    <option value="mobile">Mobile</option>
                    <option value="desktop">Desktop</option>
                  </select>
                </label>
                <FlowPreview nodes={d!.flow} />
                <WireframePreview
                  key={attempt.draft.files.wireframe}
                  widgets={d!.widgets}
                  mobileColumns={d!.mobileColumns}
                  device={device}
                  name="Wireframe الحالي"
                />
              </section>
              <section className={styles.panel} aria-label="فحوص UI/UX">
                <h2>5. الفحوص والاعتماد</h2>
                <p>
                  الفحوص تتأكد من البنية والمراجع والإعدادات، ولا تثبت جودة
                  التصميم. كل تعديل يحتاج إعادة فحص.
                </p>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setChecked({
                      artifact: structuredClone(attempt.draft),
                      at: new Date().toISOString(),
                    });
                    setError("");
                  }}
                >
                  افحص التصميم
                </button>
                {fresh ? (
                  <ul>
                    {checkUiux(
                      checked!.artifact,
                      revised,
                      attempt.artifacts[0]?.artifact,
                    ).map((c) => (
                      <li key={c.id}>
                        {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>لم يُفحص التصميم الحالي، أو تغير بعد الفحص.</p>
                )}
                <button
                  type="button"
                  className="button primary"
                  disabled={!fresh}
                  onClick={submit}
                >
                  {revised
                    ? "اعتمد التصميم المعدل واعرض التقرير"
                    : "اعتمد التصميم الأول واكشف المستجد"}
                </button>
              </section>
              <button
                type="button"
                className="button"
                onClick={() => setReport(true)}
              >
                عرض تقرير الأدلة الحالي
              </button>
            </>
          )}
          <button
            type="button"
            className="button"
            onClick={() => {
              setRestart(true);
              setConsent(false);
            }}
          >
            بدء نسخة UI/UX جديدة
          </button>
        </>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </main>
  );
}
