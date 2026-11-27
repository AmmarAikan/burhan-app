import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));
import { getInterviewQuestion } from "./gemini";
import { sampleReport } from "../report";
const input = { first: sampleReport.first, second: sampleReport.second };
const valid = {
  question:
    "عدّلت ميزانية التواصل الاجتماعي من 350 إلى 200 دولار؛ كيف ستقيس أثر هذا القرار؟",
  evidence_ids: ["change.social"],
  question_type: "evidence_request",
};
beforeEach(() => {
  generateContent.mockReset();
  vi.stubEnv("GEMINI_API_KEY", "synthetic-test-credential");
  vi.stubEnv("GEMINI_MODEL", "synthetic-test-model");
});
afterEach(() => vi.unstubAllEnvs());
describe("مزود Gemini — اختبارات أعطال بوحدات مزيفة معلنة", () => {
  it("يولد من الخادم ويتحقق من JSON والأدلة", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify(valid) });
    const result = await getInterviewQuestion(input);
    expect(result.source).toBe("gemini");
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(generateContent.mock.calls[0][0].config.responseMimeType).toBe(
      "application/json",
    );
    expect(generateContent.mock.calls[0][0].contents).not.toContain(
      "synthetic-test-credential",
    );
  });
  it("مفتاح غائب ينتج احتياطيًا ولا يتصل بالمزود", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await getInterviewQuestion(input)).reason).toBe(
      "missing_configuration",
    );
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("لا يفترض نموذجًا افتراضيًا عند غياب GEMINI_MODEL", async () => {
    vi.stubEnv("GEMINI_MODEL", "");
    expect((await getInterviewQuestion(input)).reason).toBe(
      "missing_configuration",
    );
    expect(generateContent).not.toHaveBeenCalled();
  });
  it.each([429, 500, 504])(
    "فشل مزود %s ينتج احتياطيًا دون إعادة محاولة",
    async (status) => {
      generateContent.mockRejectedValue(
        Object.assign(new Error("DO NOT DISCLOSE provider details"), {
          status,
        }),
      );
      const result = await getInterviewQuestion(input);
      expect(result.source).toBe("fallback");
      expect(result.reason).toBe("unavailable");
      expect(JSON.stringify(result)).not.toContain("DO NOT DISCLOSE");
      expect(generateContent).toHaveBeenCalledTimes(1);
    },
  );
  it.each([
    "not json",
    JSON.stringify({ ...valid, evidence_ids: ["invented.id"] }),
    JSON.stringify({
      ...valid,
      question: "كيف ستقيس أثر قرارات التسويق خلال الفترة القادمة؟",
    }),
    JSON.stringify({ ...valid, score: 95 }),
  ])("يرفض المخرجات غير الصالحة: %s", async (text) => {
    generateContent.mockResolvedValue({ text });
    const result = await getInterviewQuestion(input);
    expect(result.source).toBe("fallback");
  });
});
