import { describe, it, expect } from "vitest";
import { createAssessment, artifactSchema } from "../assessment/attempt";
import {
  buildSocReport,
  checkSoc,
  emptySoc,
  socAttemptSchema,
  socTask,
} from "./task";
import { filterEvents, initialEvents, visibleEvents } from "./scenario";
import {
  cloudReport,
  parsePayload,
  recordSchema,
  MAX_PAYLOAD_BYTES,
} from "../cloud/codec";
import { socCompleted, socWork } from "../../../tests/soc-fixtures";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LogExplorer } from "../../components/soc-task/log-explorer";
import { SocReport } from "../../components/soc-task/soc-report";
import {AuthProvider} from "../../components/account/auth-provider";

describe("SOC case and evidence lifecycle", () => {
  it("escapes untrusted raw log fields and report notes as literal text", () => {
    const payload = '<svg onload="window.socInjected=true">';
    const e = {
      ...initialEvents[0],
      summary: payload,
      fields: { untrusted: payload },
    };
    const html = renderToStaticMarkup(
      createElement(LogExplorer, {
        events: [e],
        selected: [],
        toggle: () => {},
      }),
    );
    expect(html).toContain("&lt;svg");
    expect(html).not.toContain("<svg onload");
    const report = renderToStaticMarkup(
      createElement(AuthProvider as ComponentType<{children?:ReactNode}>, null, createElement(SocReport, { attempt: socCompleted() })),
    );
    expect(report).toContain("&lt;img");
    expect(report).not.toContain('<img src="x"');
  });
  it("keeps late telemetry out of initial data and unfinished reports", () => {
    const a = createAssessment(
      socTask,
      emptySoc,
      crypto.randomUUID(),
      new Date().toISOString(),
    );
    expect(socAttemptSchema.safeParse(a).success).toBe(true);
    expect(initialEvents).toHaveLength(14);
    expect(visibleEvents(true)).toHaveLength(20);
    expect(JSON.stringify(buildSocReport(a))).not.toContain('"id":"NEW-003"');
    a.draft.files.evidence = "NEW-003";
    expect(socAttemptSchema.safeParse(a).success).toBe(false);
  });
  it("checks order, selected references, joint host/account evidence and completeness", () => {
    expect(checkSoc(emptySoc, false).some((c) => !c.passed)).toBe(true);
    const good = socWork();
    expect(checkSoc(good, false).every((c) => c.passed)).toBe(true);
    expect(checkSoc(socWork(true), true)).toHaveLength(12);
    const bad = structuredClone(good);
    bad.files.timeline = "EVT-005\nEVT-004\nEVT-001";
    bad.files.scope = JSON.stringify([
      {
        host: "BKP-02",
        account: "lab.noura",
        basis: "suspected",
        evidenceIds: ["EVT-004", "EVT-008"],
      },
    ]);
    bad.files.claims = JSON.stringify([
      {
        kind: "inference",
        text: "هذا استنتاج بلا مراجع مختارة كافية.",
        evidenceIds: ["EVT-012"],
      },
    ]);
    const checks = checkSoc(bad, false);
    for (const id of ["timeline-order", "scope", "claim-types", "claim-links"])
      expect(checks.find((c) => c.id === id)?.passed).toBe(false);
    bad.files.evidence = "EVT-001\nEVT-001\nEVT-999";
    expect(checkSoc(bad, false).find((c) => c.id === "evidence")?.passed).toBe(
      false,
    );
  });
  it("does not grade professional verdicts as mechanically right or wrong", () => {
    const a = socWork();
    a.files.primaryVerdict = "benign";
    a.files.severity = "critical";
    expect(checkSoc(a, false).every((c) => c.passed)).toBe(true);
  });
  it("preserves both snapshots, recomputes checks and exports differences and raw references", () => {
    const a = socCompleted(),
      r = buildSocReport(a);
    expect(r.complete).toBe(true);
    expect(r.investigations[0].files.severity).toBe("medium");
    expect(r.decisionChange?.severity.after).toBe("high");
    expect(r.decisionChange?.backup.after).toBe("benign");
    expect(r.decisionChange?.addedEvidence).toContain("NEW-003");
    expect(
      r.investigations[1].eventReferences.find((e) => e.id === "NEW-003")
        ?.record.type,
    ).toContain("4698");
    expect(r.reportChecks.every((c) => c.passed)).toBe(true);
    expect(r.humanReview.status).toBe("required");
    a.artifacts[0].checks[0].passed = false;
    expect(socAttemptSchema.safeParse(a).success).toBe(false);
  });
  it("rejects corrupt JSON, unknown fields, future references, oversized fields and unsupported versions", () => {
    const original = socCompleted();
    for (const mutate of [
      (a: typeof original) => {
        a.taskVersion = 999;
      },
      (a: typeof original) => {
        a.artifacts[0].artifact.files.evidence += "\nNEW-003";
      },
      (a: typeof original) => {
        a.draft.files.claims = "[] trailing";
      },
      (a: typeof original) => {
        a.draft.files.notes = "x".repeat(2001);
      },
      (a: typeof original) => {
        a.draft.files.injected = "<script>bad()</script>";
      },
      (a: typeof original) => {
        a.artifacts[0].artifact.files.timeline = "EVT-999";
      },
    ]) {
      const a = structuredClone(original);
      mutate(a);
      expect(socAttemptSchema.safeParse(a).success).toBe(false);
    }
    expect(
      artifactSchema.safeParse({
        kind: "bounded",
        files: Object.fromEntries(
          Array.from({ length: 21 }, (_, i) => [i.toString(), ""]),
        ),
      }).success,
    ).toBe(false);
  });
  it("searches literally and combines source/type/host/UTC filters without executing input", () => {
    const filters = {
      query: "",
      source: "",
      type: "",
      host: "",
      from: "",
      to: "",
    };
    expect(
      filterEvents(initialEvents, {
        ...filters,
        source: "Windows Security",
        host: "WS-27",
        type: "4624",
        from: "09:01",
        to: "09:02",
      }),
    ).toHaveLength(1);
    expect(
      filterEvents(initialEvents, {
        ...filters,
        query: "<script>alert(1)</script>",
      }),
    ).toEqual([]);
    expect(filterEvents(initialEvents, { ...filters, query: "[.*(" })).toEqual(
      [],
    );
    expect(
      filterEvents(initialEvents, { ...filters, from: "10:00", to: "09:00" }),
    ).toEqual([]);
  });
  it("roundtrips the existing cloud codec, report and size boundary without expanding owner fields", () => {
    const a = socCompleted(),
      payloadJson = JSON.stringify(a);
    expect(new TextEncoder().encode(payloadJson).length).toBeLessThan(
      MAX_PAYLOAD_BYTES,
    );
    expect(parsePayload("soc", a)).toEqual(a);
    expect(() =>
      parsePayload("soc", { ...a, extra: "x".repeat(MAX_PAYLOAD_BYTES) }),
    ).toThrow();
    const r = recordSchema.parse({
      schemaVersion: 1,
      ownerUid: "synthetic-owner",
      id: a.id,
      kind: "soc",
      revision: 1,
      createdAt: a.startedAt,
      updatedAt: a.startedAt,
      state: "complete",
      payloadJson,
    });
    expect(cloudReport(r)).toMatchObject({
      report: {
        complete: true,
        decisionChange: { backup: { after: "benign" } },
      },
    });
    expect(recordSchema.safeParse({ ...r, state: "in-progress" }).success).toBe(
      false,
    );
    expect(recordSchema.safeParse({ ...r, uid: "other-user" }).success).toBe(
      false,
    );
  });
});
