import { z } from "zod";
import { interviewQuestionSchema } from "../interview";
import { explanationSchema } from "../validation";
import { caseKeySchema, cases, changeSchema, revisedLimits } from "./cases";
import { followUpContext, validateAdaptiveQuestion } from "./follow-up";
import {
  campaignPlanSchema,
  emptyPlan,
  planDraftSchema,
  validatePlan,
} from "./plan";

export const adaptiveStorageKey = "burhan:adaptive:attempt:v1";
const savedPlan = z
  .object({ plan: campaignPlanSchema, savedAt: z.iso.datetime() })
  .strict();

export const attemptSchema = z
  .object({
    id: z.uuid(),
    key: caseKeySchema,
    startedAt: z.iso.datetime(),
    firstDraft: planDraftSchema,
    secondDraft: planDraftSchema,
    first: savedPlan.nullable(),
    change: z
      .object({ data: changeSchema, revealedAt: z.iso.datetime() })
      .strict()
      .nullable(),
    second: savedPlan.nullable(),
    question: interviewQuestionSchema.nullable(),
    answer: z.string().max(600),
    completedAt: z.iso.datetime().nullable(),
  })
  .strict()
  .superRefine((attempt, ctx) => {
    const { first, change, second, question, completedAt } = attempt;
    const campaign = cases[attempt.key.caseId];
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (
      (change && !first) ||
      (second && !change) ||
      (question && !second) ||
      (completedAt && !question)
    )
      issue("تسلسل المحاولة غير صالح.");
    if (first && !validatePlan(first.plan, campaign.initial).success)
      issue("الخطة الأولى المحفوظة غير صالحة.");
    if (
      change &&
      (change.data.budget * 10 !== campaign.initial.budget * 7 ||
        change.data.cap >= campaign.initial.caps[change.data.channel])
    )
      issue("صيغة المستجد المحلي غير صالحة.");
    if (
      second &&
      change &&
      !validatePlan(second.plan, revisedLimits(campaign, change.data)).success
    )
      issue("الخطة المعدّلة المحفوظة غير صالحة.");
    if (question && first && change && second) {
      try {
        const { question: text, evidence_ids, question_type } = question;
        validateAdaptiveQuestion(
          { question: text, evidence_ids, question_type },
          followUpContext(attempt.key, change.data, first.plan, second.plan),
        );
      } catch {
        issue("سؤال المتابعة المحفوظ لا يطابق الخطة.");
      }
    }
    if (completedAt && !explanationSchema.safeParse(attempt.answer).success)
      issue("إجابة المتابعة غير مكتملة.");
  });

export type Attempt = z.infer<typeof attemptSchema>;
export function newAttempt(
  key: Attempt["key"],
  id: string,
  startedAt: string,
): Attempt {
  return {
    id,
    key,
    startedAt,
    firstDraft: emptyPlan(),
    secondDraft: emptyPlan(),
    first: null,
    change: null,
    second: null,
    question: null,
    answer: "",
    completedAt: null,
  };
}
