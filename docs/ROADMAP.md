# BURHAN Roadmap — accepted state

Updated 2026-12-05, Asia/Riyadh. **Batch13.1 is CLOSED — ACCEPTED SCOPE. Development is stopped. Batch14 is NOT STARTED.** The owner accepted the final results and requested documentation publication only.

| Scope | Current status | Accepted outcome / boundary |
|---|---|---|
| Seven primary work-simulation tracks | Released | Marketing, web, professional English, data, SOC, UI/UX and projects |
| Real completion certificates | Released in 7/7 tracks | Server eligibility, owner-scoped immutable issuance/history and repeated PDF download; policy `b13.1-completion-1` |
| Web layout proof | Released and live-accepted | Existing original/revised 360/960 checks replayed inside isolated Chromium |
| English original-audio proof | Released and live-accepted | Explicit consent, original 10MiB/30–60s file, secure ordered chunks and actual isolated FFmpeg decode; no speaker/pronunciation/CEFR claim |
| Evidence reports, milestones and dashboard | Released | Versioned submissions, rationale, event/diffs, PDF/JSON and explicit account save/restore |
| Account deletion | DEFERRED — NOT RELEASED | `ACCOUNT_DELETION_ENABLED=false`; no linking/deletion activation |
| Live Alias Guard | DEFERRED — NOT ENFORCED | Offline guard/tests do not enforce current delivery or Dashboard actions |
| Employer organizations, test delivery and report sharing | Future vision — unavailable | Separate product/privacy/authorization scope required |
| Batch14 | NOT STARTED | No implementation, improvements or repeated acceptance work authorized |

## Accepted release history

| Batch | Closure | Evidence |
|---|---|---|
| 11 | Accepted hardening scope | [Backlog](BACKLOG.md) preserves WAFv6 and all deferred security items |
| 12 | Published and accepted | [Closure](BATCH_12_CLOSURE.md): product journey/dashboard/report improvements |
| 13 | Published and accepted | [Closure](BATCH_13_CLOSURE.md): design system/favicon and the first five certificate tracks; the two remaining gates were historical at this point |
| 13.1 | Published and accepted 2026-12-05 | [Closure](BATCH_13_1_CLOSURE.md): all seven certificate tracks and actual live issuance/download acceptance of web/English |

Application PR#16 merged at `066053735b6c594c17415cd052f3690c827cc110`. [PR CI](https://github.com/AmmarAikan/burhan-app/actions/runs/47351086871) and [main CI](https://github.com/AmmarAikan/burhan-app/actions/runs/47352991851) passed. Main's Firebase job needed one identical retry for an existing mobile local-player assertion; this remains a recorded stability limitation, not a claimed fix. The final two certificate PDF pairs were byte-identical and records survived reload.

WAFv6, IAM/Rules/index, Preview containment, disabled deletion and the original signature/awards remain unchanged. Four historical attempts remained revision1; two new synthetic attempts were added only for approved acceptance. No old attempt was overwritten, restored or deleted. Private evidence stays local, while [the sanitized resume checkpoint](../BATCH_13_1_RESUME.md) is tracked.

[Backlog](BACKLOG.md) lists future work without authorizing it. Documentation publication adds no application scope and does not restart completed tests.
