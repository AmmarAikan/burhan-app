import { describe, expect, it } from "vitest";
import {
  attemptSchema,
  buildEvidenceReport,
  createAssessment,
  diffLines,
  sourceSchema,
  submitArtifact,
  type Artifact,
} from "./attempt";
import { starterArtifact, webAttemptSchema, webTask } from "../web-task/task";

const id = "11111111-1111-4111-8111-111111111111";
const at = "2026-11-29T10:00:00.000Z";
const reason =
  "أصلحت الحقول والتسميات وفحصت التخطيط والتحقق في المقاسين المطلوبين.";
const checks = (revised = false, passed = true) =>
  webTask.evaluationRules
    .filter((r) => revised || !("revisedOnly" in r))
    .map((r) => ({
      id: r.id,
      label: r.label,
      passed,
      detail: "نتيجة مزيفة معلنة لاختبار انتقالات الحالة فقط.",
    }));
function first() {
  const attempt = {
    ...createAssessment(webTask, starterArtifact, id, at),
    rationale: reason,
  };
  return submitArtifact(attempt, webTask, checks(), attempt.draft, at, at);
}
describe("دورة المحاولة والأدلة المشتركة", () => {
  it("تبدأ بإصدار وهوية مهمة ثابتين دون مستجد قبل التسليم", () => {
    const attempt = createAssessment(webTask, starterArtifact, id, at);
    expect(webAttemptSchema.safeParse(attempt).success).toBe(true);
    expect(attempt.attemptHistory.map((e) => e.type)).toEqual(["started"]);
    expect(buildEvidenceReport(attempt, webTask).unexpectedEvent).toBeNull();
  });
  it("يثبت نسخة مستقلة ويظهر المستجد بعد تثبيتها فقط", () => {
    const attempt = first();
    const changed = structuredClone(attempt);
    changed.draft.files.html = "<form>نسخة معدلة</form>";
    expect(attempt.artifacts[0].artifact.files.html).toBe(
      starterArtifact.files.html,
    );
    expect(changed.artifacts[0].artifact.files.html).toBe(
      starterArtifact.files.html,
    );
    expect(attempt.attemptHistory.map((e) => e.type)).toEqual([
      "started",
      "initial-submitted",
      "event-revealed",
    ]);
  });
  it("يرفض نتائج قديمة أو ناقصة أو من إصدار مختلف", () => {
    const attempt = {
      ...createAssessment(webTask, starterArtifact, id, at),
      rationale: reason,
    };
    const changed: Artifact = {
      ...starterArtifact,
      files: { ...starterArtifact.files, css: "form{}" },
    };
    expect(() =>
      submitArtifact(attempt, webTask, checks(), changed, at, at),
    ).toThrow();
    expect(() =>
      submitArtifact(
        attempt,
        webTask,
        checks().slice(1),
        attempt.draft,
        at,
        at,
      ),
    ).toThrow();
    expect(() =>
      submitArtifact(
        attempt,
        { ...webTask, taskVersion: 2 },
        checks(),
        attempt.draft,
        at,
        at,
      ),
    ).toThrow();
  });
  it("يحفظ الإخفاقات بصدق ويرفض تبريرًا قصيرًا", () => {
    const attempt = {
      ...createAssessment(webTask, starterArtifact, id, at),
      rationale: reason,
    };
    const saved = submitArtifact(
      attempt,
      webTask,
      checks(false, false),
      attempt.draft,
      at,
      at,
    );
    expect(saved.artifacts[0].checks.every((c) => !c.passed)).toBe(true);
    expect(() =>
      submitArtifact(
        { ...attempt, rationale: "قصير" },
        webTask,
        checks(),
        attempt.draft,
        at,
        at,
      ),
    ).toThrow();
  });
  it("يصدر تقرير النسختين والفروق ومراجع أدلة فعلية دون تسليم ثالث", () => {
    const attempt = first();
    attempt.draft = {
      ...attempt.draft,
      files: { ...attempt.draft.files, html: "<form>هاتف اختياري</form>" },
    };
    attempt.rationale = reason;
    const done = submitArtifact(
      attempt,
      webTask,
      checks(true),
      attempt.draft,
      at,
      at,
    );
    const report = buildEvidenceReport(done, webTask);
    expect(report.complete).toBe(true);
    expect(report.evidence).toHaveLength(16);
    expect(report.evidence[0].reference).toBe(`${id}:initial/safe-source`);
    expect(
      report.differences[0].lines.some(
        (l) => l.kind === "added" && l.text.includes("هاتف"),
      ),
    ).toBe(true);
    expect(() =>
      submitArtifact(done, webTask, checks(true), done.draft, at, at),
    ).toThrow();
  });
  it("يرفض التخزين بإصدار غير مدعوم أو ترتيب أو مراجع غير صالحة", () => {
    const attempt = first();
    expect(
      webAttemptSchema.safeParse({ ...attempt, taskVersion: 2 }).success,
    ).toBe(false);
    expect(
      webAttemptSchema.safeParse({ ...attempt, schemaVersion: 2 }).success,
    ).toBe(false);
    expect(
      attemptSchema.safeParse({ ...attempt, attemptHistory: [] }).success,
    ).toBe(false);
    const broken = structuredClone(attempt);
    broken.artifacts[0].id = "invented-reference";
    expect(webAttemptSchema.safeParse(broken).success).toBe(false);
    const missing = structuredClone(attempt);
    missing.artifacts[0].checks.pop();
    expect(webAttemptSchema.safeParse(missing).success).toBe(false);
    const badEvent = structuredClone(attempt);
    badEvent.attemptHistory[2].reference = "invented-event";
    expect(webAttemptSchema.safeParse(badEvent).success).toBe(false);
  });
  it("يحد حجم الملفات ويقبل مسودة فارغة ليُظهر إخفاقها", () => {
    expect(sourceSchema.safeParse("x".repeat(10_001)).success).toBe(false);
    expect(sourceSchema.safeParse("\n".repeat(300)).success).toBe(false);
    const attempt = createAssessment(
      webTask,
      { kind: "html-css", files: { html: "", css: "" } },
      id,
      at,
    );
    expect(webAttemptSchema.safeParse(attempt).success).toBe(true);
  });
  it.each([
    ["", ""],
    ["a\nb\na", "a\na\nc"],
    ["a", "a\nb"],
    ["a\nb", "b"],
  ])("فروق الأسطر تعيد تركيب المصدرين: %s", (before, after) => {
    const lines = diffLines(before, after);
    expect(
      lines
        .filter((l) => l.kind !== "added")
        .map((l) => l.text)
        .join("\n"),
    ).toBe(before);
    expect(
      lines
        .filter((l) => l.kind !== "removed")
        .map((l) => l.text)
        .join("\n"),
    ).toBe(after);
  });
});
