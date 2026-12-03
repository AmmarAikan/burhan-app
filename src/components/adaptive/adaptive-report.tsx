import type { Attempt } from "@/lib/adaptive/attempt";
import { ReportDownload } from "../assessment/evidence-parts";
import {
  campaignChannels,
  cases,
  evidenceLabels,
  evidenceValue,
  revisedLimits,
} from "@/lib/adaptive/cases";
import { followUpContext } from "@/lib/adaptive/follow-up";
import { evaluatePlan, metrics, type Plan } from "@/lib/adaptive/plan";
import type { ChannelId } from "@/lib/scenario";

export const limitsNotice =
  "هذه محاكاة غير مراقبة. هوية المرشح واستخدام الذكاء الاصطناعي الخارجي غير متحقق منهما. التقدير المهني يراجعه إنسان.";

function EvidenceCell({
  plan,
  channel,
  campaign,
}: {
  plan: Plan;
  channel: ChannelId;
  campaign: (typeof cases)[keyof typeof cases];
}) {
  const { spend, metric, target, reference } = plan.rows[channel];
  return (
    <td>
      <strong>{spend} دولار</strong>
      <span>
        {metrics[metric]}
        {target !== null
          ? ` · الهدف ${target}${metric === "cpa" ? " دولار" : ""}`
          : ""}
      </span>
      <span>
        {evidenceLabels[reference]}:{" "}
        {evidenceValue(campaign, channel, reference)}
      </span>
    </td>
  );
}

export function AdaptiveReport({ attempt }: { attempt: Attempt }) {
  const { key, first, second, change, question } = attempt;
  if (!first || !second || !change) return null;
  const campaign = cases[key.caseId];
  const followUp = followUpContext(key, change.data, first.plan, second.plan);
  const checks = [
    { phase: "الأولى", items: evaluatePlan(first.plan, campaign.initial) },
    {
      phase: "المعدّلة",
      items: evaluatePlan(second.plan, revisedLimits(campaign, change.data)),
    },
  ];
  const timeline = [
    { event: "تعيين الحالة", date: attempt.startedAt },
    { event: "حفظ الخطة الأولى", date: first.savedAt },
    { event: "عرض المستجد", date: change.revealedAt },
    { event: "حفظ الخطة المعدّلة", date: second.savedAt },
    { event: "إكمال المحاولة", date: attempt.completedAt },
  ];
  return (
    <section className="adaptive-report-stack">
      <div className="adaptive-section">
        <h2>تقرير الأدلة</h2>
        <ReportDownload
          report={{
            attempt,
            complete: !!attempt.completedAt,
            checks,
            scenarioData: campaign,
            trackId: "marketing",
            taskId: campaign.title,
            taskVersion: key.version,
          }}
          filename={`burhan-adaptive-${attempt.id}.json`}
        />
        <p>
          {attempt.completedAt
            ? "الخطة وتعديلها وإجابة المتابعة محفوظة محليًا."
            : "محاولة غير مكتملة. الخطة وتعديلها محفوظان محليًا."}
        </p>
        <p className="adaptive-local-note">
          السجل على هذا المتصفح وقابل للتعديل. التوقيت من جهاز المستخدم.
        </p>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="مقارنة خطط الحملة"
        >
          <table className="data-table adaptive-report-table">
            <caption>مقارنة الخطة الأولى والمعدّلة على مستوى كل قناة</caption>
            <thead>
              <tr>
                <th scope="col">القناة</th>
                <th scope="col">الخطة الأولى</th>
                <th scope="col">الخطة المعدّلة</th>
                <th scope="col">فرق الإنفاق</th>
              </tr>
            </thead>
            <tbody>
              {campaignChannels.map(({ id, name }) => {
                const delta =
                  second.plan.rows[id].spend - first.plan.rows[id].spend;
                return (
                  <tr key={id} data-testid={`adaptive-evidence-${id}`}>
                    <th scope="row">{name}</th>
                    <EvidenceCell
                      plan={first.plan}
                      channel={id}
                      campaign={campaign}
                    />
                    <EvidenceCell
                      plan={second.plan}
                      channel={id}
                      campaign={campaign}
                    />
                    <td>
                      <bdi>
                        {delta > 0 ? "+" : ""}
                        {delta}
                      </bdi>{" "}
                      دولار
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="adaptive-report-columns">
          <div>
            <h3>تبرير الخطة الأولى</h3>
            <p>{first.plan.rationale}</p>
          </div>
          <div>
            <h3>تبرير التعديل</h3>
            <p>{second.plan.rationale}</p>
          </div>
        </div>
      </div>
      <div className="adaptive-section">
        <h2>فحوص القواعد</h2>
        <div className="adaptive-report-columns">
          {checks.map(({ phase, items }) => (
            <div key={phase}>
              <h3>الخطة {phase}</h3>
              <ul className="adaptive-checks">
                {items.map(({ id, label, actual, expected, pass }) => (
                  <li key={id}>
                    <strong>{pass ? "مستوفى" : "غير مستوفى"}</strong> · {label}{" "}
                    · {actual} {id === "total" ? "من" : "والحد"} {expected}{" "}
                    دولار
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p>
          تم التحقق أيضًا من صيغة الأهداف ومراجع الصفوف عند حفظ الخطتين. الفحوص
          تحسب القيم من خطة المحاولة.
        </p>
      </div>
      <div className="adaptive-section">
        <h2>المراجعة المهنية</h2>
        <p>
          بانتظار مراجعة بشرية لاتساق المراجع مع الأهداف، ومنطق المفاضلة بعد
          المستجد، وكيفية قياس الحملة. لا يصدر التقرير حكم توظيف.
        </p>
        {question && (
          <div className="adaptive-review-question">
            <h3>
              {question.source === "gemini"
                ? "سؤال Gemini"
                : "سؤال متابعة احتياطي"}
            </h3>
            <p>{question.question}</p>
            <ul>
              {followUp.evidence
                .filter(({ id }) => question.evidence_ids.includes(id))
                .map(({ id, label }) => (
                  <li key={id}>{label}</li>
                ))}
            </ul>
            {attempt.completedAt && (
              <>
                <h3>إجابة المرشح</h3>
                <p>{attempt.answer}</p>
              </>
            )}
          </div>
        )}
      </div>
      <div className="adaptive-section">
        <h2>تسلسل المحاولة</h2>
        <ol className="adaptive-timeline">
          {timeline.map(
            ({ event, date }) =>
              date && (
                <li key={event}>
                  <span>{event}</span>
                  <time dateTime={date} dir="ltr">
                    {new Date(date).toLocaleTimeString("ar", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </time>
                </li>
              ),
          )}
        </ol>
        <p className="adaptive-local-note">{limitsNotice}</p>
      </div>
    </section>
  );
}
