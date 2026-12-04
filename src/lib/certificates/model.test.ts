import { describe, it, expect } from "vitest";
import {
  makeDemoCertificate,
  demoCertificateSchema,
  certificateRecordSchema,
} from "./model";
describe("certificate demonstration boundary", () => {
  it("requires explicit demonstration identity and stable date/id on re-download", () => {
    const a = makeDemoCertificate(
      "اسم عربي English",
      "اللغة الإنجليزية المهنية",
    );
    expect(a).toEqual(makeDemoCertificate(a.displayName, a.trackName));
    expect(demoCertificateSchema.safeParse({ ...a, demo: false }).success).toBe(
      false,
    );
  });
  it("accepts long Arabic, English and mixed names without changing the account", () => {
    for (const name of [
      "عبدالله محمد عبدالرحمن أحمد سالم علي ".repeat(4),
      "Alexandra Elizabeth Morgan Smith",
      "عمار Ammar Aikan 2026",
    ]) {
      const c = makeDemoCertificate(name, "تحليل البيانات");
      expect(c.displayName).toBe(name.trim());
      expect(c.scope).toBe("task");
    }
  });
  it("rejects blank, excessive, bidi-control names and injected owner/eligibility claims", () => {
    for (const name of [" ", "ا".repeat(201), "اسم\u202eabc"]) {
      expect(() => makeDemoCertificate(name, "مسار")).toThrow();
    }
    const a = makeDemoCertificate("اسم", "مسار");
    for (const key of [
      "ownerUid",
      "progress",
      "eligible",
      "completionReferences",
    ]) {
      expect(
        demoCertificateSchema.safeParse({ ...a, [key]: "forged" }).success,
      ).toBe(false);
    }
  });
  it("does not confuse a demonstration payload with a future private server record", () => {
    expect(
      certificateRecordSchema.safeParse(makeDemoCertificate("اسم", "مسار"))
        .success,
    ).toBe(false);
  });
});
