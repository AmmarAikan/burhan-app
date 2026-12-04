"use client";
import { AssessmentJourney } from "@/components/assessment/journey";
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
  checkAnalysis,
  dataTask,
  emptyData,
  regions,
} from "@/lib/data-task/task";
import { saveDataAttempt, useDataAttempt } from "@/lib/data-task/store";
import { DataReport } from "./data-report";
import { SourceTable } from "./source-table";
import base from "../web-task/workspace.module.css";
import styles from "./data.module.css";
type CheckRun = {
  attemptId: string;
  stage: number;
  artifact: Artifact;
  checks: ObjectiveCheck[];
  at: string;
};
export function DataWorkspace() {
  const { attempt, storage } = useDataAttempt();
  const [result, setResult] = useState<CheckRun | null>(null);
  const [error, setError] = useState(""),
    [showReport, setShowReport] = useState(false),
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
  function failedField(field: string) {
    const id =
      field === "weightedRate"
        ? "weighted-rate"
        : field.replace(/Net$/, "-net").replace(/Rate$/, "-rate");
    return (
      !!currentResults && !!result?.checks.some((c) => c.id === id && !c.passed)
    );
  }
  function fieldMessage(field: string) {
    return failedField(field) ? (
      <p id={`${field}-check-error`} className="field-error">
        لم يجتز هذا الحقل فحص القواعد. راجع بيانات المرحلة ومتطلباتها، ثم أعد
        الفحص.
      </p>
    ) : null;
  }
  function start() {
    saveDataAttempt(() =>
      createAssessment(
        dataTask,
        emptyData,
        crypto.randomUUID(),
        new Date().toISOString(),
      ),
    );
    setResult(null);
    setError("");
    setShowReport(false);
    setRestart(false);
  }
  function change(update: (a: AssessmentAttempt) => AssessmentAttempt) {
    try {
      saveDataAttempt((current) => {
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
        "لم يُحفظ التعديل. راجع حدود الحقول و300 سطر لكل حقل، أو أعد التحميل إذا تغيرت المحاولة في تبويب آخر.",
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
      checks: checkAnalysis(attempt.draft, revised),
      at: new Date().toISOString(),
    });
  }
  function submit() {
    if (!attempt || !result || !currentResults) return;
    if (attempt.rationale.trim().length < 20) {
      setError("اكتب تبريرًا من 20 حرفًا على الأقل قبل اعتماد التحليل.");
      return;
    }
    try {
      saveDataAttempt((current) => {
        if (!current || current.id !== attempt.id)
          throw new Error("المحاولة تغيرت.");
        return submitArtifact(
          current,
          dataTask,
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
    <main
      id="main"
      className={`page-width ${base.page} ${styles.page}`}
      data-workspace="data"
      data-active={!!attempt && !complete && !showReport}
    >
      <AccountSaveLink kind="data" />
      <Link className={base.back} href="/tracks/data">
        العودة إلى مسار تحليل البيانات
      </Link>
      <header className={base.header}>
        <p>تحليل البيانات · مبتدئ · الإصدار {dataTask.taskVersion}</p>
        <h1>{dataTask.title}</h1>
        <p>
          أنت محلل عمليات في شركة افتراضية. حوّل بيانات الطلبات والمرتجعات إلى
          مؤشرات وتوصية قابلة للمراجعة.
        </p>
      </header>
      <AssessmentJourney
        kind="data"
        payload={attempt}
        storage={storage}
        checksFresh={!!currentResults}
        rationaleReady={!!attempt && attempt.rationale.trim().length >= 20}
      />
      <p className={base.notice}>
        الفحوص حسابية وبنيوية؛ جودة التوصية والتبرير للمراجعة البشرية. حفظ محلي
        لا يثبت هوية المرشح أو أصالة البيانات.
      </p>
      {storage === "invalid" && (
        <p role="alert" className={base.warning}>
          بيانات هذه المهمة غير صالحة أو من إصدار غير مدعوم. لم تُستبدل تلقائيًا؛
          بدء محاولة جديدة يستبدل بيانات تحليل العمليات فقط.
        </p>
      )}
      {storage === "unavailable" && (
        <p role="alert" className={base.warning}>
          التخزين المحلي غير متاح أو ممتلئ. يمكنك العمل في هذه الجلسة، لكن الحفظ
          بعد إغلاق الصفحة غير مضمون.
        </p>
      )}
      <div className={styles.workspaceLayout} data-active={!!attempt && !complete && !showReport}>
        {!showReport && !complete && (
          <section
            className={base.panel}
            aria-label="بيانات العمليات"
            data-reference
          >
            <h2>سجل العمليات</h2>
            <p>
              {dataTask.scenarioData.source}. احسب المؤشرات بنفسك من المصدر؛ لن
              يعرض الفحص الحل الرقمي.
            </p>
            <SourceTable revised={revised} download />
          </section>
        )}
        {!attempt ? (
          <section className={base.panel} aria-label="متطلبات تحليل العمليات">
            <h2>متطلبات المهمة</h2>
            <ul>
              {dataTask.requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <h3>حدود التقييم</h3>
            <ul>
              {dataTask.constraints.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <button className="button primary" type="button" onClick={start}>
              {storage === "invalid"
                ? "بدء محاولة جديدة واستبدال البيانات غير الصالحة"
                : "ابدأ مهمة تحليل العمليات"}
            </button>
          </section>
        ) : (
          <>
            {revised && !showReport && (
              <section className={base.event} aria-label="مستجد البيانات">
                <h2>تصحيح سجل العمليات</h2>
                <p>{dataTask.unexpectedEvent.text}</p>
                <ul>
                  {dataTask.unexpectedEvent.requirements.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p>النسخة الأولى مثبتة؛ التعديلات التالية في نسخة مستقلة.</p>
              </section>
            )}
            {!showReport && !complete && (
              <>
                <details className={base.panel}>
                  <summary>تعريفات الحساب ومتطلبات التحليل</summary>
                  <ul>
                    {dataTask.requirements.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </details>
                <section
                  className={base.panel}
                  aria-labelledby="data-analysis-title"
                >
                  <div className={base.panelHeading}>
                    <h2 id="data-analysis-title">مساحة التحليل</h2>
                    <span>{revised ? "النسخة المعدّلة" : "النسخة الأولى"}</span>
                  </div>
                  <p className={base.note} id="numeric-help">
                    أدخل الأعداد دون علامة % أو فواصل آلاف، وبحد أقصى منزلتين
                    عشريتين. تُقبل الأرقام العربية والإنجليزية والفاصل العشري ٫
                    أو النقطة.
                  </p>
                  <div className={styles.fields}>
                    {regions.map((r) => (
                      <fieldset key={r.id} className={styles.region}>
                        <legend>{r.name}</legend>
                        {(["Net", "Rate"] as const).map((metric) => (
                          <div className={styles.field} key={metric}>
                            <label htmlFor={r.id + metric}>
                              {metric === "Net"
                                ? "صافي الطلبات"
                                : "معدل المرتجعات (%)"}
                              : {r.name}
                            </label>
                            <input
                              id={r.id + metric}
                              dir="ltr"
                              type="text"
                              inputMode="decimal"
                              maxLength={32}
                              aria-invalid={failedField(r.id + metric)}
                              aria-describedby={`numeric-help${failedField(r.id + metric) ? ` ${r.id + metric}-check-error` : ""}`}
                              value={attempt.draft.files[r.id + metric]}
                              onChange={(e) =>
                                edit(r.id + metric, e.target.value)
                              }
                            />
                            {fieldMessage(r.id + metric)}
                          </div>
                        ))}
                      </fieldset>
                    ))}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="weightedRate">
                      معدل المرتجعات الإجمالي الموزون (%)
                    </label>
                    <input
                      id="weightedRate"
                      dir="ltr"
                      inputMode="decimal"
                      maxLength={32}
                      aria-invalid={failedField("weightedRate")}
                      aria-describedby={`numeric-help${failedField("weightedRate") ? " weightedRate-check-error" : ""}`}
                      value={attempt.draft.files.weightedRate}
                      onChange={(e) => edit("weightedRate", e.target.value)}
                    />
                    {fieldMessage("weightedRate")}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="priority">
                      المنطقة ذات الأولوية (الأعلى معدل مرتجعات)
                    </label>
                    <select
                      id="priority"
                      aria-invalid={failedField("priority")}
                      aria-describedby={
                        failedField("priority")
                          ? "priority-check-error"
                          : undefined
                      }
                      value={attempt.draft.files.priority}
                      onChange={(e) => edit("priority", e.target.value)}
                    >
                      <option value="">حدد المنطقة</option>
                      {regions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    {fieldMessage("priority")}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="recommendation">توصية العمليات</label>
                    <textarea
                      id="recommendation"
                      rows={5}
                      maxLength={2000}
                      value={attempt.draft.files.recommendation}
                      onChange={(e) => edit("recommendation", e.target.value)}
                      aria-invalid={failedField("recommendation")}
                      aria-describedby={`recommendation-help${failedField("recommendation") ? " recommendation-check-error" : ""}`}
                    />
                    <small id="recommendation-help">
                      40–2000 حرف. اقترح إجراءً قابلًا للتنفيذ واربطه بالأدلة؛
                      جودة النص للمراجع البشري.
                    </small>
                    {fieldMessage("recommendation")}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="limitations">
                      حدود الاستنتاج والمعلومات الإضافية
                    </label>
                    <textarea
                      id="limitations"
                      rows={4}
                      maxLength={1000}
                      value={attempt.draft.files.limitations}
                      onChange={(e) => edit("limitations", e.target.value)}
                      aria-invalid={failedField("limitations")}
                      aria-describedby={`limitations-help${failedField("limitations") ? " limitations-check-error" : ""}`}
                    />
                    <small id="limitations-help">
                      20–1000 حرف. ما الذي لا تثبته هذه البيانات؟ وما المعلومات
                      التي تحتاجها؟
                    </small>
                    {fieldMessage("limitations")}
                  </div>
                </section>
                <section
                  className={base.panel}
                  aria-labelledby="data-checks-title"
                >
                  <h2 id="data-checks-title">الفحوص الموضوعية</h2>
                  <p className={base.note}>
                    الفحوص لا تقيم جودة التوصية أو استنتاج السببية. يمكن اعتماد
                    نسخة لم تجتز، وتبقى الإخفاقات ظاهرة في تقريرها.
                  </p>
                  <button className="button" type="button" onClick={runChecks}>
                    افحص متطلبات التحليل
                  </button>
                  {currentResults && result ? (
                    <div role="status">
                      <p>
                        {result.checks.filter((c) => c.passed).length} من{" "}
                        {result.checks.length} فحوص ناجحة؛ جودة التوصية للمراجعة
                        البشرية.
                      </p>
                      <ul className={base.checks}>
                        {result.checks.map((c) => (
                          <li key={c.id} data-testid={`data-check-${c.id}`}>
                            <strong
                              className={c.passed ? base.pass : base.fail}
                            >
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
                      لم تُفحص هذه النسخة بعد. تغيير أي مخرج يتطلب إعادة الفحص.
                    </p>
                  )}
                  <label className={base.rationale} htmlFor="data-rationale">
                    {revised
                      ? "تبرير تغير القرار أو بقائه"
                      : "تبرير القرار الأول"}
                  </label>
                  <textarea
                    id="data-rationale"
                    rows={4}
                    maxLength={1200}
                    value={attempt.rationale}
                    onChange={(e) =>
                      change((a) => ({ ...a, rationale: e.target.value }))
                    }
                    aria-describedby="rationale-help"
                  />
                  <p id="rationale-help" className={base.note}>
                    20–1200 حرف. اشرح سبب اختيارك وكيف أثرت البيانات على قرارك.
                  </p>
                  <div className={base.actions}>
                    <button
                      className="button primary"
                      type="button"
                      disabled={!currentResults}
                      onClick={submit}
                    >
                      {revised
                        ? "اعتمد التحليل المعدل واعرض التقرير"
                        : "اعتمد التحليل الأول وأظهر المستجد"}
                    </button>
                    {revised && (
                      <button
                        className="button"
                        type="button"
                        onClick={() => setShowReport(true)}
                      >
                        عرض تقرير التحليل الحالي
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
                <DataReport attempt={attempt} />
                {!complete && (
                  <button
                    className="button"
                    type="button"
                    onClick={() => setShowReport(false)}
                  >
                    العودة إلى إعادة التحليل
                  </button>
                )}
              </>
            )}
            {complete && (
              <div className={base.panel}>
                {restart ? (
                  <>
                    <p>
                      بدء محاولة جديدة يستبدل سجل تحليل العمليات فقط. نزّل
                      التقرير للاحتفاظ به أولًا.
                    </p>
                    <div className={base.actions}>
                      <button
                        className="button"
                        type="button"
                        onClick={() => setRestart(false)}
                      >
                        إلغاء
                      </button>
                      <button
                        className="button primary"
                        type="button"
                        onClick={start}
                      >
                        تأكيد بدء محاولة جديدة
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    className="button"
                    type="button"
                    onClick={() => setRestart(true)}
                  >
                    بدء محاولة جديدة
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
