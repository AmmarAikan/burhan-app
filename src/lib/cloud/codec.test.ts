import { describe, it, expect } from "vitest";
import { createAssessment } from "../assessment/attempt";
import { emptyData, dataTask } from "../data-task/task";
import { parsePayload, recordSchema, payloadComplete } from "./codec";
import { createSession } from "../session";
import { localCandidate } from "./local";
const id = "55555555-5555-4555-8555-555555555555",
  at = "2026-11-29T06:00:00.000Z";
describe("cloud adapters preserve local formats", () => {
  it("accepts a current assessment and rejects unsupported schemas and oversize payloads", () => {
    const payload = createAssessment(dataTask, emptyData, id, at);
    expect(parsePayload("data", payload)).toEqual(payload);
    expect(() =>
      parsePayload("data", { ...payload, taskVersion: 999 }),
    ).toThrow();
    expect(() => parsePayload("data", { large: "x".repeat(190000) })).toThrow();
    expect(payloadComplete("data", payload)).toBe(false);
  });
  it("checks cloud metadata against the payload and prevents extra trust claims", () => {
    const row = {
      schemaVersion: 1,
      ownerUid: "owner",
      id,
      kind: "data",
      revision: 1,
      createdAt: at,
      updatedAt: at,
      state: "in-progress",
      payloadJson: JSON.stringify(
        createAssessment(dataTask, emptyData, id, at),
      ),
    };
    expect(recordSchema.safeParse(row).success).toBe(true);
    expect(recordSchema.safeParse({ ...row, state: "complete" }).success).toBe(
      false,
    );
    expect(recordSchema.safeParse({ ...row, certified: true }).success).toBe(
      false,
    );
    expect(recordSchema.safeParse({ ...row, id: "wrong" }).success).toBe(false);
  });
  it("keeps classic v1 intact and derives an idempotent independent snapshot ID", async () => {
    const raw = JSON.stringify(createSession()),
      storage = { getItem: () => raw };
    const a = await localCandidate("marketing-classic", storage),
      b = await localCandidate("marketing-classic", storage);
    expect(a?.id).toBe(b?.id);
    expect(a?.id).toMatch(/^classic-[a-f0-9]{64}$/);
    expect(a?.payload).toEqual(createSession());
    await expect(
      localCandidate("data", { getItem: () => '{"schemaVersion":999}' }),
    ).rejects.toThrow();
  });
});
