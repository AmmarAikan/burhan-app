"use client";
import {
  buildEvidenceReport,
  type AssessmentAttempt,
} from "@/lib/assessment/attempt";
import { webTask } from "@/lib/web-task/task";
import styles from "./workspace.module.css";

const eventNames = {
  started: "بدء المحاولة",
  "initial-submitted": "تثبيت النسخة الأولى",
  "event-revealed": "إظهار المستجد",
  "revised-submitted": "تثبيت النسخة المعدّلة",
};
export function WebReport({ attempt }: { attempt: AssessmentAttempt }) {
  const evidenceReport = buildEvidenceReport(attempt, webTask);
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              ...evidenceReport,
              notice:
                "أدلة محلية قابلة للتعديل من محاولة غير مراقبة؛ ليست شهادة كفاءة ولا قرار توظيف.",
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `burhan-web-${attempt.id}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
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
        <button type="button" className="button" onClick={download}>
          تنزيل تقرير JSON
        </button>
      </div>
      <p>
        المهمة: {webTask.title} · الإصدار {attempt.taskVersion} · مبتدئ
      </p>
      <p className={styles.note}>
        الفحوص موضوعية ومحدودة، ومسجلة من المتصفح وقت التثبيت. البيانات محلية
        وقابلة للتعديل؛ لا إثبات هوية أو عدم استخدام AI، ولا شهادة كفاءة أو قرار
        توظيف.
      </p>
      <h3>سجل المحاولة</h3>
      <ol>
        {attempt.attemptHistory.map((event, i) => (
          <li key={i}>
            {eventNames[event.type]} —{" "}
            <time dateTime={event.at}>
              {new Date(event.at).toLocaleString("ar-SA", {
                timeZone: "Asia/Riyadh",
              })}
            </time>
            <small className={styles.reference} dir="ltr">
              {event.reference}
            </small>
          </li>
        ))}
      </ol>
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
      {evidenceReport.differences.length > 0 && (
        <section aria-labelledby="diff-title">
          <h3 id="diff-title">الفروق بين النسختين</h3>
          <p className={styles.note}>
            السطر المضاف يبدأ بعلامة + والمحذوف بعلامة −. المصدران الكاملان
            متاحان أعلاه.
          </p>
          {evidenceReport.differences.map(({ file, lines }) => (
            <details key={file} open>
              <summary>
                {file.toUpperCase()}:{" "}
                {lines.filter((l) => l.kind === "added").length} مضاف،{" "}
                {lines.filter((l) => l.kind === "removed").length} محذوف
              </summary>
              <pre
                dir="ltr"
                data-testid={`diff-${file}`}
                tabIndex={0}
                role="region"
                aria-label={`فروق ${file.toUpperCase()}`}
              >
                {lines.map((line, i) => (
                  <span
                    key={i}
                    className={
                      line.kind === "added"
                        ? styles.added
                        : line.kind === "removed"
                          ? styles.removed
                          : undefined
                    }
                  >
                    {line.kind === "added"
                      ? "+ "
                      : line.kind === "removed"
                        ? "− "
                        : "  "}
                    {line.text}
                    {"\n"}
                  </span>
                ))}
              </pre>
            </details>
          ))}
        </section>
      )}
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
