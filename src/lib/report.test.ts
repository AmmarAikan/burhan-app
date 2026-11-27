import { describe, expect, it } from "vitest";
import { reportFacts, sampleReport } from "./report";
import { createSession, sessionSchema } from "./session";

describe("تقرير الأدلة واستعادة الجلسة", () => {
  it("يحسب فروق التقرير والفحوص من قرارات فعلية دون تمرير حقول إضافية للعقد", () => {
    const facts = reportFacts(sampleReport);
    expect(facts.delta).toEqual({ search: -50, social: -150, email: -100 });
    expect(facts.checks).toHaveLength(10);
    expect(facts.checks.every((check) => check.passed)).toBe(true);
    expect(facts.cited.map((item) => item.id)).toContain("change.social");
  });
  it("يرفض تخزين تقرير غير مكتمل أو سؤال بدليل مختلق", () => {
    expect(
      sessionSchema.safeParse({ ...createSession(), step: "report" }).success,
    ).toBe(false);
    const session = { ...createSession(), ...sampleReport, step: "report" };
    expect(sessionSchema.safeParse(session).success).toBe(true);
    expect(
      sessionSchema.safeParse({
        ...session,
        question: { ...sampleReport.question, evidence_ids: ["fake.id"] },
      }).success,
    ).toBe(false);
  });
});
