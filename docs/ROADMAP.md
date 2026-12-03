# BURHAN Roadmap — current transition

Updated 2026-12-03. This is the current phase-status map; historical reports remain evidence of their own dates.

| Scope | Status | Acceptance |
|---|---|---|
| Batch 11 account/save/report/JSON/restore | Accepted previously | Reuse saved acceptance; no duplicate cloud save |
| Batch 11 legacy-host containment | Applied and verified on Production | Host-only Log v5 then Deny v6; 64/64 non-excluded hosts denied, four exclusions healthy; finalization evidence |
| Batch 11 Alias Guard | Implemented/tested locally; awaiting final review | Offline guard, evidence verifier and mocked controller; not installed as a live deployment gate |
| Batch 11 hardening scope closure | Awaiting final user acceptance | Review local diff and validation; no commit/push/merge/deploy authorized yet; distinguish deferred residual risks |
| Final release authorization, 2026-12-03 | Received; execution in progress | Commit/push/PR and safe merge/deploy after CI authorized; record CLOSED — ACCEPTED SCOPE only after Production acceptance |
| Account deletion | Deferred, NOT a completed feature | Flag remains false; no live deletion, Google linking or live Journal acceptance |
| Batch 12 features/improvements | Not started | Await explicit user requirements after transition approval |

No new feature scope is inferred. [Backlog](BACKLOG.md), [release controls](RELEASE_RUNBOOK.md) and [Batch 12 handoff](../BATCH_12_RESUME.md) define the next boundaries. User approval closes only the accepted hardening scope; it does not turn deferred deletion work into completed acceptance.
