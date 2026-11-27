import {
  interviewQuestionSchema,
  modelQuestionSchema,
  type FallbackReason,
} from "../interview";
import { normalizeDigits } from "../validation";
import {
  campaignChannels,
  cases,
  evidenceLabels,
  evidenceValue,
  type CaseChange,
  type CaseKey,
} from "./cases";
import { metrics, type Plan } from "./plan";

export function followUpContext(
  key: CaseKey,
  change: CaseChange,
  first: Plan,
  second: Plan,
) {
  const campaign = cases[key.caseId];
  const channels = campaignChannels.map(({ id, name }) => ({
    id,
    name,
    from: first.rows[id].spend,
    to: second.rows[id].spend,
    before: {
      ...first.rows[id],
      evidenceValue: evidenceValue(campaign, id, first.rows[id].reference),
    },
    after: {
      ...second.rows[id],
      evidenceValue: evidenceValue(campaign, id, second.rows[id].reference),
    },
  }));
  const evidence = channels
    .flatMap(({ id, name, from, to, before, after }) => [
      {
        id: `change.${id}`,
        label: `${name}، الإنفاق من ${from} إلى ${to} دولار`,
      },
      {
        id: `metric.${id}`,
        label: `${name}، المؤشر المعدّل: ${metrics[after.metric]}${after.target === null ? "" : `، الهدف ${after.target}`}`,
      },
      {
        id: `reference.${id}`,
        label: `${name}، المرجع من «${evidenceLabels[before.reference]} (${before.evidenceValue})» إلى «${evidenceLabels[after.reference]} (${after.evidenceValue})»`,
      },
    ])
    .concat([{ id: "constraint.revised", label: change.message }]);
  return {
    caseId: key.caseId,
    caseVersion: key.version,
    campaign: campaign.name,
    objective: campaign.brief,
    conversion: campaign.conversion,
    initialBudget: campaign.initial.budget,
    revisedConstraint: change,
    channels,
    evidence,
  };
}
export type FollowUpContext = ReturnType<typeof followUpContext>;

export function validateAdaptiveQuestion(
  value: unknown,
  context: FollowUpContext,
) {
  const question = modelQuestionSchema.parse(value);
  const wording = normalizeDigits(question.question).replace(
    /[\u064B-\u065F]/g,
    "",
  );
  const pair = wording.match(/من\s+(\d+)\s+إلى\s+(\d+)/);
  const ids = question.evidence_ids.filter((id) => id.startsWith("change."));
  const channel = context.channels.find(({ id }) => ids[0] === `change.${id}`);
  const allowed = new Set(context.evidence.map(({ id }) => id));
  if (
    !pair ||
    !channel ||
    ids.length !== 1 ||
    channel.from === channel.to ||
    question.evidence_ids.some((id) => !allowed.has(id)) ||
    Number(pair[1]) !== channel.from ||
    Number(pair[2]) !== channel.to ||
    (wording.match(/\d+/g) ?? []).length !== 2 ||
    !wording.includes(channel.name) ||
    /قرار تعيين|نسبة أهلي|درجة كفاء|كيف.{0,90}(?:سيؤثر|ستؤثر|ستغير).{0,90}(?:التاريخية|السابقة)/.test(
      wording,
    )
  ) {
    throw new Error("Unanchored question");
  }
  return question;
}

export function adaptiveFallback(
  context: FollowUpContext,
  reason: FallbackReason,
) {
  const changed = [...context.channels].sort(
    (a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from),
  );
  const channel =
    changed.find(
      ({ id, from, to }) =>
        id === context.revisedConstraint.channel && from !== to,
    ) ?? changed[0];
  const subject =
    channel.after.metric === "paused"
      ? "ما الدليل الذي سيدفعك إلى إعادة تشغيل القناة"
      : `كيف ستقيس أثر التعديل باستخدام مؤشر «${metrics[channel.after.metric]}» الذي اخترته`;
  return interviewQuestionSchema.parse({
    question: `عدّلت ميزانية ${channel.name} من ${channel.from} إلى ${channel.to} دولارًا، ${subject}؟`,
    evidence_ids: [`change.${channel.id}`, `metric.${channel.id}`],
    question_type: "evidence_request",
    source: "fallback",
    reason,
    generatedAt: new Date().toISOString(),
  });
}
