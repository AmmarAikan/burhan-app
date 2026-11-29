import { describe, expect, it } from "vitest";
import {
  createAssessment,
  submitArtifact,
  type Artifact,
} from "../assessment/attempt";
import {
  calculateOperations,
  parseNumeric,
  roundRate,
  scenarioRows,
  checkAnalysis,
  emptyData,
  dataTask,
  dataArtifactSchema,
  dataAttemptSchema,
  buildDataReport,
} from "./task";
import { analysisFiles, dataRationale } from "../../../tests/data-fixtures";
const at = "2026-11-29T14:00:00.000Z",
  id = "33333333-3333-4333-8333-333333333333";
const artifact = (revised = false): Artifact => ({
  kind: "operations-analysis",
  files: analysisFiles(revised),
});
function submitFirst() {
  const a = {
    ...createAssessment(dataTask, artifact(), id, at),
    rationale: dataRationale,
  };
  return submitArtifact(
    a,
    dataTask,
    checkAnalysis(a.draft, false),
    a.draft,
    at,
    at,
  );
}
describe("deterministic operations calculations", () => {
  it("calculates initial values and uses the weighted rate, not the simple average", () => {
    const result = calculateOperations(scenarioRows(false));
    expect(result.rows.map((r) => [r.net, r.rate])).toEqual([
      [114, 5],
      [182, 9],
      [76, 5],
    ]);
    expect(result.weightedRate).toBe(7);
    expect(result.priorityIds).toEqual(["central"]);
    expect(result.weightedRate).not.toBe(roundRate((5 + 9 + 5) / 3));
  });
  it("recalculates the corrected source and changes the priority", () => {
    const result = calculateOperations(scenarioRows(true));
    expect(result.rows.map((r) => [r.net, r.rate])).toEqual([
      [108, 10],
      [182, 9],
      [76, 5],
    ]);
    expect(result.weightedRate).toBe(8.5);
    expect(result.priorityIds).toEqual(["north"]);
  });
  it("rounds ratios deterministically to two decimal places", () => {
    expect(
      calculateOperations([{ id: "a", name: "A", orders: 7, returns: 3 }])
        .weightedRate,
    ).toBe(42.86);
    expect(roundRate(1.005)).toBe(1.01);
    expect(parseNumeric("٨٫٥٠")).toBe(8.5);
    expect(parseNumeric("۸.۵")).toBe(8.5);
    expect(parseNumeric(" 8.50 ")).toBe(8.5);
    expect(parseNumeric("000")).toBe(0);
  });
  it.each([
    "",
    " ",
    "-1",
    "NaN",
    "Infinity",
    "1e2",
    "5%",
    "1,000",
    "1٫2٫3",
    "8.501",
    ".5",
    "0x10",
    "١/٢",
  ])("rejects invalid input %s", (raw) => expect(parseNumeric(raw)).toBeNull());
  it("handles zero denominators, ties and invalid source rows", () => {
    const zero = calculateOperations([
      { id: "z", name: "Z", orders: 0, returns: 0 },
    ]);
    expect(zero.weightedRate).toBeNull();
    expect(zero.rows[0].rate).toBeNull();
    expect(zero.priorityIds).toEqual([]);
    expect(
      calculateOperations([
        { id: "a", name: "A", orders: 10, returns: 1 },
        { id: "b", name: "B", orders: 20, returns: 2 },
      ]).priorityIds,
    ).toEqual(["a", "b"]);
    for (const [orders, returns] of [
      [-1, 0],
      [1, 2],
      [NaN, 0],
      [Infinity, 0],
      [1, 0.5],
    ])
      expect(() =>
        calculateOperations([{ id: "a", name: "A", orders, returns }]),
      ).toThrow();
    expect(() => calculateOperations([])).toThrow();
    expect(() => roundRate(Infinity)).toThrow();
  });
});
describe("data attempt and evidence", () => {
  it("fails missing and wrong outputs and does not assess recommendation quality", () => {
    expect(checkAnalysis(emptyData, false).every((c) => !c.passed)).toBe(true);
    expect(checkAnalysis(artifact(), false).every((c) => c.passed)).toBe(true);
    const a = artifact();
    a.files.northNet = "-1";
    a.files.weightedRate = "6.33";
    a.files.priority = "north";
    a.files.recommendation = " ";
    expect(
      checkAnalysis(a, false)
        .filter((c) => !c.passed)
        .map((c) => c.id),
    ).toEqual(["north-net", "weighted-rate", "priority", "recommendation"]);
    a.files.recommendation = "x".repeat(40);
    expect(
      checkAnalysis(a, false).find((c) => c.id === "recommendation")?.passed,
    ).toBe(true);
    expect(
      buildDataReport(createAssessment(dataTask, a, id, at)).humanReview.status,
    ).toBe("required");
  });
  it("requires reanalysis after the event without exposing a future event in a new report", () => {
    const report = buildDataReport(
      createAssessment(dataTask, emptyData, id, at),
    );
    expect(report.unexpectedEvent).toBeNull();
    expect(report.sourceData).toEqual([]);
    expect(JSON.stringify(report)).not.toContain("كانت 12");
    expect(
      checkAnalysis(artifact(), true)
        .filter((c) => !c.passed)
        .map((c) => c.id),
    ).toEqual(["north-net", "north-rate", "weighted-rate", "priority"]);
    expect(checkAnalysis(artifact(true), true).every((c) => c.passed)).toBe(
      true,
    );
  });
  it("retains independent snapshots, history, source versions, priority change and replayable diffs in JSON", () => {
    const a = submitFirst();
    a.draft = artifact(true);
    a.rationale = dataRationale;
    const done = submitArtifact(
      a,
      dataTask,
      checkAnalysis(a.draft, true),
      a.draft,
      at,
      at,
    );
    const report = JSON.parse(JSON.stringify(buildDataReport(done)));
    expect(report.complete).toBe(true);
    expect(report.artifacts).toHaveLength(2);
    expect(report.evidence).toHaveLength(20);
    expect(report.sourceData[0].rows[0].returns).toBe(6);
    expect(report.sourceData[1].rows[0].returns).toBe(12);
    expect(report.priorityChange).toEqual({
      before: "central",
      after: "north",
      changed: true,
    });
    expect(
      report.reportChecks.every((c: { passed: boolean }) => c.passed),
    ).toBe(true);
    expect(report.attemptHistory.map((e: { type: string }) => e.type)).toEqual([
      "started",
      "initial-submitted",
      "event-revealed",
      "revised-submitted",
    ]);
    for (const { file, lines } of report.differences) {
      expect(
        lines
          .filter((l: { kind: string }) => l.kind !== "added")
          .map((l: { text: string }) => l.text)
          .join("\n"),
      ).toBe(analysisFiles()[file as keyof ReturnType<typeof analysisFiles>]);
      expect(
        lines
          .filter((l: { kind: string }) => l.kind !== "removed")
          .map((l: { text: string }) => l.text)
          .join("\n"),
      ).toBe(
        analysisFiles(true)[file as keyof ReturnType<typeof analysisFiles>],
      );
    }
    expect(dataAttemptSchema.parse(JSON.parse(JSON.stringify(done)))).toEqual(
      done,
    );
  });
  it("rejects tampered results, unsupported versions, extra fields and invalid event references", () => {
    const a = submitFirst();
    a.artifacts[0].checks[0].passed = false;
    expect(dataAttemptSchema.safeParse(a).success).toBe(false);
    expect(
      dataAttemptSchema.safeParse({ ...submitFirst(), taskVersion: 2 }).success,
    ).toBe(false);
    expect(
      dataAttemptSchema.safeParse({ ...submitFirst(), trackId: "english" })
        .success,
    ).toBe(false);
    const b = submitFirst();
    b.attemptHistory[2].reference = "wrong";
    expect(dataAttemptSchema.safeParse(b).success).toBe(false);
    expect(
      dataArtifactSchema.safeParse({
        ...artifact(),
        files: { ...analysisFiles(), unexpected: "x" },
      }).success,
    ).toBe(false);
    expect(
      dataArtifactSchema.safeParse({
        ...artifact(),
        files: { ...analysisFiles(), priority: "east" },
      }).success,
    ).toBe(false);
  });
  it("rejects overlong drafts and requires new checks after editing", () => {
    const a = artifact();
    a.files.recommendation = "x".repeat(2001);
    expect(dataArtifactSchema.safeParse(a).success).toBe(false);
    const b = submitFirst(),
      old = structuredClone(b.draft);
    b.draft.files.weightedRate = "8.5";
    b.rationale = dataRationale;
    expect(() =>
      submitArtifact(b, dataTask, checkAnalysis(old, true), old, at, at),
    ).toThrow();
    expect(b.artifacts[0].artifact.files.weightedRate).toBe("7");
  });
});
