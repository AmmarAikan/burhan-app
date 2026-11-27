import { describe, it, expect } from "vitest";
import {
  firstDecisionSchema,
  secondDecisionSchema,
  draftToInput,
} from "./validation";
import { fallbackQuestion, validateModelQuestion } from "./interview";
const first = {
  allocation: { search: 450, social: 350, email: 200 },
  rationale:
    "اخترت البحث لاستهداف نية شراء واضحة، وأبقيت البريد لأنه أقل تكلفة شراء تاريخية مع تنويع القنوات.",
};
const second = {
  allocation: { search: 400, social: 200, email: 100 },
  rationale:
    "التزمت بسقف البريد الجديد وقللت إنفاق التواصل، مع الحفاظ على البحث وسأتابع تكلفة الشراء قبل التوسع.",
};
describe("قواعد ميزانية رواق", () => {
  it("يقبل الحالة العادية في المرحلتين", () => {
    expect(firstDecisionSchema.safeParse(first).success).toBe(true);
    expect(secondDecisionSchema.safeParse(second).success).toBe(true);
  });
  it("يقبل السقوف والصفر", () => {
    expect(
      firstDecisionSchema.safeParse({
        ...first,
        allocation: { search: 500, social: 250, email: 250 },
      }).success,
    ).toBe(true);
    expect(
      secondDecisionSchema.safeParse({
        ...second,
        allocation: { search: 500, social: 200, email: 0 },
      }).success,
    ).toBe(true);
  });
  it("يرفض إجمالي 1100", () => {
    expect(
      firstDecisionSchema.safeParse({
        ...first,
        allocation: { search: 450, social: 450, email: 200 },
      }).success,
    ).toBe(false);
  });
  it.each([
    { search: 501, social: 299, email: 200 },
    { search: 450, social: 299, email: 251 },
    { search: 500, social: 501, email: -1 },
    { search: 450.5, social: 349.5, email: 200 },
    { search: Number.NaN, social: 350, email: 200 },
    { search: Number.POSITIVE_INFINITY, social: 350, email: 200 },
  ])("يرفض المبلغ غير الصحيح أو المتجاوز: %o", (allocation) => {
    expect(
      firstDecisionSchema.safeParse({ ...first, allocation }).success,
    ).toBe(false);
  });
  it("يرفض بريدًا فوق 100 بعد المستجد رغم صحة الإجمالي", () => {
    expect(
      secondDecisionSchema.safeParse({
        ...second,
        allocation: { search: 400, social: 199, email: 101 },
      }).success,
    ).toBe(false);
  });
  it("يفحص طول التبرير بعد إزالة المسافات الخارجية", () => {
    for (const length of [39, 601])
      expect(
        firstDecisionSchema.safeParse({
          ...first,
          rationale: "أ".repeat(length),
        }).success,
      ).toBe(false);
    for (const length of [40, 600])
      expect(
        firstDecisionSchema.safeParse({
          ...first,
          rationale: "أ".repeat(length),
        }).success,
      ).toBe(true);
    expect(
      firstDecisionSchema.safeParse({ ...first, rationale: " ".repeat(50) })
        .success,
    ).toBe(false);
  });
  it("لا يحول الحقل الفارغ إلى صفر ويدعم الأرقام العربية", () => {
    expect(
      draftToInput({
        search: "٤٥٠",
        social: "۳۵۰",
        email: "200",
        rationale: first.rationale,
      }).allocation,
    ).toEqual(first.allocation);
    expect(
      Number.isNaN(
        draftToInput({
          search: "",
          social: "350",
          email: "200",
          rationale: first.rationale,
        }).allocation.search,
      ),
    ).toBe(true);
  });
});
describe("عقد سؤال المتابعة", () => {
  it("ينتج احتياطيًا موسومًا مرتبطًا بأكبر تغيير", () => {
    const question = fallbackQuestion({ first, second });
    expect(question.source).toBe("fallback");
    expect(question.reason).toBe("not_connected");
    expect(question.question).toContain("350 إلى 200");
    expect(question.evidence_ids).toContain("change.social");
  });
  it("يقبل مخرجًا عربيًا ذا دليل وتغيير محدد صادر عن الخادم", () => {
    expect(
      validateModelQuestion(
        {
          question:
            "عدلت ميزانية التواصل الاجتماعي من 350 إلى 200؛ كيف ستقيس أثر ذلك؟",
          evidence_ids: ["change.social"],
          question_type: "evidence_request",
        },
        { first, second },
      ).evidence_ids,
    ).toEqual(["change.social"]);
  });
  it("يرفض السؤال العام أو تغييرًا ورقمًا لم يحدثا", () => {
    for (const question of [
      "كيف ستقيس أداء القنوات التسويقية خلال الحملة الجديدة؟",
      "عدلت ميزانية التواصل الاجتماعي من 350 إلى 333؛ كيف ستقيس أثر ذلك؟",
    ])
      expect(() =>
        validateModelQuestion(
          {
            question,
            evidence_ids: ["change.social"],
            question_type: "evidence_request",
          },
          { first, second },
        ),
      ).toThrow();
  });
  it("يرفض اختلاق معرف دليل أو إغفال فرق القرارات", () => {
    for (const ids of [["fake.evidence"], ["constraint.budget"]])
      expect(() =>
        validateModelQuestion(
          {
            question:
              "كيف ستقيس أثر تعديل ميزانية التواصل الاجتماعي على نتائج الحملة؟",
            evidence_ids: ids,
            question_type: "evidence_request",
          },
          { first, second },
        ),
      ).toThrow();
  });
  it("يرفض سؤالين أو لغة غير عربية أو حقولًا زائدة", () => {
    const valid = {
      question:
        "كيف ستقيس أثر تعديل ميزانية التواصل الاجتماعي على نتائج الحملة؟",
      evidence_ids: ["change.social"],
      question_type: "evidence_request",
    };
    for (const output of [
      { ...valid, question: "لماذا عدلت الميزانية؟ وكيف ستقيس الأثر؟" },
      {
        ...valid,
        question: "How would you measure the impact of this change?",
      },
      { ...valid, score: 100 },
    ])
      expect(() => validateModelQuestion(output, { first, second })).toThrow();
  });
});
