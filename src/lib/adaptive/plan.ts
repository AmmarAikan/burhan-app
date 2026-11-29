import { z } from "zod";
import type { Allocation } from "../scenario";
import { explanationSchema, normalizeDigits } from "../validation";
import { campaignChannels, channelIds } from "./cases";

export const metrics = {
  conversions: "عدد التحويلات",
  cpa: "تكلفة التحويل",
  paused: "قناة متوقفة",
} as const;
const metricSchema = z.enum(["conversions", "cpa", "paused"], {
  error: "اختر مؤشرًا لهذه القناة.",
});
const referenceSchema = z.enum(["spend", "conversions", "cpa"], {
  error: "اختر خلية مرجعية من الحملة السابقة.",
});
const rowSchema = z
  .object({
    spend: z
      .number({ error: "أدخل مبلغًا رقميًا." })
      .int("استخدم عددًا صحيحًا.")
      .nonnegative("لا يمكن أن يكون الإنفاق سالبًا.")
      .max(10_000),
    metric: metricSchema,
    target: z
      .number({ error: "أدخل هدفًا رقميًا." })
      .nonnegative()
      .max(100_000)
      .nullable(),
    reference: referenceSchema,
  })
  .strict();
export const campaignPlanSchema = z
  .object({
    rows: z.record(z.enum(channelIds), rowSchema),
    rationale: explanationSchema,
  })
  .strict();
export type Plan = z.infer<typeof campaignPlanSchema>;
export type Limits = { budget: number; caps: Allocation };

export function planTotal(plan: Plan) {
  return channelIds.reduce((sum, id) => sum + plan.rows[id].spend, 0);
}

export function evaluatePlan(plan: Plan, limits: Limits) {
  const total = planTotal(plan);
  return [
    {
      id: "total",
      label: "إجمالي الميزانية",
      actual: total,
      expected: limits.budget,
      pass: total === limits.budget,
    },
    ...campaignChannels.map(({ id, name }) => ({
      id,
      label: `سقف ${name}`,
      actual: plan.rows[id].spend,
      expected: limits.caps[id],
      pass: plan.rows[id].spend <= limits.caps[id],
    })),
  ];
}

export function validatePlan(value: unknown, limits: Limits) {
  return campaignPlanSchema
    .superRefine((plan, ctx) => {
      for (const check of evaluatePlan(plan, limits)) {
        if (check.pass) continue;
        const isTotal = check.id === "total";
        ctx.addIssue({
          code: "custom",
          path: isTotal ? ["total"] : ["rows", check.id, "spend"],
          message: isTotal
            ? `يجب توزيع ${check.expected} دولار بالضبط. الإجمالي الحالي ${check.actual} دولار.`
            : `السقف لهذه القناة ${check.expected} دولار.`,
        });
      }
      for (const id of channelIds) {
        const { spend, metric, target } = plan.rows[id];
        if ((spend === 0) !== (metric === "paused")) {
          ctx.addIssue({
            code: "custom",
            path: ["rows", id, "metric"],
            message: "اختر «قناة متوقفة» فقط عندما يكون الإنفاق صفرًا.",
          });
        }
        const validTarget =
          metric === "paused"
            ? target === null
            : target !== null &&
              target > 0 &&
              (metric === "conversions"
                ? Number.isInteger(target)
                : Math.abs(target * 100 - Math.round(target * 100)) < 1e-8);
        if (!validTarget) {
          ctx.addIssue({
            code: "custom",
            path: ["rows", id, "target"],
            message:
              metric === "paused"
                ? "اترك الهدف فارغًا للقناة المتوقفة."
                : metric === "conversions"
                  ? "أدخل عدد تحويلات موجبًا وصحيحًا."
                  : "أدخل تكلفة موجبة بحد أقصى منزلتين عشريتين.",
          });
        }
      }
    })
    .safeParse(value);
}

const draftRow = z
  .object({
    spend: z.string().max(16),
    metric: z.union([metricSchema, z.literal("")]),
    target: z.string().max(16),
    reference: z.union([referenceSchema, z.literal("")]),
  })
  .strict();
export const planDraftSchema = z
  .object({
    rows: z.record(z.enum(channelIds), draftRow),
    rationale: z.string().max(600),
  })
  .strict();
export type PlanDraft = z.infer<typeof planDraftSchema>;
export const emptyPlan = (): PlanDraft => ({
  rows: {
    search: { spend: "", metric: "", target: "", reference: "" },
    social: { spend: "", metric: "", target: "", reference: "" },
    email: { spend: "", metric: "", target: "", reference: "" },
  },
  rationale: "",
});

export function parseNumber(value: string) {
  const normalized = normalizeDigits(value).trim().replace("٫", ".");
  return /^-?\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

export function readDraft(draft: PlanDraft, limits: Limits) {
  const rows = Object.fromEntries(
    channelIds.map((id) => {
      const row = draft.rows[id];
      return [
        id,
        {
          ...row,
          spend: parseNumber(row.spend),
          target: row.target.trim() ? parseNumber(row.target) : null,
        },
      ];
    }),
  );
  return validatePlan({ rows, rationale: draft.rationale }, limits);
}
