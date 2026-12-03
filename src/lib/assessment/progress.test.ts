import { describe, expect, it } from "vitest";
import { createAssessment, submitArtifact } from "./attempt";
import { journeyProgress } from "./progress";
import { dataTask, emptyData, checkAnalysis } from "../data-task/task";
import { createFour } from "../english-four/task";
import { createSession } from "../session";
import { makePdfModel } from "./pdf-model";
const id = "11111111-1111-4111-8111-111111111111";
const at = "2026-12-03T00:00:00.000Z";
describe("evidence-based journey semantics", () => {
  it("preserves artifact strings that happen to equal metadata translation keys", () => {
    const model = makePdfModel(
      {
        complete: false,
        draft: { kind: "html-css", files: { css: "body", html: "required" } },
      },
      "burhan-web-draft.json",
    );
    const rows = model.sections.flatMap((s) => s.rows);
    expect(rows.find((r) => r.label.endsWith("/ css"))?.value).toBe("body");
    expect(rows.find((r) => r.label.endsWith("/ html"))?.value).toBe(
      "required",
    );
  });
  it("does not invent a classic/sample attempt ID from the export filename", () => {
    const model = makePdfModel(
      { complete: false },
      "burhan-marketing-sample.json",
    );
    const summary = model.sections[0].rows;
    expect(summary.some((r) => r.label === "معرّف المحاولة")).toBe(false);
    expect(summary.some((r) => r.label.includes("مرجع التصدير"))).toBe(true);
  });
  it("does not award progress for starting, drafting, checking or opening a report", () => {
    let a = createAssessment(dataTask, emptyData, id, at);
    expect(journeyProgress("data", a).percent).toBe(0);
    a = {
      ...a,
      rationale: "تبرير صالح لتوثيق هذا القرار دون ادعاء صحة المخرجات.",
    };
    const checks = checkAnalysis(a.draft, false);
    expect(checks.some((c) => !c.passed)).toBe(true);
    expect(journeyProgress("data", a).percent).toBe(0);
    a = submitArtifact(a, dataTask, checks, a.draft, at, at);
    expect(journeyProgress("data", a).percent).toBe(50);
    a = {
      ...a,
      rationale: "تبرير مراجعة القرار بعد المستجد في البيانات المعروضة.",
    };
    a = submitArtifact(
      a,
      dataTask,
      checkAnalysis(a.draft, true),
      a.draft,
      at,
      at,
    );
    expect(journeyProgress("data", a).percent).toBe(100);
    expect(a.artifacts.flatMap((s) => s.checks).some((c) => !c.passed)).toBe(
      true,
    );
  });
  it("uses the actual five required phases of four-skills and no credit for reading the page", () => {
    expect(
      journeyProgress("english-four-skills", createFour(id, at)),
    ).toMatchObject({ total: 5, completed: 0, percent: 0 });
    expect(journeyProgress("english-four-skills", null).complete).toBe(false);
  });
  it("does not equate classic brief navigation with a submitted decision", () => {
    const s = createSession();
    expect(
      journeyProgress("marketing-classic", { ...s, step: "initial" }).percent,
    ).toBe(0);
    expect(journeyProgress("marketing-classic", s).percent).toBe(0);
  });
  it("marks a partial PDF honestly and preserves long Unicode content while excluding account metadata", () => {
    const text = "دليل عربي وEnglish ".repeat(1000);
    const model = makePdfModel(
      {
        complete: false,
        attemptId: id,
        ownerUid: "PRIVATE_UID",
        email: "private@example.test",
        draft: { files: { notes: text } },
        humanReview: { status: "required" },
      },
      "burhan-data-test.json",
    );
    expect(model.complete).toBe(false);
    expect(JSON.stringify(model)).toContain(text);
    expect(JSON.stringify(model)).not.toContain("PRIVATE_UID");
    expect(JSON.stringify(model)).not.toContain("private@example.test");
  });
});
