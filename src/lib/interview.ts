import { z } from "zod";
import { CHANNELS, SCENARIO, changes, number } from "./scenario";
import {
  interviewInputSchema,
  normalizeDigits,
  type InterviewInput,
} from "./validation";
export const questionTypes = [
  "budget_tradeoff",
  "evidence_request",
  "decision_justification",
] as const;
export const modelQuestionSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(20)
      .max(240)
      .refine(
        (value) => /[\u0621-\u064a]/.test(value),
        "السؤال يجب أن يكون بالعربية.",
      )
      .refine(
        (value) =>
          (value.match(/[؟?]/g) ?? []).length === 1 && /[؟?]$/.test(value),
        "يجب أن يكون سؤالًا واحدًا.",
      ),
    evidence_ids: z
      .array(z.string().min(1).max(60))
      .min(1)
      .max(3)
      .refine((ids) => new Set(ids).size === ids.length),
    question_type: z.enum(questionTypes),
  })
  .strict();
export const interviewQuestionSchema = modelQuestionSchema
  .extend({
    source: z.enum(["fallback", "gemini"]),
    reason: z
      .enum([
        "not_connected",
        "missing_configuration",
        "unavailable",
        "invalid_output",
        "rate_limited",
        "client_connection",
        "sample",
      ])
      .nullable(),
    generatedAt: z.iso.datetime(),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      (value.source === "gemini" && value.reason !== null) ||
      (value.source === "fallback" && value.reason === null)
    )
      context.addIssue({
        code: "custom",
        path: ["reason"],
        message: "مصدر السؤال غير متسق.",
      });
  });
export type InterviewQuestion = z.infer<typeof interviewQuestionSchema>;
export type FallbackReason = NonNullable<InterviewQuestion["reason"]>;
export function buildInterviewContext(input: InterviewInput) {
  const { first, second } = interviewInputSchema.parse(input);
  const delta = changes(first.allocation, second.allocation);
  const evidence = CHANNELS.flatMap((channel) => [
    {
      id: `initial.${channel.id}`,
      label: `${channel.name} — القرار الأول`,
      value: String(first.allocation[channel.id]),
    },
    {
      id: `revised.${channel.id}`,
      label: `${channel.name} — القرار المعدّل`,
      value: String(second.allocation[channel.id]),
    },
    {
      id: `change.${channel.id}`,
      label: `${channel.name} — الفرق`,
      value: String(delta[channel.id]),
    },
  ]).concat([
    { id: "rationale.initial", label: "التبرير الأول", value: first.rationale },
    {
      id: "rationale.revised",
      label: "تبرير التعديل",
      value: second.rationale,
    },
    { id: "constraint.budget", label: "الميزانية المعدّلة", value: "700" },
    { id: "constraint.email", label: "سقف البريد المعدّل", value: "100" },
  ]);
  return {
    role: SCENARIO.role,
    company: SCENARIO.company,
    channels: CHANNELS,
    first,
    second,
    delta,
    event: SCENARIO.event,
    evidence,
  };
}
export function validateModelQuestion(output: unknown, input: InterviewInput) {
  const parsed = modelQuestionSchema.parse(output);
  const allowed = new Set(
    buildInterviewContext(input).evidence.map((item) => item.id),
  );
  if (parsed.evidence_ids.some((id) => !allowed.has(id)))
    throw new Error("Unknown evidence reference");
  if (!parsed.evidence_ids.some((id) => id.startsWith("change.")))
    throw new Error("A decision change must be cited");
  const plainQuestion = normalizeDigits(parsed.question)
    .replace(/[\u064b-\u065f]/g, "")
    .replace(/,(?=\d{3})/g, "");
  const amounts = new Set(plainQuestion.match(/\d+(?:\.\d+)?/g) ?? []);
  // A new allocation cannot change a measurement from a past campaign.
  if (
    /(?:كيف|ما).{0,90}(?:سيؤثر|ستؤثر|ستغير|سيغير|تؤثر).{0,90}(?:التاريخية|السابقة|الماضية)/.test(
      plainQuestion,
    )
  )
    throw new Error("Unanchored question");
  const context = buildInterviewContext(input);
  const anchored = CHANNELS.some((channel) => {
    const mentioned =
      channel.id === "social"
        ? /التواصل|الاجتماعي/.test(plainQuestion)
        : plainQuestion.includes(channel.id === "search" ? "البحث" : "البريد");
    return (
      parsed.evidence_ids.includes(`change.${channel.id}`) &&
      context.delta[channel.id] !== 0 &&
      mentioned &&
      amounts.has(String(input.first.allocation[channel.id])) &&
      amounts.has(String(input.second.allocation[channel.id]))
    );
  });
  const knownAmounts = new Set(
    [
      0,
      1000,
      700,
      500,
      250,
      100,
      ...CHANNELS.flatMap((channel) => [
        channel.spend,
        channel.purchases,
        channel.cpa,
        input.first.allocation[channel.id],
        input.second.allocation[channel.id],
        Math.abs(context.delta[channel.id]),
      ]),
    ].map(String),
  );
  if (
    !anchored ||
    [...amounts].some((value) => !knownAmounts.has(value)) ||
    /نسبة أهلي|درجة كفاء|قرار تعيين/.test(plainQuestion)
  )
    throw new Error("Unanchored question");
  return parsed;
}
export function fallbackQuestion(
  input: InterviewInput,
  reason: FallbackReason = "not_connected",
): InterviewQuestion {
  const context = buildInterviewContext(input);
  const channel = [...CHANNELS].sort(
    (a, b) => Math.abs(context.delta[b.id]) - Math.abs(context.delta[a.id]),
  )[0];
  return interviewQuestionSchema.parse({
    question: `عدّلت ميزانية ${channel.name} من ${number(input.first.allocation[channel.id])} إلى ${number(input.second.allocation[channel.id])} دولار؛ كيف ستقيس أثر هذا التغيير في ظل الميزانية الجديدة؟`,
    evidence_ids: [
      `change.${channel.id}`,
      `revised.${channel.id}`,
      "constraint.budget",
    ],
    question_type: "evidence_request",
    source: "fallback",
    reason,
    generatedAt: new Date().toISOString(),
  });
}
