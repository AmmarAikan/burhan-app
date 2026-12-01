"use client";
import type { Artifact, AssessmentAttempt } from "@/lib/assessment/attempt";
import {
  buildSocReport,
  fieldLabels,
  readSoc,
  severities,
  socTask,
  verdicts,
} from "@/lib/soc-task/task";
import { visibleEvents } from "@/lib/soc-task/scenario";
import {
  AttemptHistory,
  EvidenceDiff,
  ReportDownload,
} from "../assessment/evidence-parts";
import base from "../web-task/workspace.module.css";
import styles from "./soc.module.css";
const kinds = {
  observation: "ملاحظة مرصودة",
  inference: "استنتاج",
  assumption: "افتراض غير مثبت",
};
export function InvestigationSummary({
  artifact,
  revised,
}: {
  artifact: Artifact;
  revised: boolean;
}) {
  const d = readSoc(artifact),
    f = d.files,
    events = visibleEvents(revised);
  return (
    <>
      <dl>
        <div>
          <dt>تصنيف ALERT-101</dt>
          <dd>
            {verdicts[f.primaryVerdict]} ·{" "}
            <bdi>{f.primaryEvidence || "لا مراجع"}</bdi>
          </dd>
        </div>
        <div>
          <dt>تصنيف ALERT-102</dt>
          <dd>
            {verdicts[f.backupVerdict]} ·{" "}
            <bdi>{f.backupEvidence || "لا مراجع"}</bdi>
          </dd>
        </div>
        <div>
          <dt>خطورة الحالة</dt>
          <dd>{severities[f.severity]}</dd>
        </div>
        <div>
          <dt>تبرير القرار</dt>
          <dd>{f.reason || "لم يسجل"}</dd>
        </div>
        <div>
          <dt>خطة الاحتواء أو التصعيد المقترحة</dt>
          <dd>
            {f.response || "لم تسجل"}
            <br />
            <bdi>{f.responseEvidence}</bdi>
          </dd>
        </div>
        <div>
          <dt>المعلومات الناقصة</dt>
          <dd>{f.missing || "لم تسجل"}</dd>
        </div>
        {revised && (
          <div>
            <dt>تفسير المراجعة</dt>
            <dd>{f.change || "لم يسجل"}</dd>
          </div>
        )}
        <div>
          <dt>ملاحظات مساحة العمل</dt>
          <dd>{f.notes || "لا ملاحظات"}</dd>
        </div>
      </dl>
      <h4>التسلسل الزمني المسجل</h4>
      <ol>
        {d.timeline.map((id) => (
          <li key={id}>
            <code>{id}</code> ·{" "}
            <time dir="ltr">{events.find((e) => e.id === id)?.time}</time> ·{" "}
            {events.find((e) => e.id === id)?.summary}
          </li>
        ))}
      </ol>
      <h4>الملاحظات والاستنتاجات والافتراضات</h4>
      {d.claims.map((c, i) => (
        <div className={styles.detail} key={i}>
          <strong>{kinds[c.kind]}</strong>
          <p>{c.text || "بلا نص"}</p>
          <small>
            المراجع:{" "}
            <bdi>{c.evidenceIds.join("، ") || "لا مراجع؛ ليس حقيقة مثبتة"}</bdi>
          </small>
        </div>
      ))}
      <h4>نطاق الأجهزة والحسابات وفق تصريح المرشح</h4>
      <ul>
        {d.scope.map((s, i) => (
          <li key={i}>
            <bdi>{s.host || "لم يحدد"}</bdi> ·{" "}
            <bdi>{s.account || "لم يحدد"}</bdi> ·{" "}
            {s.basis === "observed"
              ? "ظهور مرصود في السجلات، لا إثبات اختراق"
              : "اشتباه تأثر يحتاج تحققًا"}{" "}
            · <bdi>{s.evidenceIds.join("، ") || "لا مراجع"}</bdi>
          </li>
        ))}
      </ul>
      <h4>مراجع الأدلة المختارة</h4>
      {d.evidence.map((id) => {
        const e = events.find((e) => e.id === id)!;
        return (
          <details key={id}>
            <summary>
              <bdi>{id}</bdi> · {e.source} · <bdi>{e.host}</bdi>
            </summary>
            <p>{e.summary}</p>
            <code>burhan:soc-triage:v1/{id}</code>
            <pre>{JSON.stringify(e, null, 2)}</pre>
          </details>
        );
      })}
    </>
  );
}
export function SocReport({ attempt }: { attempt: AssessmentAttempt }) {
  const report = buildSocReport(attempt);
  return (
    <section
      className={styles.panel + " " + styles.report}
      aria-labelledby="soc-report-title"
    >
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.kicker}>SOC L1 · تقرير أدلة · الإصدار 1</p>
          <h2 id="soc-report-title">تقرير أدلة تحقيق SOC</h2>
          <p>
            {report.complete
              ? "اكتمل تسليم نسختين؛ لا يعني ذلك اجتياز الفحوص أو جودة التحقيق"
              : "محاولة غير مكتملة"}
          </p>
        </div>
        <ReportDownload
          report={report}
          filename={`burhan-soc-${attempt.id}.json`}
        />
      </div>
      <p className={styles.notice}>
        الفحوص تقيس المعرفات والربط والترتيب والطول فقط. جودة التصنيف والتحقيق
        وخطة الاستجابة للمراجع البشري؛ لا إثبات هوية أو أصالة أو شهادة.
      </p>
      <details>
        <summary>المهمة ومتطلباتها وحدودها</summary>
        <p>{socTask.title} · رِواق للتقنية — شركة افتراضية</p>
        <ul>
          {socTask.requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </details>
      {report.unexpectedEvent && (
        <section
          className={styles.notice + " " + styles.event}
          aria-label="المستجد المسجل"
        >
          <h3>المستجد بعد اعتماد التحقيق الأول</h3>
          <p>{report.unexpectedEvent.text}</p>
        </section>
      )}
      {report.artifacts.map((s) => (
        <section
          key={s.id}
          className={styles.snapshot}
          aria-label={
            s.stage === "initial"
              ? "التحقيق الأول المحفوظ"
              : "التحقيق المعدل المحفوظ"
          }
        >
          <h3>
            {s.stage === "initial"
              ? "التحقيق الأول المحفوظ"
              : "التحقيق المعدل المحفوظ"}
          </h3>
          <small>
            <bdi>{s.id}</bdi> · اعتماد <time dir="ltr">{s.savedAt}</time>
          </small>
          <InvestigationSummary
            artifact={s.artifact}
            revised={s.stage === "revised"}
          />
          <h4>الفحوص وقت الاعتماد</h4>
          <ul className={styles.checks}>
            {s.checks.map((c) => (
              <li key={c.id}>
                <strong className={c.passed ? styles.pass : styles.fail}>
                  {c.passed ? "اجتاز" : "لم يجتز"}
                </strong>{" "}
                — {c.label}
                <small>{c.detail}</small>
                <small dir="ltr">
                  {s.id}/{c.id}
                </small>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {report.draft && (
        <section
          className={styles.snapshot}
          aria-label="مسودة التحقيق غير المثبتة"
        >
          <h3>مسودة غير مثبتة</h3>
          <InvestigationSummary
            artifact={attempt.draft}
            revised={attempt.artifacts.length > 0}
          />
        </section>
      )}
      {report.decisionChange && (
        <section aria-label="مراجعة القرار">
          <h3>مراجعة القرار بين النسختين</h3>
          <div className={styles.changes}>
            <div>
              الخطورة
              <p>
                {severities[report.decisionChange.severity.before]} ←{" "}
                {severities[report.decisionChange.severity.after]}
              </p>
            </div>
            <div>
              ALERT-101
              <p>
                {verdicts[report.decisionChange.primary.before]} ←{" "}
                {verdicts[report.decisionChange.primary.after]}
              </p>
            </div>
            <div>
              ALERT-102
              <p>
                {verdicts[report.decisionChange.backup.before]} ←{" "}
                {verdicts[report.decisionChange.backup.after]}
              </p>
            </div>
          </div>
          <p>
            أدلة أضيفت:{" "}
            <bdi>
              {report.decisionChange.addedEvidence.join("، ") || "لا يوجد"}
            </bdi>
          </p>
          <p>
            أدلة أزيلت:{" "}
            <bdi>
              {report.decisionChange.removedEvidence.join("، ") || "لا يوجد"}
            </bdi>
          </p>
          <p className={styles.muted}>
            هذه مقارنة لتصريح المرشح، وليست حكمًا آليًا بصحة التصعيد أو خفض
            الخطورة.
          </p>
        </section>
      )}
      <details>
        <summary>عرض فروق الحقول وإعادة بناء النسختين</summary>
        <EvidenceDiff
          differences={report.differences}
          styles={base}
          fieldLabels={fieldLabels}
          description="+ للمضاف و− للمحذوف؛ تشمل الفروق المراجع والتسلسل والقرارات والعبارات والخطة. النصوص بيانات ولا تُنفذ."
        />
      </details>
      <h3>فحوص اكتمال التقرير</h3>
      <ul>
        {report.reportChecks.map((c) => (
          <li key={c.id} data-testid={`soc-report-${c.id}`}>
            {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
          </li>
        ))}
      </ul>
      {report.sourceData.map((s) => (
        <details key={s.stage}>
          <summary>
            مصادر السجلات:{" "}
            {s.stage === "initial" ? "الدفعة الأولى" : "بعد المستجد"}
          </summary>
          <pre>{JSON.stringify(s.events, null, 2)}</pre>
        </details>
      ))}
      <AttemptHistory
        events={report.attemptHistory}
        referenceClass={styles.muted}
      />
      <section className={styles.notice} aria-label="مراجعة تحقيق SOC البشرية">
        <h3>المراجعة البشرية وحدود الثقة</h3>
        <ul>
          {report.humanReview.criteria.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <ul>
          {report.limits.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    </section>
  );
}
