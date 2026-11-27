import { z } from "zod";
import { CHANNELS, SCENARIO, total, type Phase } from "./scenario";
export const explanationSchema = z
  .string()
  .trim()
  .min(40, "اكتب 40 حرفًا على الأقل لتوضيح منطق قرارك.")
  .max(600, "الحد الأقصى 600 حرف.");
const amount = (cap: number) =>
  z
    .number({ error: "أدخل مبلغًا رقميًا؛ الحقل الفارغ لا يُحسب صفرًا." })
    .int("استخدم عددًا صحيحًا دون كسور.")
    .min(0, "المبلغ لا يمكن أن يكون سالبًا.")
    .max(cap, `الحد الأقصى لهذه القناة ${cap} دولار.`);
export function decisionSchema(phase: Phase) {
  const revised = phase === "revised";
  const budget = revised ? SCENARIO.revisedBudget : SCENARIO.initialBudget;
  return z
    .object({
      allocation: z
        .object({
          search: amount(500),
          social: amount(500),
          email: amount(revised ? 100 : 250),
        })
        .strict(),
      rationale: explanationSchema,
    })
    .strict()
    .superRefine((decision, context) => {
      if (total(decision.allocation) !== budget)
        context.addIssue({
          code: "custom",
          path: ["allocation"],
          message: `يجب توزيع ${budget} دولار بالضبط. الإجمالي الحالي ${total(decision.allocation)} دولار.`,
        });
    });
}
export const firstDecisionSchema = decisionSchema("initial");
export const secondDecisionSchema = decisionSchema("revised");
export type Decision = z.infer<typeof firstDecisionSchema>;
export const interviewInputSchema = z
  .object({ first: firstDecisionSchema, second: secondDecisionSchema })
  .strict();
export type InterviewInput = z.infer<typeof interviewInputSchema>;
export const draftSchema = z
  .object({
    search: z.string().max(12),
    social: z.string().max(12),
    email: z.string().max(12),
    rationale: z.string().max(600),
  })
  .strict();
export type Draft = z.infer<typeof draftSchema>;
export const emptyDraft = (): Draft => ({
  search: "",
  social: "",
  email: "",
  rationale: "",
});
export function normalizeDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776));
}
export function draftToInput(draft: Draft) {
  const allocation = Object.fromEntries(
    CHANNELS.map(({ id }) => {
      const value = normalizeDigits(draft[id]).trim();
      return [
        id,
        value === "" || !/^-?\d+(\.\d+)?$/.test(value)
          ? Number.NaN
          : Number(value),
      ];
    }),
  );
  return { allocation, rationale: draft.rationale };
}
export function fieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(
    [...error.issues]
      .reverse()
      .map((issue) => [issue.path.join("."), issue.message]),
  );
}
