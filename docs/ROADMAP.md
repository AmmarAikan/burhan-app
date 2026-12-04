# BURHAN Roadmap — current transition

Updated 2026-12-04. This is the current phase-status map; historical reports remain evidence of their own dates.

| Scope | Status | Acceptance |
|---|---|---|
| Batch 11 account/save/report/JSON/restore | Accepted previously | Reuse saved acceptance; no duplicate cloud save |
| Batch 11 legacy-host containment | Applied and verified on Production | Host-only Log v5 then Deny v6; 64/64 non-excluded hosts denied, four exclusions healthy; finalization evidence |
| Batch 11 Alias Guard | Merged/tested; live activation deferred | Offline guard, evidence verifier and mocked controller; not enforced in current delivery |
| Batch 11 hardening scope closure | CLOSED — ACCEPTED SCOPE | PR#11 merged, PR/main CI successful, Production READY at b6b86ac; account/report acceptance passed |
| Final release authorization, 2026-12-03 | Executed within approved scope | No new runtime/Firebase/WAF configuration change; post-deployment receipts and closure documentation retained locally |
| Account deletion | DEFERRED — NOT RELEASED | Flag remains false; no live deletion, Google linking or live Journal acceptance |
| Batch 12 product/journey/dashboard/PDF | CLOSED — ACCEPTED SCOPE; published | PR#12 merged at b133a4b; PR/main CI passed; READY Production and official-site/Google account acceptance succeeded. See BATCH_12_CLOSURE.md |

No new feature scope is inferred. [Backlog](BACKLOG.md), [release controls](RELEASE_RUNBOOK.md) and [Batch 12 handoff](../BATCH_12_RESUME.md) define the next boundaries. Closure covers only accepted hardening; deferred deletion is not completed acceptance. CI had one failed-job-only Firebase retry per run after a mobile Emulator setup timeout; both final runs passed and QA-CI-01 retains the stability issue.

Batch12 closure preserves all Batch11 deferrals. Desktop/Mobile public acceptance covered22 page/viewport cases; four approved-account cloud attempts remained unchanged, and no cloud save/delete occurred. Employer tools remain informational future vision. The later explicit autonomous authorization released Batch13; see the current closure below.

| Batch13 design system/UI/real completion certificates | CLOSED — ACCEPTED SCOPE; published | PR#14 merged at 886a4c09731139f554c606e5a26eea1178fd14f2; PR/main CI passed; READY Production,38 route/viewport checks, one approved real certificate and stable repeat PDF. Five supported tracks; web layout and English audio proof blocked per-track. See BATCH_13_CLOSURE.md |

Batch14 is NOT STARTED. Preserve WAFv6, disabled deletion, deferred live Alias Guard and all security/tooling backlog items. Closure governance changes do not add application scope.

| Batch13.1 seven-track completion | Implemented; owner-approved release gate | Isolated Chromium/FFmpeg, consented bounded audio uploads, owner-bound reusable receipts, free-Hobby quotas and fail-closed cleanup. See BATCH_13_1_VERIFICATION.md and the release checkpoint for exact CI/Production acceptance. No Batch14. |
