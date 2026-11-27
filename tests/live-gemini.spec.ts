import { test, expect } from "@playwright/test";
import {
  interviewQuestionSchema,
  validateModelQuestion,
} from "../src/lib/interview";
import { sampleReport } from "../src/lib/report";
test("Gemini الحقيقي: مخرج عربي منظم مرتبط بقرارين مختلفين", async ({
  request,
}) => {
  test.skip(
    process.env.RUN_LIVE_GEMINI !== "true",
    "Explicit opt-in prevents quota use in CI.",
  );
  const cases = [
    { first: sampleReport.first, second: sampleReport.second },
    {
      first: {
        ...sampleReport.first,
        allocation: { search: 500, social: 250, email: 250 },
      },
      second: {
        ...sampleReport.second,
        allocation: { search: 500, social: 200, email: 0 },
      },
    },
  ];
  const questions = [];
  for (const input of cases) {
    const response = await request.post("/api/interview-question", {
      data: input,
    });
    expect(response.status()).toBe(200);
    const result = interviewQuestionSchema.parse(await response.json());
    expect(
      result.source,
      `Live Gemini expected; fallback reason: ${result.reason}`,
    ).toBe("gemini");
    const { question, evidence_ids, question_type } = result;
    validateModelQuestion({ question, evidence_ids, question_type }, input);
    questions.push(question);
  }
  expect(questions[0]).not.toBe(questions[1]);
});
