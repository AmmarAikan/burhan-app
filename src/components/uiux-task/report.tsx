"use client";
import { useState } from "react";
import type { AssessmentAttempt } from "@/lib/assessment/attempt";
import { buildUiuxReport } from "@/lib/uiux-task/task";
import { ReportDownload } from "../assessment/evidence-parts";
import { FlowPreview, WireframePreview } from "./preview";
import styles from "./uiux.module.css";
export function UiuxReport({ attempt }: { attempt: AssessmentAttempt }) {
  const report = buildUiuxReport(attempt);
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  return (
    <section className={styles.report} aria-label="تقرير أدلة UI/UX">
      <h2>تقرير أدلة تصميم تجربة المستخدم</h2>
      <p>
        {report.complete
          ? "نسختان مستقلتان مثبتتان."
          : "تقرير مرحلي؛ لم تكتمل النسختان بعد."}{" "}
        الفحوص بنيوية وليست درجة جودة أو شهادة. المعاينات مبنية من بيانات المرشح
        المحفوظة.
      </p>
      <ReportDownload
        report={report}
        filename={`burhan-uiux-${attempt.id}.json`}
      />
      <label className={styles.field}>
        عرض التصاميم
        <select
          aria-label="جهاز معاينة التقرير"
          value={device}
          onChange={(e) => setDevice(e.target.value as "mobile" | "desktop")}
        >
          <option value="mobile">Mobile</option>
          <option value="desktop">Desktop</option>
        </select>
      </label>
      <details>
        <summary>الأدلة المتاحة في هذه المرحلة</summary>
        <ul>
          {report.sourceData.map((e) => (
            <li key={e.id}>
              <strong>{e.id}</strong> — {e.text}
            </li>
          ))}
        </ul>
      </details>
      {report.unexpectedEvent && (
        <aside className={styles.notice}>
          <h3>المستجد</h3>
          <p>{report.unexpectedEvent.text}</p>
        </aside>
      )}
      {report.designs.map((d, i) => (
        <section
          key={d.stage}
          className={styles.panel}
          aria-label={
            i === 0 ? "التصميم الأول المثبت" : "التصميم المعدل المثبت"
          }
        >
          <h3>
            {i === 0 ? "التصميم الأول" : "التصميم المعدل"} — للقراءة والتجربة
            فقط
          </h3>
          <ol>
            {d.issues.map((v) => (
              <li key={v.id}>
                <h4>
                  الأولوية {v.priority}: {v.problem}
                </h4>
                <p>الأدلة: {v.evidence.join("، ")}</p>
                <p>الاحتياج: {v.need}</p>
                <p>التحسين وتبريره: {v.proposal}</p>
                <p>الافتراض المطلوب اختباره: {v.assumption}</p>
              </li>
            ))}
          </ol>
          <p>تبرير التصميم: {d.rationale}</p>
          <FlowPreview nodes={d.flow} />
          <WireframePreview
            widgets={d.widgets}
            mobileColumns={d.mobileColumns}
            device={device}
            name={i === 0 ? "Wireframe الأول" : "Wireframe المعدل"}
          />
          <h4>نتائج الفحوص البنيوية</h4>
          <ul>
            {report.artifacts[i].checks.map((c) => (
              <li key={c.id}>
                {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
                <small>{c.detail}</small>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {report.draft && (
        <section className={styles.panel}>
          <h3>المسودة الحالية غير المثبتة</h3>
          <FlowPreview nodes={report.draft.flow} />
          <WireframePreview
            widgets={report.draft.widgets}
            mobileColumns={report.draft.mobileColumns}
            device={device}
            name="Wireframe المسودة"
          />
        </section>
      )}
      {report.designChanges && (
        <section className={styles.panel} aria-label="الفروق بين التصميمين">
          <h3>الفروق بين التصميمين</h3>
          {(
            [
              ["المشكلات", report.designChanges.issues],
              ["التدفق", report.designChanges.flow],
              ["العناصر", report.designChanges.widgets],
            ] as const
          ).map(([name, change]) => (
            <p key={name}>
              {name}: أضيف {change.added.length}، حُذف {change.removed.length}،
              عُدّل {change.edited.length}؛ ترتيب العناصر{" "}
              {change.orderChanged ? "تغير" : "لم يتغير"}.
            </p>
          ))}
          <p>
            أعمدة الهاتف: {report.designChanges.mobileColumns.before} ←{" "}
            {report.designChanges.mobileColumns.after}
          </p>
          <p>وجود تعديل لا يثبت أنه تحسين؛ راجع النسختين والأسباب.</p>
        </section>
      )}
      <section className={styles.notice} aria-label="Pending Human Review">
        <h3>Pending Human Review</h3>
        <ul>
          {report.humanReview.criteria.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>
    </section>
  );
}
