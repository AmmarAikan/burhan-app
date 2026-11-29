"use client";
import type { AssessmentAttempt } from "@/lib/assessment/attempt";
import {
  buildEnglishReport,
  englishTask,
  mailFields,
  parseOptions,
  reviewCriteria,
} from "@/lib/english-task/task";
import {
  AttemptHistory,
  EvidenceDiff,
  ReportDownload,
} from "../assessment/evidence-parts";
import { EnglishScenario } from "./scenario";
import base from "../web-task/workspace.module.css";
import styles from "./english.module.css";

const fieldLabels = {
  subject: "Subject",
  greeting: "Greeting",
  body: "Email Body",
  closing: "Closing",
  orderId: "Order reference",
  deliveryDate: "Estimated delivery",
  resolution: "Structured action",
  options: "Customer options",
};
export function EnglishReport({ attempt }: { attempt: AssessmentAttempt }) {
  const report = buildEnglishReport(attempt);
  return (
    <section
      className={`${base.report} ${styles.mailReport}`}
      aria-labelledby="english-report-title"
    >
      <div className={base.panelHeading}>
        <div>
          <h2 id="english-report-title">تقرير أدلة الإنجليزية المهنية</h2>
          <p>
            {report.complete ? "اكتملت مرحلتا التسليم" : "محاولة غير مكتملة"}
          </p>
        </div>
        <ReportDownload
          report={report}
          filename={`burhan-english-${attempt.id}.json`}
        />
      </div>
      <p>
        المهمة: {englishTask.title} · الإصدار {report.taskVersion} · مبتدئ
      </p>
      <p className={base.notice}>
        الفحوص الموضوعية لا تثبت جودة اللغة أو صحة المعنى أو اتساق النص مع القيم
        المنظمة. هذه أدلة محلية من محاولة غير مراقبة، وليست شهادة CEFR أو قرار
        توظيف.
      </p>
      <EnglishScenario />
      {report.unexpectedEvent && (
        <section className={base.event} aria-label="المستجد المسجل">
          <h3>المستجد المسجل بعد النسخة الأولى</h3>
          <p>{report.unexpectedEvent.text}</p>
        </section>
      )}
      <AttemptHistory
        events={report.attemptHistory}
        referenceClass={base.reference}
      />
      {report.artifacts.map((snapshot) => (
        <section
          className={base.snapshot}
          key={snapshot.id}
          aria-label={
            snapshot.stage === "initial"
              ? "رسالة النسخة الأولى"
              : "رسالة النسخة المعدلة"
          }
        >
          <h3>
            {snapshot.stage === "initial"
              ? "النسخة الأولى للرسالة"
              : "النسخة المعدّلة للرسالة"}
          </h3>
          <article
            className={styles.mail}
            dir="ltr"
            lang="en"
            aria-label={
              snapshot.stage === "initial" ? "Initial email" : "Revised email"
            }
          >
            {mailFields.map((field) => (
              <section key={field.id}>
                <h4>{field.label}</h4>
                <p>{snapshot.artifact.files[field.id] || "—"}</p>
              </section>
            ))}
          </article>
          <h4>القيم المنظمة المسجلة بصورة مستقلة</h4>
          <dl className={styles.facts}>
            <dt>مرجع الطلب</dt>
            <dd>
              <bdi>{snapshot.artifact.files.orderId || "لم يُحدد"}</bdi>
            </dd>
            <dt>الموعد التقديري</dt>
            <dd>
              <bdi>{snapshot.artifact.files.deliveryDate || "لم يُحدد"}</bdi>
            </dd>
            <dt>الإجراء</dt>
            <dd>
              <bdi>{snapshot.artifact.files.resolution || "لم يُحدد"}</bdi>
            </dd>
            <dt>الخيارات</dt>
            <dd>
              {(parseOptions(snapshot.artifact.files.options) ?? [])
                .map((v) =>
                  v === "wait" ? "انتظار الشحنة" : "طلب استرداد المبلغ",
                )
                .join("، ") || "لا خيارات مسجلة"}
            </dd>
          </dl>
          <p>
            <strong>تبرير المرشح:</strong> {snapshot.rationale}
          </p>
          <h4>نتائج الفحوص الموضوعية وقت التثبيت</h4>
          <p>
            {snapshot.checks.filter((c) => c.passed).length} من{" "}
            {snapshot.checks.length} فحوص ناجحة؛ دون حكم لغوي.
          </p>
          <ul className={base.checks}>
            {snapshot.checks.map((check) => (
              <li key={check.id}>
                <strong className={check.passed ? base.pass : base.fail}>
                  {check.passed ? "اجتاز" : "لم يجتز"}
                </strong>
                <span>
                  {check.label}
                  <small>{check.detail}</small>
                  <small className={base.reference} dir="ltr">
                    {snapshot.id}/{check.id}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section aria-label="فحوص اكتمال الأدلة">
        <h3>فحوص اكتمال الأدلة</h3>
        <ul>
          {report.reportChecks.map((c) => (
            <li key={c.id} data-testid={`report-check-${c.id}`}>
              <strong className={c.passed ? base.pass : base.fail}>
                {c.passed ? "اجتاز" : "لم يجتز"}
              </strong>{" "}
              — {c.label}
            </li>
          ))}
        </ul>
        <p className={base.note}>
          إعادة البناء تتحقق من اكتمال الفروق، ولا تثبت أصالة البيانات المحلية
          أو هوية الكاتب.
        </p>
      </section>
      <EvidenceDiff
        differences={report.differences}
        styles={base}
        fieldLabels={fieldLabels}
        description="الفروق تشمل أجزاء البريد والحقول المنظمة. + للسطر المضاف و− للمحذوف؛ النسختان الكاملتان معروضتان أعلاه."
      />
      <section className={base.notice} aria-label="حدود المراجعة اللغوية">
        <h3>المراجعة اللغوية الآلية: غير منفذة</h3>
        <p>
          لا ملاحظات آلية متاحة في هذه الدفعة. لم تُرسل الرسائل إلى Gemini، ولا
          يُمنح مستوى CEFR معتمد أو قرار أهلية.
        </p>
        <h4>للمراجع البشري</h4>
        <ul>
          {reviewCriteria.map((criterion) => (
            <li key={criterion}>{criterion}</li>
          ))}
        </ul>
      </section>
    </section>
  );
}
