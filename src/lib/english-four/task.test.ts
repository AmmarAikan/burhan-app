import { describe, it, expect } from "vitest";
import {
  createFour,
  lockReading,
  lockWriting,
  fourAttemptSchema,
  buildFourReport,
} from "./task";
import {
  submitListening,
  validateFourServer,
  listeningUpdate,
} from "./listening-server";
import {
  completedFour,
  listeningPrefix,
  initialMail,
  reasoning,
} from "../../../tests/english-four-fixture";
import { parsePayload, payloadComplete, cloudReport } from "../cloud/codec";
import { createAssessment } from "../assessment/attempt";
import { englishTask, emptyEmail } from "../english-task/task";
const id = "88888888-8888-4888-8888-888888888888",
  at = "2026-12-01T10:00:00.000Z";
describe("four skills state machine and evidence", () => {
  it("scores correct and incorrect reading separately and rejects missing/unknown answers", () => {
    const a = createFour(id, at);
    expect(() => lockReading(a, at)).toThrow();
    const locked = lockReading(
      {
        ...a,
        readingDraft: {
          order: "RW-2408",
          date: "December 3, 2026",
          followup: "Send payment details",
        },
      },
      at,
    );
    expect(locked.reading?.result.correct).toBe(1);
    expect(locked.phase).toBe("initial-writing");
    expect(() => lockReading(locked, at)).toThrow();
    expect(() =>
      lockReading(
        { ...a, readingDraft: { order: "RW-2048", date: "December 3, 2026", followup: "" } },
        at,
      ),
    ).toThrow();
  });
  it("rejects early future data, missing mail, stale checks and reordered stages", () => {
    const a = createFour(id, at);
    expect(() => submitListening(a, at)).toThrow();
    expect(
      fourAttemptSchema.safeParse({ ...a, phase: "speaking" }).success,
    ).toBe(false);
    expect(
      fourAttemptSchema.safeParse({
        ...a,
        listening: completedFour().listening,
      }).success,
    ).toBe(false);
    const locked = lockReading(
      {
        ...a,
        readingDraft: {
          order: "RW-2048",
          date: "December 3, 2026",
          followup: "Reply in the same email thread",
        },
      },
      at,
    );
    expect(() =>
      lockWriting(
        { ...locked, writing: { ...locked.writing, rationale: reasoning } },
        locked.writing.draft,
        at,
        at,
      ),
    ).toThrow(/Subject/);
    expect(() =>
      lockWriting(
        {
          ...locked,
          writing: {
            ...locked.writing,
            draft: initialMail,
            rationale: reasoning,
          },
        },
        locked.writing.draft,
        at,
        at,
      ),
    ).toThrow(/فحص/);
  });
  it("uses the server key for wrong listening answers and seals independent snapshots", () => {
    const a = listeningPrefix();
    const before = structuredClone(a.writing.artifacts[0]);
    const next = submitListening(
      {
        ...a,
        listeningDraft: {
          date: "December 3",
          wait: "Yes",
          refund: "No refund",
        },
      },
      "2026-12-01T10:04:00.000Z",
    );
    expect(next.listening?.result.correct).toBe(1);
    expect(next.listening?.update).toEqual(listeningUpdate);
    expect(next.writing.artifacts[0]).toEqual(before);
    expect(() => submitListening(next, at)).toThrow();
    const bad = structuredClone(next);
    bad.listening!.result = {
      ...bad.listening!.result,
      correct: 3,
      outcomes: [true, true, true],
    };
    expect(() => validateFourServer(bad)).toThrow();
    const transcript = structuredClone(next);
    transcript.listening!.update.transcript = "forged";
    expect(() => validateFourServer(transcript)).toThrow();
  });
  it("exports two emails, separate scores, differences and metadata without audio/links or automated grades", () => {
    const a = completedFour(),
      report = buildFourReport(a);
    expect(validateFourServer(a)).toEqual(a);
    expect(report.complete).toBe(true);
    expect(report.reading?.result.correct).toBe(3);
    expect(report.listening?.result.correct).toBe(3);
    expect(report.writing.artifacts).toHaveLength(2);
    expect(report.writing.differences.some((d) => d.file === "body")).toBe(
      true,
    );
    expect(report.humanReview.status).toBe("pending");
    expect(JSON.stringify(report)).not.toMatch(
      /base64|blob:|data:audio|audioUrl|publicUrl/,
    );
    expect(parsePayload("english-four-skills", a)).toEqual(a);
    expect(payloadComplete("english-four-skills", a)).toBe(true);
    expect(
      fourAttemptSchema.safeParse({
        ...a,
        speaking: { ...a.speaking, audioBase64: "secret" },
      }).success,
    ).toBe(false);
    expect(
      fourAttemptSchema.safeParse({
        ...a,
        speaking: { ...a.speaking, duration: 61 },
      }).success,
    ).toBe(false);
    const r = cloudReport({
      schemaVersion: 1,
      id: a.id,
      kind: "english-four-skills",
      ownerUid: "test-owner",
      revision: 1,
      createdAt: at,
      updatedAt: at,
      state: "complete",
      payloadJson: JSON.stringify(a),
    });
    expect(JSON.stringify(r)).not.toContain("test-owner");
  });
  it("keeps the legacy English kind and task version readable without migration", () => {
    const legacy = createAssessment(englishTask, emptyEmail, id, at);
    expect(parsePayload("english", legacy)).toEqual(legacy);
    expect(payloadComplete("english", legacy)).toBe(false);
    expect(() => parsePayload("english-four-skills", legacy)).toThrow();
    expect(() =>
      parsePayload("english-four-skills", {
        ...createFour(id, at),
        taskVersion: 999,
      }),
    ).toThrow();
  });
  it("does not include the listening transcript in pre-listening reports", () => {
    const a = listeningPrefix();
    expect(JSON.stringify(buildFourReport(a))).not.toContain(
      listeningUpdate.transcript,
    );
    const altered = structuredClone(completedFour());
    altered.writing.artifacts[0].checks[0].passed = false;
    expect(fourAttemptSchema.safeParse(altered).success).toBe(false);
    expect(() =>
      parsePayload("english-four-skills", { x: "x".repeat(190000) }),
    ).toThrow();
  });
});
