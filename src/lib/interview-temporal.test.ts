import { it, expect } from "vitest";
import { validateModelQuestion } from "./interview";
import { sampleReport } from "./report";
const input = { first: sampleReport.first, second: sampleReport.second };
it("يرفض سؤالًا حيًا سابقًا افترض أن القرار الجديد يغير تكلفة شراء تاريخية", () => {
  expect(() =>
    validateModelQuestion(
      {
        question:
          "قمت بخفض ميزانية البريد الإلكتروني من 200 إلى 100 دولار التزاماً بالسقف الجديد؛ كيف ستؤثر هذه المفاضلة على تكلفة الشراء التاريخية في هذه القناة؟",
        evidence_ids: ["change.email", "constraint.email"],
        question_type: "budget_tradeoff",
      },
      input,
    ),
  ).toThrow("Unanchored question");
});
it("يقبل استخدام التكلفة التاريخية مرجعًا لقياس الحملة الجديدة", () => {
  expect(
    validateModelQuestion(
      {
        question:
          "عدلت ميزانية البريد من 200 إلى 100؛ كيف ستقيس أثر ذلك في الحملة الجديدة مقارنة بتكلفة الشراء التاريخية؟",
        evidence_ids: ["change.email"],
        question_type: "evidence_request",
      },
      input,
    ).evidence_ids,
  ).toEqual(["change.email"]);
});
