import { describe, it, expect } from "vitest";
import {
  projectFixture,
  completedProject,
} from "../../../tests/project-fixture";
import {
  readProject,
  calculateProject,
  checkProject,
  emptyProject,
  scheduleProject,
  projectAttemptSchema,
  commitProject,
  buildProjectReport,
  projectTask,
} from "./task";
import { createAssessment } from "../assessment/attempt";
import { parsePayload, cloudReport } from "../cloud/codec";
describe("project planner deterministic accounting", () => {
  it("does not accept an all-milestone plan in place of actual delivery work", () => {
    const a = projectFixture(),
      p = readProject(a);
    p.tasks = p.tasks.map((t) => ({
      ...t,
      milestone: true,
      days: 0,
      hours: 0,
      fixedCost: 0,
    }));
    a.files.tasks = JSON.stringify(p.tasks);
    expect(
      checkProject(a, false).find((c) => c.id === "structure")?.passed,
    ).toBe(false);
    expect(checkProject(projectFixture(), false).every((c) => c.passed)).toBe(
      true,
    );
  });
  it("requires the core deliverables to precede one linked launch milestone", () => {
    const a = projectFixture(),
      p = readProject(a);
    p.tasks[5].dependencies = ["analysis"];
    a.files.tasks = JSON.stringify(p.tasks);
    expect(calculateProject(p, false).timing).toBe(true);
    expect(calculateProject(p, false).deliveryLinks).toBe(false);
    expect(checkProject(a, false).find((c) => c.id === "graph")?.passed).toBe(
      false,
    );
    p.tasks[5].dependencies = ["training"];
    expect(calculateProject(p, false).deliveryLinks).toBe(true);
  });
  it("starts empty and reconstructs exact first/revised budgets, duration and resources", () => {
    expect(checkProject(emptyProject, false).some((c) => !c.passed)).toBe(true);
    const first = calculateProject(readProject(projectFixture()), false),
      second = calculateProject(readProject(projectFixture(true)), true);
    expect([
      first.finish,
      first.totalCost,
      first.effortHours,
      first.conflicts.length,
    ]).toEqual([16, 5140, 84, 0]);
    expect([
      second.finish,
      second.totalCost,
      second.effortHours,
      second.conflicts.length,
    ]).toEqual([25, 4740, 76, 0]);
    expect(
      checkProject(projectFixture(true), true, projectFixture()).every(
        (c) => c.passed,
      ),
    ).toBe(true);
    expect(
      calculateProject(readProject(projectFixture()), true).baselineCompliant,
    ).toBe(false);
  });
  it("detects cycles, dangling references, dependency timing and resource half-open boundaries", () => {
    const p = readProject(projectFixture());
    p.tasks[0].dependencies = ["launch"];
    expect(calculateProject(p, false).cycle).toBe(true);
    expect(calculateProject(p, false).earliestFinish).toBeNull();
    const a = projectFixture();
    a.files.tasks = JSON.stringify(p.tasks);
    expect(() => scheduleProject(a, false)).toThrow();
    p.tasks[0].dependencies = ["missing"];
    expect(calculateProject(p, false).references).toBe(false);
    p.tasks[0].dependencies = [];
    p.tasks[6].start = 2;
    expect(calculateProject(p, false).conflicts.map((c) => c.day)).toEqual([
      2, 3,
    ]);
    p.tasks[6].start = 5;
    expect(calculateProject(p, false).conflicts).toEqual([]);
    p.tasks[3].start = 10;
    expect(calculateProject(p, false).timing).toBe(false);
    expect(calculateProject(readProject(projectFixture()), true).timing).toBe(
      false,
    );
  });
  it("schedules by dependencies and supplier gate, without pretending resource levelling", () => {
    const a = scheduleProject(projectFixture(true), true),
      p = readProject(a);
    expect(p.tasks[2].start).toBe(8);
    expect(calculateProject(p, true).finish).toBe(25);
    p.tasks.push({ ...p.tasks[2], id: "overlap", title: "عمل مواز" });
    expect(calculateProject(p, true).conflicts.length).toBe(12);
  });
  it("permits a reasoned unapproved deadline/budget proposal while exposing original variance", () => {
    const a = projectFixture();
    const p = readProject(a);
    p.tasks[5].start = 35;
    a.files.tasks = JSON.stringify(p.tasks);
    expect(checkProject(a, false).find((c) => c.id === "terms")?.passed).toBe(
      false,
    );
    a.files.terms = JSON.stringify({
      mode: "proposal",
      deadline: 35,
      budget: 20000,
      approvalNote:
        "أطلب موافقة الراعي على موعد جديد ولا أعتبر الطلب موافقة فعلية أو وعدًا نهائيًا.",
    });
    expect(checkProject(a, false).every((c) => c.passed)).toBe(true);
    const c = calculateProject(readProject(a), false);
    expect(c.proposalRequired).toBe(true);
    expect(c.baselineCompliant).toBe(false);
    expect(c.originalDeadlineVariance).toBe(5);
    a.files.terms = JSON.stringify({
      mode: "original",
      deadline: 35,
      budget: 20000,
      approvalNote: "",
    });
    expect(checkProject(a, false).find((c) => c.id === "terms")?.passed).toBe(
      false,
    );
  });
  it("freezes independent baselines, invalidates stale checks and rejects forged frozen data", () => {
    const complete = completedProject();
    expect(projectAttemptSchema.safeParse(complete).success).toBe(true);
    const before = JSON.stringify(complete.artifacts[0]);
    const bad = structuredClone(complete);
    bad.artifacts[1].artifact.files.resources = '{"pm":4}';
    expect(projectAttemptSchema.safeParse(bad).success).toBe(false);
    const forged = structuredClone(complete);
    forged.artifacts[0].checks[0].passed = false;
    expect(projectAttemptSchema.safeParse(forged).success).toBe(false);
    expect(JSON.stringify(complete.artifacts[0])).toBe(before);
    let a = createAssessment(
      projectTask,
      emptyProject,
      crypto.randomUUID(),
      "2026-12-02T00:00:00.000Z",
    );
    a = {
      ...a,
      draft: projectFixture(),
      rationale: projectFixture().files.explanation,
    };
    const old = structuredClone(a.draft);
    a.draft.files.assumptions += " تغير";
    expect(() =>
      commitProject(
        a,
        old,
        "2026-12-02T00:01:00.000Z",
        "2026-12-02T00:02:00.000Z",
      ),
    ).toThrow();
  });
  it("reports task/scope/risk differences and applies existing cloud size/schema limits", () => {
    const a = completedProject(),
      r = buildProjectReport(a);
    expect(r.reportChecks.reconstructable).toBe(true);
    expect(r.comparison?.tasks.removed).toEqual(["optional"]);
    expect(r.comparison?.cost).toEqual({ before: 5140, after: 4740 });
    expect(r.humanReview.status).toBe("required");
    expect(parsePayload("project", a)).toEqual(a);
    expect(() =>
      parsePayload("project", { ...a, extra: "x".repeat(180001) }),
    ).toThrow();
    const record = {
      schemaVersion: 1 as const,
      ownerUid: "synthetic",
      id: a.id,
      kind: "project" as const,
      revision: 1,
      createdAt: a.startedAt,
      updatedAt: "2026-12-02T00:05:00.000Z",
      state: "complete" as const,
      payloadJson: JSON.stringify(a),
    };
    expect(cloudReport(record)).toHaveProperty("report.plans", r.plans);
    const invalid = structuredClone(a);
    invalid.draft.files.tasks = '[{"id":"bad","days":-1}]';
    expect(projectAttemptSchema.safeParse(invalid).success).toBe(false);
  });
});
