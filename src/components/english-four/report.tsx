"use client";
import {
  buildFourReport,
  humanCriteria,
  type FourAttempt,
  type RecordingMetadata,
} from "@/lib/english-four/task";
import { mailFields } from "@/lib/english-task/mail";
import { EvidenceDiff, ReportDownload } from "../assessment/evidence-parts";
import { RecordingPanel } from "./recording";
import base from "../web-task/workspace.module.css";
import styles from "./four.module.css";
export function FourReport({
  attempt,
  onRecordingSaved,
  cloudCopy = false,
}: {
  attempt: FourAttempt;
  onRecordingSaved?: (m: RecordingMetadata) => void;
  cloudCopy?: boolean;
}) {
  const report = buildFourReport(attempt);
  return (
    <section aria-label="Four skills evidence report" className={styles.report}>
      <div className={styles.heading}>
        <div>
          <h2>تقرير أدلة المهارات الأربع</h2>
          <p>
            {report.complete
              ? "اكتمل تسليم الأدلة؛ المراجعة البشرية معلقة"
              : "محاولة قيد التنفيذ"}
          </p>
        </div>
        <ReportDownload
          report={report}
          filename={"burhan-english-four-" + attempt.id + ".json"}
        />
      </div>
      <p className={styles.notice}>
        لا درجة نهائية للكفاءة أو CEFR أو شهادة معتمدة. نتائج القراءة والاستماع
        مستقلة، وفحوص الكتابة بنيوية فقط. التسجيل الصوتي ليس داخل JSON.
      </p>
      <section aria-label="Reading result">
        <h3>Reading</h3>
        {report.reading ? (
          <>
            <p>{report.reading.result.correct} / 3 إجابات صحيحة</p>
            <dl>
              {Object.entries(report.reading.answers).map(([key, value], i) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd lang="en" dir="ltr">
                    {value} —{" "}
                    {report.reading!.result.outcomes[i]
                      ? "Correct"
                      : "Incorrect"}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p>لم تُثبت الإجابات بعد.</p>
        )}
      </section>
      {report.writing.artifacts.map((snapshot) => (
        <section
          className={styles.panel}
          key={snapshot.id}
          aria-label={
            snapshot.stage === "initial"
              ? "Locked initial email"
              : "Locked revised email"
          }
        >
          <h3>
            {snapshot.stage === "initial"
              ? "Writing — Initial"
              : "Writing — Revised"}
          </h3>
          <article className={styles.mail} dir="ltr" lang="en">
            {mailFields.map((f) => (
              <div key={f.id}>
                <h4>{f.label}</h4>
                <p>{snapshot.artifact.files[f.id]}</p>
              </div>
            ))}
          </article>
          <h4>الفحوص البنيوية والحقائق المنظمة</h4>
          <ul>
            {snapshot.checks.map((c) => (
              <li key={c.id}>
                {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
                <small>{c.detail}</small>
              </li>
            ))}
          </ul>
          <p>تبرير المرشح: {snapshot.rationale}</p>
          <p>صحة المعنى والنبرة واتساق النص مع الحقائق تحتاج مراجعة بشرية.</p>
        </section>
      ))}
      <section aria-label="Listening result">
        <h3>Listening</h3>
        {report.listening ? (
          <>
            <p>{report.listening.result.correct} / 3 إجابات صحيحة</p>
            <dl>
              {Object.entries(report.listening.answers).map(
                ([key, value], i) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd lang="en" dir="ltr">
                      {value} —{" "}
                      {report.listening!.result.outcomes[i]
                        ? "Correct"
                        : "Incorrect"}
                    </dd>
                  </div>
                ),
              )}
            </dl>
            <h4>النص بعد تثبيت الإجابات</h4>
            <p lang="en" dir="ltr">
              {report.listening.update.transcript}
            </p>
          </>
        ) : (
          <p>لم تُثبت إجابات الاستماع؛ النص غير مكشوف.</p>
        )}
      </section>
      {report.writing.artifacts.length === 2 && (
        <EvidenceDiff
          differences={report.writing.differences}
          styles={base}
          fieldLabels={{
            subject: "Subject",
            greeting: "Greeting",
            body: "Body",
            closing: "Closing",
            orderId: "Order",
            deliveryDate: "Date",
            resolution: "Action",
            options: "Options",
          }}
          description="النسختان مستقلتان؛ الفروق بنيوية وليست تقييمًا لغويًا."
        />
      )}
      <h3>Speaking</h3>
      {cloudCopy && (
        <p className={styles.notice}>
          هذه نسخة سحابية للنص والبيانات الوصفية فقط. أي صوت تسمعه أدناه مصدره
          تخزين هذا المتصفح للحساب الحالي؛ لم يُرفع مع التقرير.
        </p>
      )}
      <RecordingPanel
        attemptId={attempt.id}
        metadata={attempt.speaking}
        onSaved={onRecordingSaved}
      />
      <section className={styles.notice} aria-label="Pending Human Review">
        <h3 lang="en">Pending Human Review</h3>
        <ul>
          {humanCriteria.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p>
          لا تقييم آلي للنطق أو الطلاقة. لا توجد مشاركة صوتية أو صلاحية مراجع في
          هذه الدفعة؛ نوع الاستخدام «ممثل شركة» ليس تصريح وصول.
        </p>
      </section>
    </section>
  );
}
