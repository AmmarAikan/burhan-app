"use client";
import {
  buildEvidenceReport,
  type AssessmentAttempt,
} from "@/lib/assessment/attempt";
import { webTask } from "@/lib/web-task/task";
import {
  AttemptHistory,
  EvidenceDiff,
  ReportDownload,
} from "../assessment/evidence-parts";
import styles from "./workspace.module.css";

export function WebReport({ attempt }: { attempt: AssessmentAttempt }) {
  const evidenceReport = buildEvidenceReport(attempt, webTask);
  return (
    <section className={styles.report} aria-labelledby="web-report-title">
      <div className={styles.panelHeading}>
        <div>
          <h2 id="web-report-title">تقرير أدلة مهمة الويب</h2>
          <p>
            {evidenceReport.complete
              ? "اكتملت مرحلتا التسليم"
              : "محاولة غير مكتملة"}
          </p>
        </div>
        <ReportDownload
          report={evidenceReport}
          filename={`burhan-web-${attempt.id}.json`}
        />
      </div>
      <p>
        المهمة: {webTask.title} · الإصدار {attempt.taskVersion} · مبتدئ
      </p>
      <p className={styles.note}>
        الفحوص موضوعية ومحدودة، ومسجلة من المتصفح وقت التثبيت. البيانات محلية
        وقابلة للتعديل؛ لا إثبات هوية أو عدم استخدام AI، ولا شهادة كفاءة أو قرار
        توظيف.
      </p>
      <AttemptHistory
        events={attempt.attemptHistory}
        referenceClass={styles.reference}
      />
      {attempt.artifacts.map((snapshot) => (
        <section
          className={styles.snapshot}
          key={snapshot.id}
          aria-label={
            snapshot.stage === "initial"
              ? "أدلة النسخة الأولى"
              : "أدلة النسخة المعدلة"
          }
        >
          <h3>
            {snapshot.stage === "initial" ? "النسخة الأولى" : "النسخة المعدّلة"}
          </h3>
          <p>
            {snapshot.checks.filter((c) => c.passed).length} من{" "}
            {snapshot.checks.length} فحوص ناجحة
          </p>
          <p>
            <strong>تبرير المرشح:</strong> {snapshot.rationale}
          </p>
          <ul className={styles.checks}>
            {snapshot.checks.map((check) => (
              <li key={check.id}>
                <strong className={check.passed ? styles.pass : styles.fail}>
                  {check.passed ? "اجتاز" : "لم يجتز"}
                </strong>
                <span>
                  {check.label}
                  <small>{check.detail}</small>
                  <small className={styles.reference} dir="ltr">
                    {snapshot.id}/{check.id}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <details>
            <summary>المصدر المثبّت لهذه النسخة</summary>
            {Object.entries(snapshot.artifact.files).map(([name, source]) => (
              <div key={name}>
                <h4>{name.toUpperCase()}</h4>
                <pre
                  dir="ltr"
                  tabIndex={0}
                  role="region"
                  aria-label={`المصدر المثبت ${name.toUpperCase()} — ${snapshot.stage === "initial" ? "النسخة الأولى" : "النسخة المعدلة"}`}
                >
                  {source}
                </pre>
              </div>
            ))}
          </details>
        </section>
      ))}
      <EvidenceDiff differences={evidenceReport.differences} styles={styles} />
      <section className={styles.notice}>
        <h3>ما يحتاج مراجعة بشرية</h3>
        <p>
          وضوح تجربة التسجيل، وجودة الإرشادات، واختيار التباعد والألوان، ومنطق
          التبرير وأثر المستجد. فحوص HTML لا تقيس هذه الجوانب المهنية كاملة.
        </p>
      </section>
    </section>
  );
}
