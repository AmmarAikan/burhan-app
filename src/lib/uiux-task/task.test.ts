import { describe, it, expect } from "vitest";
import { createAssessment } from "../assessment/attempt";
import {
  uiuxTask,
  emptyUiux,
  uiuxAttemptSchema,
  checkUiux,
  commitDesign,
  readDesign,
  flowValid,
  buildUiuxReport,
} from "./task";
import {
  completedUiux,
  designFixture,
  uiuxFlow,
} from "../../../tests/uiux-fixture";
import { parsePayload, payloadComplete, cloudReport } from "../cloud/codec";
describe("UI/UX assessment", () => {
  it("starts with a truly empty canvas and hides the event until first commitment", () => {
    const a = createAssessment(
      uiuxTask,
      emptyUiux,
      crypto.randomUUID(),
      new Date().toISOString(),
    );
    expect(uiuxAttemptSchema.parse(a)).toEqual(a);
    expect(readDesign(a.draft).widgets).toEqual([]);
    expect(checkUiux(a.draft, false).some((c) => !c.passed)).toBe(true);
    const r = buildUiuxReport(a);
    expect(r.reportChecks.reconstructable).toBe(false);
    expect(r.unexpectedEvent).toBeNull();
    expect(r.sourceData.some((e) => e.id === "N1")).toBe(false);
    expect(() => commitDesign(a, a.draft, a.startedAt, a.startedAt)).toThrow();
  });
  it("validates graph branches, retry cycles, reachability, dangling links and dead ends", () => {
    expect(flowValid(uiuxFlow)).toBe(true);
    for (const change of [
      (f: typeof uiuxFlow) => {
        f[1].next = "missing";
      },
      (f: typeof uiuxFlow) => {
        f[0].kind = "step";
      },
      (f: typeof uiuxFlow) => {
        f[2].alternate = "form";
      },
      (f: typeof uiuxFlow) => {
        f[3].next = "retry";
      },
      (f: typeof uiuxFlow) => {
        f[4].id = "form";
      },
    ]) {
      const f = structuredClone(uiuxFlow);
      change(f);
      expect(flowValid(f)).toBe(false);
    }
  });
  it("locks independent versions and requires fresh checks and revised settings/evidence", () => {
    const complete = completedUiux();
    expect(complete.artifacts).toHaveLength(2);
    expect(readDesign(complete.artifacts[0].artifact).mobileColumns).toBe(2);
    expect(readDesign(complete.artifacts[1].artifact).mobileColumns).toBe(1);
    const initial = designFixture();
    const a = createAssessment(
      uiuxTask,
      initial,
      crypto.randomUUID(),
      "2026-12-01T09:00:00.000Z",
    );
    a.rationale = initial.files.explanation;
    const saved = commitDesign(
      a,
      initial,
      "2026-12-01T09:01:00.000Z",
      "2026-12-01T09:02:00.000Z",
    );
    expect(saved.artifacts[0].artifact).toEqual(initial);
    expect(saved.draft.files.explanation).toBe("");
    const padded = structuredClone(initial);
    padded.files.explanation = "  " + padded.files.explanation + "  ";
    const paddedAttempt = {
      ...a,
      draft: padded,
      rationale: padded.files.explanation,
    };
    expect(
      commitDesign(
        paddedAttempt,
        padded,
        "2026-12-01T09:01:00.000Z",
        "2026-12-01T09:02:00.000Z",
      ).artifacts[0].rationale,
    ).toBe(initial.files.explanation);
    const altered = structuredClone(initial);
    altered.files.explanation += " تغيير";
    expect(() =>
      commitDesign(
        { ...a, draft: altered, rationale: altered.files.explanation },
        initial,
        "2026-12-01T09:01:00.000Z",
        "2026-12-01T09:02:00.000Z",
      ),
    ).toThrow();
    expect(
      checkUiux(initial, true, initial)
        .filter((c) => !c.passed)
        .map((c) => c.id),
    ).toEqual(["mobile", "revision"]);
    expect(() =>
      commitDesign(
        complete,
        complete.draft,
        "2026-12-01T11:01:00.000Z",
        "2026-12-01T11:02:00.000Z",
      ),
    ).toThrow();
  });
  it("rejects forged checks, future references in first version, unknown properties and oversized data", () => {
    const a = completedUiux();
    const forged = structuredClone(a);
    forged.artifacts[0].checks[0].passed = false;
    expect(uiuxAttemptSchema.safeParse(forged).success).toBe(false);
    const d = designFixture(true);
    expect(checkUiux(d, false).find((c) => c.id === "evidence")?.passed).toBe(
      false,
    );
    expect(() => parsePayload("uiux", { ...a, extra: "x" })).toThrow();
    expect(() => parsePayload("uiux", { x: "x".repeat(180001) })).toThrow();
    const invalid = structuredClone(a);
    invalid.draft.files.wireframe =
      '[{"type":"iframe","src":"https://example.test"}]';
    expect(uiuxAttemptSchema.safeParse(invalid).success).toBe(false);
  });
  it("reconstructs both designs and exports evidence/diffs without automated design grades", () => {
    const a = completedUiux(),
      r = buildUiuxReport(a);
    expect(r.complete).toBe(true);
    expect(r.reportChecks).toEqual({
      independentVersions: true,
      reconstructable: true,
    });
    for (let i = 0; i < 2; i++)
      expect(r.designs[i].widgets).toEqual(
        readDesign(a.artifacts[i].artifact).widgets,
      );
    expect(r.designChanges?.flow.added).toEqual(["review"]);
    expect(r.designChanges?.widgets.edited).toContain("submit");
    expect(r.humanReview.status).toBe("required");
    expect(parsePayload("uiux", a)).toEqual(a);
    expect(payloadComplete("uiux", a)).toBe(true);
    const exported = cloudReport({
      schemaVersion: 1,
      ownerUid: "not-in-export",
      id: a.id,
      kind: "uiux",
      revision: 1,
      state: "complete",
      createdAt: a.startedAt,
      updatedAt: a.startedAt,
      payloadJson: JSON.stringify(a),
    });
    expect(JSON.stringify(exported)).not.toContain("not-in-export");
  });
});
