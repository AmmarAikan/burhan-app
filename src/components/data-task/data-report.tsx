"use client";
import type { AssessmentAttempt } from "@/lib/assessment/attempt";
import {
  buildDataReport,
  dataTask,
  fieldLabels,
  regionName,
} from "@/lib/data-task/task";
import {
  AttemptHistory,
  EvidenceDiff,
  ReportDownload,
} from "../assessment/evidence-parts";
import { SourceTable } from "./source-table";
import base from "../web-task/workspace.module.css";
import styles from "./data.module.css";
export function DataReport({ attempt }: { attempt: AssessmentAttempt }) {
  const report = buildDataReport(attempt);
  return (
    <section
      className={base.report + " " + styles.report}
      aria-labelledby="data-report-title"
    >
      <div className={base.panelHeading}>
        <div>
          <h2 id="data-report-title">تقرير أدلة تحليل البيانات</h2>
          <p>
            {report.complete ? "اكتملت مرحلتا التسليم" : "محاولة غير مكتملة"}
          </p>
        </div>
        <ReportDownload
          report={report}
          filename={`burhan-data-${attempt.id}.json`}
        />
      </div>
      <p>
        {dataTask.title} · الإصدار {report.taskVersion} · محلل عمليات في شركة
        افتراضية · بيانات اصطناعية
      </p>
      <p className={base.notice}>
        الفحوص تثبت الحسابات واكتمال النص فقط. جودة الاستنتاج والتوصية للمراجعة
        البشرية؛ الحفظ المحلي لا يثبت الأصالة أو هوية المرشح.
      </p>
      <details>
        <summary>بيانات المهمة ومتطلباتها</summary>
        <p>{dataTask.scenarioData.source}</p>
        <ul>
          {dataTask.requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </details>
      {report.unexpectedEvent && (
        <section className={base.event} aria-label="المستجد المسجل">
          <h3>المستجد بعد اعتماد النسخة الأولى</h3>
          <p>{report.unexpectedEvent.text}</p>
        </section>
      )}
      {report.artifacts.map((s) => (
        <section
          key={s.id}
          className={base.snapshot}
          aria-label={
            s.stage === "initial"
              ? "تحليل النسخة الأولى"
              : "تحليل النسخة المعدلة"
          }
        >
          <h3>
            {s.stage === "initial"
              ? "نتائج النسخة الأولى"
              : "نتائج النسخة المعدّلة"}
          </h3>
          <SourceTable revised={s.stage === "revised"} />
          <dl className={styles.results}>
            {Object.entries(s.artifact.files).map(([field, value]) => (
              <div key={field}>
                <dt>{fieldLabels[field]}</dt>
                <dd>
                  {field === "priority"
                    ? regionName(value)
                    : value || "لم يُسجل"}
                </dd>
              </div>
            ))}
          </dl>
          <p>
            <strong>تبرير القرار:</strong> {s.rationale}
          </p>
          <h4>نتائج الفحوص وقت التثبيت</h4>
          <ul className={base.checks}>
            {s.checks.map((c) => (
              <li key={c.id}>
                <strong className={c.passed ? base.pass : base.fail}>
                  {c.passed ? "اجتاز" : "لم يجتز"}
                </strong>
                <span>
                  {c.label}
                  <small>{c.detail}</small>
                  <small className={base.reference} dir="ltr">
                    {s.id}/{c.id}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {report.priorityChange && (
        <section aria-label="تغير الأولوية">
          <h3>تغير الأولوية المسجلة</h3>
          <p>
            {regionName(report.priorityChange.before)} ←{" "}
            {regionName(report.priorityChange.after)} ·{" "}
            {report.priorityChange.changed
              ? "تغيرت الأولوية"
              : "بقيت الأولوية كما هي"}
          </p>
          <p className={base.note}>
            هذا وصف لاختيار المرشح؛ صحة الاختيار موضحة في فحوص كل نسخة.
          </p>
        </section>
      )}
      <EvidenceDiff
        differences={report.differences}
        styles={base}
        fieldLabels={fieldLabels}
        description="تشمل الفروق المؤشرات والأولوية والتوصية وحدود الاستنتاج. + للمضاف و− للمحذوف؛ يمكن إعادة بناء المخرجات من هذا السجل."
      />
      <h3>فحوص اكتمال الأدلة</h3>
      <ul>
        {report.reportChecks.map((c) => (
          <li key={c.id} data-testid={`data-report-check-${c.id}`}>
            {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
          </li>
        ))}
      </ul>
      <AttemptHistory
        events={report.attemptHistory}
        referenceClass={base.reference}
      />
      <section className={base.notice} aria-label="حدود تقييم البيانات">
        <h3>حدود التقييم والمراجعة البشرية</h3>
        <ul>
          {report.limits.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <h4>للمراجع البشري</h4>
        <ul>
          {report.humanReview.criteria.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    </section>
  );
}
