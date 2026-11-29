import { describe, expect, it } from "vitest";
import { attemptSchema, newAttempt } from "./attempt";
import {
  caseIds,
  cases,
  channelIds,
  evidenceValue,
  revisedLimits,
} from "./cases";
import { caseChanges } from "./server-cases";
import {
  adaptiveFallback,
  followUpContext,
  validateAdaptiveQuestion,
} from "./follow-up";
import { evaluatePlan, readDraft, validatePlan, type Plan } from "./plan";

const budgets = {
  riwaq: [
    [450, 350, 200],
    [400, 200, 100],
  ],
  madar: [
    [240, 540, 420],
    [120, 400, 320],
  ],
  siraj: [
    [560, 280, 560],
    [420, 140, 420],
  ],
} as const;
const reason =
  "أستخدم مؤشرات الحملة السابقة لتبرير الاختيار وتجهيز طريقة لقياس أثر التغيير.";

function plan(amounts: readonly number[]): Plan {
  return {
    rows: Object.fromEntries(
      channelIds.map((id, i) => [
        id,
        {
          spend: amounts[i],
          metric: "conversions",
          target: 10,
          reference: "cpa",
        },
      ]),
    ) as Plan["rows"],
    rationale: reason,
  };
}

describe.each(caseIds)("الحالة التكيفية %s", (caseId) => {
  const campaign = cases[caseId];
  const change = caseChanges[caseId];
  const limits = revisedLimits(campaign, change);
  const [initial, revised] = budgets[caseId].map(plan);
  const key = { caseId, version: 1 } as const;

  it("يقبل أمثلة التصميم ويحسب المرجع من الصف الصحيح", () => {
    expect(validatePlan(initial, campaign.initial).success).toBe(true);
    expect(validatePlan(revised, limits).success).toBe(true);
    expect(evaluatePlan(revised, limits).every((rule) => rule.pass)).toBe(true);
    expect(evidenceValue(campaign, change.channel, "cpa")).toBe(
      campaign.history[change.channel].spend /
        campaign.history[change.channel].conversions,
    );
  });

  it("يرفض سقف المستجد حتى لو كان الإجمالي صحيحًا ويرفض مرجعًا غير صالح", () => {
    const invalid = structuredClone(revised);
    const affected = invalid.rows[change.channel];
    affected.spend = change.cap + 1;
    const another = channelIds.find((id) => id !== change.channel)!;
    invalid.rows[another].spend -= 1;
    expect(validatePlan(invalid, limits).success).toBe(false);
    expect(
      evaluatePlan(invalid, limits).find(({ id }) => id === "total")?.pass,
    ).toBe(true);
    expect(
      validatePlan(
        {
          ...initial,
          rows: {
            ...initial.rows,
            email: { ...initial.rows.email, reference: "search.cpa" },
          },
        },
        campaign.initial,
      ).success,
    ).toBe(false);
  });

  it("يربط السؤال بفرق فعلي في هذه الحالة ويرفض عكس المبلغين أو معرفًا مختلقًا", () => {
    const context = followUpContext(key, change, initial, revised);
    const fallback = adaptiveFallback(context, "invalid_output");
    expect(fallback.source).toBe("fallback");
    const { question, evidence_ids, question_type } = fallback;
    const valid = { question, evidence_ids, question_type };
    expect(validateAdaptiveQuestion(valid, context)).toEqual(valid);
    const { from, to } = context.channels.find(
      ({ id }) => evidence_ids[0] === `change.${id}`,
    )!;
    expect(() =>
      validateAdaptiveQuestion(
        {
          ...valid,
          question: question.replace(
            `من ${from} إلى ${to}`,
            `من ${to} إلى ${from}`,
          ),
        },
        context,
      ),
    ).toThrow();
    expect(() =>
      validateAdaptiveQuestion(
        { ...valid, evidence_ids: [evidence_ids[0], "reference.other"] },
        context,
      ),
    ).toThrow();
    expect(context).not.toHaveProperty("rationale");
  });
});

it("يقبل الأرقام العربية والهدف العشري ويسمح بإيقاف قناة فقط بإنفاق صفر", () => {
  const draft = {
    rows: {
      search: { spend: "٥٠٠", metric: "cpa", target: "٢٣٫٥", reference: "cpa" },
      social: {
        spend: "٢٠٠",
        metric: "conversions",
        target: "٧",
        reference: "conversions",
      },
      email: { spend: "٠", metric: "paused", target: "", reference: "spend" },
    },
    rationale: reason,
  } as const;
  const limits = revisedLimits(cases.riwaq, caseChanges.riwaq);
  const result = readDraft(draft, limits);
  expect(result.success && result.data.rows.search.target).toBe(23.5);
  expect(
    readDraft(
      {
        ...draft,
        rows: {
          ...draft.rows,
          email: { ...draft.rows.email, metric: "conversions", target: "١" },
        },
      },
      limits,
    ).success,
  ).toBe(false);
});

it("يستعيد الخطة المحفوظة أثناء انتظار المستجد ويرفض تسلسلًا ناقصًا", () => {
  const time = "2026-11-28T00:00:00.000Z";
  const attempt = newAttempt(
    { caseId: "madar", version: 1 },
    "28207283-13a6-4f00-8526-d23f834f9df6",
    time,
  );
  const pending = {
    ...attempt,
    first: { plan: plan(budgets.madar[0]), savedAt: time },
  };
  expect(attemptSchema.parse(JSON.parse(JSON.stringify(pending)))).toEqual(
    pending,
  );
  expect(
    attemptSchema.safeParse({
      ...attempt,
      change: { data: caseChanges.madar, revealedAt: time },
    }).success,
  ).toBe(false);
});
