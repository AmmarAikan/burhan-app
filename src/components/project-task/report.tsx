"use client";
import {
  calculateProject,
  buildProjectReport,
  phases,
  team,
  type ProjectPlan,
} from "@/lib/project-task/task";
import type { AssessmentAttempt } from "@/lib/assessment/attempt";
import { ReportDownload } from "../assessment/evidence-parts";
import styles from "./project.module.css";
export function ProjectSchedule({
  plan,
  revised,
}: {
  plan: ProjectPlan;
  revised: boolean;
}) {
  const c = calculateProject(plan, revised),
    horizon = Math.max(1, c.finish, plan.terms.deadline),
    names = new Map(team.map((m) => [m.id, m.name]));
  return (
    <section className={styles.panel} aria-label="حسابات خطة المشروع">
      <h3>الجدول والتكلفة والموارد</h3>
      <dl className={styles.metrics}>
        <div>
          <dt>نهاية المشروع</dt>
          <dd>{c.finish} يوم عمل</dd>
        </div>
        <div>
          <dt>إجمالي التكلفة</dt>
          <dd>{c.totalCost} USD</dd>
        </div>
        <div>
          <dt>إجمالي العمل</dt>
          <dd>{c.effortHours} ساعة</dd>
        </div>
        <div>
          <dt>المتبقي من الميزانية المعلنة</dt>
          <dd>{c.remainingBudget} USD</dd>
        </div>
      </dl>
      <p>
        الموعد المعلن {plan.terms.deadline}، الميزانية المعلنة{" "}
        {plan.terms.budget} USD. فرق الموعد عن الأصل{" "}
        {c.originalDeadlineVariance} يوم، وفرق التكلفة{" "}
        {c.originalBudgetVariance} USD (السالب دون الحد).
      </p>
      <p>
        أقرب نهاية بحسب الاعتماديات فقط:{" "}
        {c.earliestFinish ?? "غير قابلة للحساب"}. هذا حد أدنى لتقديراتك الحالية،
        وليس تسوية موارد أو ضمان تنفيذ.
      </p>
      {c.proposalRequired && (
        <p className={styles.notice}>
          <strong>خطة مشروطة بطلب تغيير غير معتمد.</strong>{" "}
          {plan.terms.approvalNote}
        </p>
      )}
      <ul className={styles.diagnostics} aria-label="تشخيص قيود المشروع">
        {!c.references && <li>معرّفات أو مراجع اعتماديات غير صالحة.</li>}
        {!c.deliveryLinks && (
          <li>
            اربط جميع المخرجات الأساسية بمعلم إطلاق واحد عبر الاعتماديات، بما
            فيها الاختبار والتدريب.
          </li>
        )}
        {c.cycle && <li>اعتماديات دائرية؛ الجدولة غير قابلة للحساب.</li>}
        {!c.timing && (
          <li>
            بداية قبل نهاية اعتماد أو قبل توفر المورد في اليوم {c.readyDay}.
          </li>
        )}
        {c.capacities
          .filter((m) => m.available > m.maximum)
          .map((m) => (
            <li key={m.id}>
              قدرة {m.name} المعلنة {m.available} تتجاوز الحد المتاح {m.maximum}
              .
            </li>
          ))}
        {c.conflicts.length > 0 && (
          <li>
            تعارض موارد: {c.conflicts.length} يوم/عضو متجاوز.{" "}
            {c.conflicts
              .slice(0, 8)
              .map(
                (v) =>
                  `${names.get(v.member)} يوم ${v.day}: ${v.used}/${v.capacity} ساعات`,
              )
              .join("؛ ")}
            {c.conflicts.length > 8 ? "؛ التفاصيل الكاملة في JSON" : ""}
          </li>
        )}
        {c.finish > 30 && (
          <li>
            موعد الراعي الأصلي غير محقق: نهاية {c.finish} بدل 30؛ لا تعتبر
            التفاوض موافقة.
          </li>
        )}
        {c.totalCost > 18000 && (
          <li>الميزانية الأصلية متجاوزة بمقدار {c.totalCost - 18000} USD.</li>
        )}
        {(c.finish > plan.terms.deadline ||
          c.totalCost > plan.terms.budget) && (
          <li>
            الخطة لا تحقق حتى حدودها المعلنة؛ عدّل الجدول أو النطاق أو وثّق طلبًا
            مناسبًا.
          </li>
        )}
      </ul>
      <figure className={styles.timeline}>
        <figcaption>
          Timeline — من الحد 0 إلى {horizon} يوم عمل؛ ◆ معلم. القيم الرقمية هي
          المرجع.
        </figcaption>
        {c.rows.map((t) => (
          <div className={styles.timelineRow} key={t.id}>
            <span>{t.title || "مهمة بلا اسم"}</span>
            <div className={styles.track} aria-hidden="true">
              <span
                className={styles.bar}
                style={{
                  marginInlineStart: `${(100 * t.start) / horizon}%`,
                  width: `${(100 * t.days) / horizon}%`,
                }}
              >
                {t.milestone ? "◆" : ""}
              </span>
            </div>
            <small>
              {t.start} ← {t.end}
            </small>
          </div>
        ))}
      </figure>
      <div
        className={styles.scroll}
        role="region"
        aria-label="جدول تفاصيل المهام"
        tabIndex={0}
      >
        <table>
          <caption>حساب كل مهمة: العمل × السعر + المصروف</caption>
          <thead>
            <tr>
              {[
                "المهمة / المخرج",
                "المرحلة / النطاق / الأولوية",
                "المسؤول",
                "بداية / نهاية",
                "المدة / ساعات اليوم",
                "الاعتماديات",
                "التكلفة USD",
              ].map((s) => (
                <th key={s} scope="col">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.rows.map((t) => (
              <tr key={t.id}>
                <th scope="row">
                  {t.title}
                  <small>{t.deliverable}</small>
                </th>
                <td>
                  {phases[t.phase]} · {t.scope === "core" ? "أساسي" : "اختياري"}{" "}
                  · {t.priority}
                </td>
                <td>{names.get(t.owner)}</td>
                <td>
                  {t.start} / {t.end}
                </td>
                <td>
                  {t.days} / {t.hours}
                </td>
                <td>
                  {t.dependencies
                    .map(
                      (id) =>
                        plan.tasks.find((r) => r.id === id)?.title ??
                        "مرجع مفقود",
                    )
                    .join("، ") || "—"}
                </td>
                <td>
                  {t.cost}
                  <small>
                    عمل {t.laborCost} + ثابت {t.fixedCost}
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>قدرات الموارد وترتيب المخاطر</summary>
        <ul>
          {c.capacities.map((m) => (
            <li key={m.id}>
              {m.name}: المعلن {m.available} / الحد {m.maximum} ساعة يوميًا؛{" "}
              {m.rate} USD/ساعة.
            </li>
          ))}
        </ul>
        <ol>
          {c.riskOrder.map((r) => (
            <li key={r.id}>
              <strong>
                {r.title} — {r.probability} × {r.impact} = {r.score}
              </strong>
              <p>
                المسؤول: {names.get(r.owner)}. الاستجابة: {r.response}
              </p>
              <p>الأولوية والقرار: {r.rationale}</p>
              <p>
                المراجع:{" "}
                {r.relatedTasks
                  .map(
                    (id) =>
                      plan.tasks.find((t) => t.id === id)?.title ??
                      "مهمة مفقودة",
                  )
                  .join("، ")}
              </p>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
export function ProjectReport({ attempt }: { attempt: AssessmentAttempt }) {
  const r = buildProjectReport(attempt);
  return (
    <section className={styles.report} aria-label="تقرير أدلة إدارة المشاريع">
      <h2>تقرير أدلة إدارة المشاريع</h2>
      <p>
        {r.complete
          ? "خطتان مثبتتان مستقلتان."
          : "تقرير مرحلي؛ لم تكتمل الخطتان."}{" "}
        الحسابات قابلة لإعادة البناء، ولا تقيس جودة القيادة أو الكفاءة المهنية.
      </p>
      <ReportDownload
        report={r}
        filename={`burhan-project-${attempt.id}.json`}
      />
      {r.unexpectedEvent && (
        <aside className={styles.notice}>
          <h3>المستجد</h3>
          <p>{r.unexpectedEvent.text}</p>
        </aside>
      )}
      {r.plans.map((p, i) => (
        <section
          key={p.stage}
          aria-label={
            i === 0 ? "الخطة الأولى المثبتة" : "الخطة المعدلة المثبتة"
          }
        >
          <h3>
            {i === 0
              ? "Initial Baseline — الخطة الأولى"
              : "Revised Plan — الخطة المعدلة"}
          </h3>
          <p>الافتراضات: {p.plan.assumptions}</p>
          <p>قرارات النطاق: {p.plan.scopeChanges}</p>
          <p>القرار والمفاضلات: {p.rationale}</p>
          <ProjectSchedule plan={p.plan} revised={i === 1} />
          <ul>
            {r.artifacts[i].checks.map((c) => (
              <li key={c.id}>
                {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {r.draft && (
        <section>
          <h3>المسودة غير المثبتة</h3>
          <ProjectSchedule plan={r.draft} revised={r.plans.length === 1} />
        </section>
      )}
      {r.comparison && (
        <section className={styles.panel} aria-label="مقارنة خطتي المشروع">
          <h3>الفروق بين الخطتين</h3>
          <p>
            النهاية: {r.comparison.finish.before} ← {r.comparison.finish.after}{" "}
            يوم. التكلفة: {r.comparison.cost.before} ← {r.comparison.cost.after}{" "}
            USD. العمل: {r.comparison.effort.before} ←{" "}
            {r.comparison.effort.after} ساعة.
          </p>
          <p>
            المهام: أضيف {r.comparison.tasks.added.length}، حذف{" "}
            {r.comparison.tasks.removed.length}، عدّل{" "}
            {r.comparison.tasks.edited.length}. المخاطر: أضيف{" "}
            {r.comparison.risks.added.length}، حذف{" "}
            {r.comparison.risks.removed.length}، عدّل{" "}
            {r.comparison.risks.edited.length}.
          </p>
          <ul>
            {team.map((m) => (
              <li key={m.id}>
                {m.name}: قدرة {r.comparison!.resources.before[m.id]} ←{" "}
                {r.comparison!.resources.after[m.id]} ساعة يوميًا.
              </li>
            ))}
          </ul>
          <p>النطاق الأول: {r.comparison.scope.before}</p>
          <p>النطاق المعدل: {r.comparison.scope.after}</p>
          <p>
            الحدود الأولى: يوم {r.comparison.terms.before.deadline} /{" "}
            {r.comparison.terms.before.budget} USD (
            {r.comparison.terms.before.mode}). المعدلة: يوم{" "}
            {r.comparison.terms.after.deadline} /{" "}
            {r.comparison.terms.after.budget} USD (
            {r.comparison.terms.after.mode}).
          </p>
          <p>
            التغيير ليس دليل تحسن وحده؛ راجع الأسباب وسجل المخاطر. تفاصيل الفروق
            والجدولين والموارد محفوظة في JSON.
          </p>
        </section>
      )}
      <section className={styles.notice} aria-label="Pending Human Review">
        <h3>Pending Human Review</h3>
        <ul>
          {r.humanReview.criteria.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    </section>
  );
}
