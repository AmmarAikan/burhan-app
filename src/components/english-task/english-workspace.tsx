"use client";
import { AccountSaveLink } from "@/components/account/save-link";
import Link from "next/link";
import { useState } from "react";
import {
  createAssessment,
  submitArtifact,
  type AssessmentAttempt,
  type Artifact,
  type ObjectiveCheck,
} from "@/lib/assessment/attempt";
import {
  checkEmail,
  emptyEmail,
  englishTask,
  mailFields,
  parseOptions,
} from "@/lib/english-task/task";
import {
  saveEnglishAttempt,
  useEnglishAttempt,
} from "@/lib/english-task/store";
import { EnglishScenario } from "./scenario";
import { EnglishReport } from "./english-report";
import base from "../web-task/workspace.module.css";
import styles from "./english.module.css";

type CheckRun = {
  attemptId: string;
  stage: number;
  artifact: Artifact;
  checks: ObjectiveCheck[];
  at: string;
};
export function EnglishWorkspace() {
  const { attempt, storage } = useEnglishAttempt();
  const [result, setResult] = useState<CheckRun | null>(null),
    [error, setError] = useState("");
  const [showReport, setShowReport] = useState(false),
    [restart, setRestart] = useState(false);
  const revised = attempt?.artifacts.length === 1,
    complete = attempt?.artifacts.length === 2;
  const currentResults = Boolean(
    attempt &&
    result &&
    result.attemptId === attempt.id &&
    result.stage === attempt.artifacts.length &&
    JSON.stringify(result.artifact) === JSON.stringify(attempt.draft),
  );
  function start() {
    saveEnglishAttempt(() =>
      createAssessment(
        englishTask,
        emptyEmail,
        crypto.randomUUID(),
        new Date().toISOString(),
      ),
    );
    setResult(null);
    setError("");
    setShowReport(false);
    setRestart(false);
  }
  function change(update: (current: AssessmentAttempt) => AssessmentAttempt) {
    try {
      saveEnglishAttempt((current) => {
        if (
          !current ||
          current.id !== attempt?.id ||
          current.artifacts.length === 2
        )
          throw new Error("المحاولة تغيرت.");
        return update(current);
      });
      setError("");
    } catch {
      setError(
        "لم يُحفظ التعديل. راجع حدود الحقول (و300 سطر لكل حقل)، أو أعد تحميل المحاولة إذا تغيرت في تبويب آخر.",
      );
    }
  }
  function edit(field: string, value: string) {
    change((a) => ({
      ...a,
      draft: { ...a.draft, files: { ...a.draft.files, [field]: value } },
    }));
  }
  function runChecks() {
    if (!attempt) return;
    setError("");
    setResult({
      attemptId: attempt.id,
      stage: attempt.artifacts.length,
      artifact: structuredClone(attempt.draft),
      checks: checkEmail(attempt.draft, revised),
      at: new Date().toISOString(),
    });
  }
  function submit() {
    if (!attempt || !result || !currentResults) return;
    if (attempt.rationale.trim().length < 20) {
      setError("اكتب تبريرًا من 20 حرفًا على الأقل قبل اعتماد الرسالة.");
      return;
    }
    try {
      saveEnglishAttempt((current) => {
        if (!current || current.id !== attempt.id)
          throw new Error("المحاولة تغيرت.");
        return submitArtifact(
          current,
          englishTask,
          result.checks,
          result.artifact,
          result.at,
          new Date().toISOString(),
        );
      });
      setError("");
      setResult(null);
      if (revised) setShowReport(true);
    } catch {
      setError("نتائج الفحص لا تطابق النسخة الحالية. أعد الفحص قبل الاعتماد.");
    }
  }
  return (
    <main id="main" className={`page-width ${base.page} ${styles.page}`}>
      <AccountSaveLink kind="english" />
      <Link className={base.back} href="/tracks/english">
        العودة إلى مسار الإنجليزية المهنية
      </Link>
      <header className={base.header}>
        <p>الإنجليزية المهنية · مبتدئ · الإصدار {englishTask.taskVersion}</p>
        <h1>{englishTask.title}</h1>
        <p>اكتب ردًا عمليًا، ثم تعامل مع تغير حالة الطلب ووثّق تعديلك.</p>
      </header>
      <p className={base.notice}>
        الفحوص بنيوية فقط؛ مراجعة اللغة والمعنى بشرية. المراجعة اللغوية الآلية
        غير منفذة، ولا مستوى CEFR معتمد. الحفظ محلي والمحاولة غير مراقبة.
      </p>
      {storage === "invalid" && (
        <p role="alert" className={base.warning}>
          بيانات هذه المهمة غير صالحة أو من إصدار غير مدعوم. لم تُستبدل تلقائيًا؛
          بدء محاولة جديدة يستبدل بيانات الإنجليزية فقط.
        </p>
      )}
      {storage === "unavailable" && (
        <p role="alert" className={base.warning}>
          التخزين المحلي غير متاح أو ممتلئ. يمكنك العمل في هذه الجلسة، لكن الحفظ
          بعد إغلاق الصفحة غير مضمون.
        </p>
      )}
      {!showReport && !complete && <EnglishScenario />}
      {!attempt ? (
        <section className={base.panel} aria-label="متطلبات مهمة البريد">
          <h2>متطلبات المهمة</h2>
          <ul>
            {englishTask.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <h3>حدود التقييم</h3>
          <ul>
            {englishTask.constraints.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <button type="button" className="button primary" onClick={start}>
            {storage === "invalid"
              ? "بدء محاولة جديدة واستبدال البيانات غير الصالحة"
              : "ابدأ مهمة البريد المهني"}
          </button>
        </section>
      ) : (
        <>
          <ol className={base.steps} aria-label="مراحل مهمة البريد">
            <li aria-current={!revised && !complete ? "step" : undefined}>
              1. الرسالة الأولى
            </li>
            <li aria-current={revised ? "step" : undefined}>
              2. المستجد والتعديل
            </li>
            <li aria-current={complete ? "step" : undefined}>
              3. تقرير الأدلة
            </li>
          </ol>
          {attempt.artifacts.length > 0 && !showReport && !complete && (
            <section className={base.event} aria-label="مستجد البريد">
              <h2>مستجد حالة الطلب</h2>
              <p>{englishTask.unexpectedEvent.text}</p>
              <ul>
                {englishTask.unexpectedEvent.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p>
                الرسالة الأولى مثبتة؛ تعديلاتك التالية محفوظة في نسخة منفصلة.
              </p>
            </section>
          )}
          {!showReport && !complete && (
            <>
              <details className={base.panel}>
                <summary>متطلبات البريد وحدود الفحوص</summary>
                <ul>
                  {englishTask.requirements.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <ul>
                  {englishTask.constraints.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </details>
              <div className={styles.workGrid}>
                <section
                  className={base.editor}
                  aria-labelledby="mail-editor-title"
                >
                  <div className={base.panelHeading}>
                    <h2 id="mail-editor-title">محرر البريد</h2>
                    <span>{revised ? "النسخة المعدّلة" : "النسخة الأولى"}</span>
                  </div>
                  {mailFields.map((field) => (
                    <div className={styles.field} key={field.id}>
                      <label htmlFor={`mail-${field.id}`}>{field.label}</label>
                      <textarea
                        id={`mail-${field.id}`}
                        lang="en"
                        dir="ltr"
                        rows={field.rows}
                        maxLength={field.max}
                        value={attempt.draft.files[field.id]}
                        aria-describedby={`limit-${field.id}`}
                        onChange={(e) => edit(field.id, e.target.value)}
                      />
                      <small id={`limit-${field.id}`}>
                        {attempt.draft.files[field.id].trim().length} حرفًا —
                        المطلوب {field.min}–{field.max} بعد إزالة مسافات الأطراف
                      </small>
                    </div>
                  ))}
                </section>
                <section
                  className={base.panel}
                  aria-labelledby="mail-facts-title"
                >
                  <h2 id="mail-facts-title">حقائق الرد المنظمة</h2>
                  <p className={base.note}>
                    سجّل القيم التي تقصد توصيلها. صحة هذه الحقول لا تثبت أنك
                    شرحتها في البريد؛ اتساق النص معها يحتاج مراجعة بشرية.
                  </p>
                  <div className={styles.field}>
                    <label htmlFor="mail-order">مرجع الطلب المنظم</label>
                    <input
                      id="mail-order"
                      dir="ltr"
                      maxLength={40}
                      value={attempt.draft.files.orderId}
                      onChange={(e) => edit("orderId", e.target.value)}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="mail-date">الموعد التقديري المنظم</label>
                    <select
                      id="mail-date"
                      value={attempt.draft.files.deliveryDate}
                      onChange={(e) => edit("deliveryDate", e.target.value)}
                    >
                      <option value="">اختر الموعد</option>
                      {[
                        "2026-12-02",
                        "2026-12-03",
                        "2026-12-04",
                        ...(revised ? ["2026-12-07", "2026-12-08"] : []),
                      ].map((date) => (
                        <option key={date} value={date}>
                          {date}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="mail-resolution">الإجراء المنظم</label>
                    <select
                      id="mail-resolution"
                      value={attempt.draft.files.resolution}
                      onChange={(e) => edit("resolution", e.target.value)}
                    >
                      <option value="">اختر الإجراء</option>
                      <option value="delivery-update">
                        تحديث التسليم والمتابعة
                      </option>
                      {revised && (
                        <option value="wait-or-refund">
                          عرض انتظار الشحنة أو استرداد المبلغ
                        </option>
                      )}
                      <option value="guaranteed-delivery">
                        ضمان الوصول في الموعد
                      </option>
                    </select>
                  </div>
                  {revised ? (
                    <fieldset className={styles.options}>
                      <legend>خيارات العميل المنظمة</legend>
                      {(["wait", "refund"] as const).map((option) => (
                        <label key={option}>
                          <input
                            type="checkbox"
                            checked={(
                              parseOptions(attempt.draft.files.options) ?? []
                            ).includes(option)}
                            onChange={(e) => {
                              const selected = new Set(
                                parseOptions(attempt.draft.files.options) ?? [],
                              );
                              if (e.target.checked) selected.add(option);
                              else selected.delete(option);
                              edit(
                                "options",
                                JSON.stringify([...selected].sort()),
                              );
                            }}
                          />
                          {option === "wait"
                            ? "انتظار الشحنة"
                            : "طلب استرداد المبلغ"}
                        </label>
                      ))}
                    </fieldset>
                  ) : (
                    <p className={base.note}>
                      لا خيارات استرداد معتمدة في هذه المرحلة؛ اتبع سياسة المهمة
                      الأولى.
                    </p>
                  )}
                </section>
              </div>
              <section
                className={base.panel}
                aria-labelledby="mail-checks-title"
              >
                <h2 id="mail-checks-title">الفحوص الموضوعية للنسخة الحالية</h2>
                <p className={base.note}>
                  لا بحث عن كلمات مفتاحية لإثبات جودة اللغة أو المعنى. يمكن حفظ
                  نسخة لم تجتز، مع إبقاء الإخفاقات في التقرير.
                </p>
                <button type="button" className="button" onClick={runChecks}>
                  افحص متطلبات البريد
                </button>
                {currentResults && result ? (
                  <div role="status">
                    <p>
                      {result.checks.filter((c) => c.passed).length} من{" "}
                      {result.checks.length} فحوص موضوعية ناجحة؛ دون حكم لغوي.
                    </p>
                    <ul className={base.checks}>
                      {result.checks.map((c) => (
                        <li key={c.id} data-testid={`email-check-${c.id}`}>
                          <strong className={c.passed ? base.pass : base.fail}>
                            {c.passed ? "اجتاز" : "لم يجتز"}
                          </strong>
                          <span>
                            {c.label}
                            <small>{c.detail}</small>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p role="status">
                    لم تُفحص هذه النسخة بعد. تغيير أي حقل في البريد أو الحقائق
                    المنظمة يتطلب إعادة الفحص.
                  </p>
                )}
                <label className={base.rationale} htmlFor="mail-rationale">
                  {revised ? "تبرير تعديل البريد" : "تبرير الرد الأول"}
                </label>
                <textarea
                  id="mail-rationale"
                  rows={3}
                  maxLength={1200}
                  value={attempt.rationale}
                  onChange={(e) =>
                    change((a) => ({ ...a, rationale: e.target.value }))
                  }
                />
                <div className={base.actions}>
                  <button
                    type="button"
                    className="button primary"
                    disabled={!currentResults}
                    onClick={submit}
                  >
                    {revised
                      ? "اعتمد الرسالة المعدلة واعرض التقرير"
                      : "اعتمد الرسالة الأولى وأظهر المستجد"}
                  </button>
                  {attempt.artifacts.length > 0 && (
                    <button
                      type="button"
                      className="button"
                      onClick={() => setShowReport(true)}
                    >
                      عرض تقرير البريد الحالي
                    </button>
                  )}
                </div>
              </section>
            </>
          )}
          {error && (
            <p role="alert" className={base.error}>
              {error}
            </p>
          )}
          {(showReport || complete) && (
            <>
              <EnglishReport attempt={attempt} />
              {!complete && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setShowReport(false)}
                >
                  العودة إلى تعديل البريد
                </button>
              )}
            </>
          )}
          {complete && (
            <div className={base.panel}>
              {restart ? (
                <>
                  <p>
                    بدء محاولة جديدة يستبدل سجل الإنجليزية فقط. نزّل التقرير
                    للاحتفاظ به قبل المتابعة.
                  </p>
                  <div className={base.actions}>
                    <button
                      type="button"
                      className="button"
                      onClick={() => setRestart(false)}
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      className="button primary"
                      onClick={start}
                    >
                      تأكيد بدء محاولة جديدة
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="button"
                  onClick={() => setRestart(true)}
                >
                  بدء محاولة جديدة
                </button>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
