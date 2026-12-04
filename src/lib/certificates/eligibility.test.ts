import { it, expect } from "vitest";
import { verifyCompletion } from "./eligibility";
import { curriculum } from "./policy";
import {
  completedData,
  completedMarketing,
} from "../../../tests/certificate-fixtures";
import { completedProject } from "../../../tests/project-fixture";
import { completedUiux } from "../../../tests/uiux-fixture";
import { socCompleted } from "../../../tests/soc-fixtures";
const record = (kind: string, p: { id: string }) => ({
  schemaVersion: 1,
  ownerUid: "owner",
  id: p.id,
  kind,
  revision: 1,
  createdAt: "2026-12-03T00:00:00.000Z",
  updatedAt: "2026-12-03T00:00:00.000Z",
  state: "complete",
  payloadJson: JSON.stringify(p),
});
it("recomputes five primary tasks and explicitly blocks only unprovable tracks", () => {
  const fixtures = {
    data: completedData(),
    project: completedProject(),
    uiux: completedUiux(),
    soc: socCompleted(),
    "marketing-adaptive": completedMarketing(),
  };
  for (const p of curriculum) {
    if (p.kind === "web" || p.kind === "english-four-skills") {
      expect(() => verifyCompletion({}, "owner", p)).toThrow();
      continue;
    }
    const payload = fixtures[p.kind as keyof typeof fixtures];
    expect(verifyCompletion(record(p.kind, payload), "owner", p).id).toBe(
      payload.id,
    );
  }
});
it("rejects failed actual checks, forged progress, other owners, versions and incomplete evidence", () => {
  const p = curriculum.find((p) => p.kind === "data")!,
    good = record("data", completedData());
  expect(() =>
    verifyCompletion(
      record("data", completedData(undefined, true)),
      "owner",
      p,
    ),
  ).toThrow();
  expect(() =>
    verifyCompletion({ ...good, progress: 100 }, "owner", p),
  ).toThrow();
  expect(() => verifyCompletion(good, "other", p)).toThrow();
  for (const change of [
    { taskVersion: 99 },
    { artifacts: [] },
    { attemptHistory: [] },
  ]) {
    expect(() =>
      verifyCompletion(
        {
          ...good,
          payloadJson: JSON.stringify({
            ...JSON.parse(good.payloadJson),
            ...change,
          }),
        },
        "owner",
        p,
      ),
    ).toThrow();
  }
  const forged = JSON.parse(
    record("data", completedData(undefined, true)).payloadJson,
  );
  forged.artifacts[1].checks.forEach(
    (c: { passed: boolean }) => (c.passed = true),
  );
  const marketing = completedMarketing(),
    policy = curriculum.find((p) => p.kind === "marketing-adaptive")!;
  for (const change of [
    {
      ...marketing,
      change: {
        ...marketing.change!,
        data: { ...marketing.change!.data, cap: 101 },
      },
    },
    {
      ...marketing,
      question: {
        ...marketing.question!,
        generatedAt: "2026-12-02T00:00:00.000Z",
      },
    },
  ]) {
    expect(() =>
      verifyCompletion(record("marketing-adaptive", change), "owner", policy),
    ).toThrow();
  }
  expect(() =>
    verifyCompletion(
      { ...good, payloadJson: JSON.stringify(forged) },
      "owner",
      p,
    ),
  ).toThrow();
});
