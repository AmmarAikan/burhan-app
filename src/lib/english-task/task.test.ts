import { describe, expect, it } from "vitest";
import {
  createAssessment,
  submitArtifact,
  type Artifact,
} from "../assessment/attempt";
import {
  buildEnglishReport,
  checkEmail,
  emptyEmail,
  englishArtifactSchema,
  englishAttemptSchema,
  englishTask,
  parseOptions,
} from "./task";
import { emailFiles, emailRationale } from "../../../tests/english-fixtures";
const at = "2026-11-29T12:00:00.000Z",
  id = "22222222-2222-4222-8222-222222222222";
const artifact = (revised = false): Artifact => ({
  kind: "professional-email",
  files: emailFiles(revised),
});
function submitFirst() {
  const a = {
    ...createAssessment(englishTask, artifact(), id, at),
    rationale: emailRationale,
  };
  return submitArtifact(
    a,
    englishTask,
    checkEmail(a.draft, false),
    a.draft,
    at,
    at,
  );
}
describe("مهمة الإنجليزية: بنية وقيم منظمة، دون حكم لغوي", () => {
  it("يفشل الحقول الفارغة ولا يصدر نتيجة لغوية", () => {
    const checks = checkEmail(emptyEmail, false);
    expect(checks.find((c) => c.id === "parts")?.passed).toBe(false);
    expect(checks.find((c) => c.id === "lengths")?.passed).toBe(false);
    expect(checks.filter((c) => c.passed)).toHaveLength(1);
  });
  it("يقبل البنية والقيم الصحيحة للنسخة الأولى", () =>
    expect(checkEmail(artifact(), false).every((c) => c.passed)).toBe(true));
  it("يفحص المرحلة المعدلة بقيمها الجديدة والاختيارين معًا", () => {
    const old = checkEmail(artifact(), true);
    expect(old.filter((c) => !c.passed).map((c) => c.id)).toEqual([
      "date",
      "resolution",
      "options",
    ]);
    expect(checkEmail(artifact(true), true).every((c) => c.passed)).toBe(true);
    const oneOption = artifact(true);
    oneOption.files.options = '["wait"]';
    expect(
      checkEmail(oneOption, true).find((c) => c.id === "options")?.passed,
    ).toBe(false);
  });
  it("لا يعتبر الكلمات المفتاحية أو صحة المعنى شرطًا ضمن الفحوص الموضوعية", () => {
    const nonsense = artifact();
    nonsense.files.body = "x".repeat(180);
    expect(checkEmail(nonsense, false).every((c) => c.passed)).toBe(true);
    const partial = buildEnglishReport(
      createAssessment(englishTask, nonsense, id, at),
    );
    expect(partial.linguisticReview.status).toBe("not-implemented");
    expect(partial.linguisticReview.notes).toEqual([]);
  });
  it("يرفض قيمًا منظمة خاطئة دون استنتاجها من نص الرسالة", () => {
    const a = artifact();
    a.files.orderId = "RW-9999";
    a.files.deliveryDate = "2026-12-02";
    a.files.resolution = "guaranteed-delivery";
    expect(
      checkEmail(a, false)
        .filter((c) => !c.passed)
        .map((c) => c.id),
    ).toEqual(["order", "date", "resolution"]);
  });
  it("يفحص حدود الطول والمسافات ويتحقق من حد التخزين", () => {
    const a = artifact();
    a.files.subject = " ".repeat(12);
    a.files.body = "x".repeat(119);
    expect(checkEmail(a, false).find((c) => c.id === "lengths")?.passed).toBe(
      false,
    );
    a.files.body = "x".repeat(2501);
    expect(englishArtifactSchema.safeParse(a).success).toBe(false);
    a.files.body = "\n".repeat(301);
    expect(englishArtifactSchema.safeParse(a).success).toBe(false);
  });
  it("يرفض الخيارات المكررة أو غير المعروفة وحقول المخرج الإضافية", () => {
    expect(parseOptions('["refund","refund"]')).toBeNull();
    expect(parseOptions('["discount"]')).toBeNull();
    expect(parseOptions("not-json")).toBeNull();
    const a = artifact();
    a.files.extra = "unknown";
    expect(englishArtifactSchema.safeParse(a).success).toBe(false);
  });
  it("لا يعرض المستجد أو فحوص اكتمال الأدلة قبل التسليم", () => {
    const report = buildEnglishReport(
      createAssessment(englishTask, emptyEmail, id, at),
    );
    expect(report.unexpectedEvent).toBeNull();
    expect(report.reportChecks.every((c) => !c.passed)).toBe(true);
    expect(buildEnglishReport(submitFirst()).unexpectedEvent?.id).toBe(
      englishTask.unexpectedEvent.id,
    );
  });
  it("يثبت الرسالتين والفروق القابلة لإعادة البناء ومراجع الأدلة", () => {
    const a = submitFirst();
    a.draft = artifact(true);
    a.rationale = emailRationale;
    const done = submitArtifact(
      a,
      englishTask,
      checkEmail(a.draft, true),
      a.draft,
      at,
      at,
    );
    const report = buildEnglishReport(done);
    expect(report.complete).toBe(true);
    expect(report.artifacts[0].artifact.files.body).toBe(emailFiles().body);
    expect(report.artifacts[1].artifact.files.body).toBe(emailFiles(true).body);
    expect(report.reportChecks.every((c) => c.passed)).toBe(true);
    expect(report.differences).toHaveLength(8);
    expect(report.evidence).toHaveLength(12);
    expect(report.evidence[0].reference).toBe(`${id}:initial/parts`);
  });
  it("يرفض نتائج مخزنة معدلة أو إصدارًا أو سجلًا لا يطابق المهمة", () => {
    const a = submitFirst();
    const broken = structuredClone(a);
    broken.artifacts[0].checks[0].passed = false;
    expect(englishAttemptSchema.safeParse(broken).success).toBe(false);
    expect(
      englishAttemptSchema.safeParse({ ...a, taskVersion: 2 }).success,
    ).toBe(false);
    expect(
      englishAttemptSchema.safeParse({ ...a, trackId: "web-development" })
        .success,
    ).toBe(false);
  });
  it("يبطل نتائج المصدر السابق مع بقاء النسخة الأولى مستقلة", () => {
    const a = submitFirst();
    const original = structuredClone(a.draft);
    a.draft.files.body += " New note.";
    a.rationale = emailRationale;
    expect(() =>
      submitArtifact(
        a,
        englishTask,
        checkEmail(original, true),
        original,
        at,
        at,
      ),
    ).toThrow();
    expect(a.artifacts[0].artifact.files.body).toBe(emailFiles().body);
  });
});
