# BURHAN Backlog — explicit deferred work

Updated 2026-12-03. Additional authorized budget USD 0. No execution authorized by this list.

Batch11 hardening is **CLOSED — ACCEPTED SCOPE** at merge `b6b86acf4c983043bae5b3b9f6d0d2db3602a456` (PR#11). Account deletion is **DEFERRED — NOT RELEASED**. Live Alias Guard activation is **DEFERRED — NOT ENFORCED IN DELIVERY**; successful local/CI tests do not change that status.

| ID | Work | Required gate / proof |
|---|---|---|
| SEC-DEL-01 | Link dedicated Google provider to existing synthetic deletion UID | Dedicated email/uniqueness, reviewed isolated bootstrap, explicit linking approval, manual Google choice, same UID; no replacement/merge/unlink |
| SEC-DEL-02 | Isolated live deletion pilot | Separate authorization; independently reviewed exact-UID server eligibility, limited permissions, recovery/stop plan; no broad enablement |
| SEC-DEL-03 | Observe Journal during real deletion | Separate live pilot evidence; existing source/Emulator review is complete but is not a live result |
| SEC-DEL-04 | Enable deletion for users | NOT READY; `ACCOUNT_DELETION_ENABLED=false` until independent security acceptance and explicit approval |
| SEC-EDGE-01 | Raw-wire dot/backslash and SNI/Host edge cases | Historical unauthenticated 302/Allowed is inconclusive; no credential export/bypass-secret creation. New Host-only deny removes account-path matching dependence but does not retroactively prove those raw requests. Defer remaining exact-wire proof |
| SEC-ALIAS-01 | Activate the locally tested guard in delivery | Review trusted live adapter, independent approvals, workflow lock and Git auto-promotion transition. No live adapter/settings activated; local tests do not enforce Dashboard behavior |
| SEC-ALIAS-02 | Manual owner actions and immutable-exception retirement policy | Owner can bypass repo scripts on Hobby; operational freeze/gate plus drift check; no claim of absolute free owner restriction |
| SEC-CROSS-01 | Writers in another project sharing Firebase | Present Host rule covers this Vercel project only; no universal cross-project guarantee or IAM/Rules review is inferred |
| QA-CI-01 | Intermittent mobile Auth Emulator login setup | Same profile-region timeout occurred on the initial PR/main CI attempts; failed Firebase jobs passed after one retry each. Exact cause is not proven; no fixture/timeout/application change was made. Investigate separately; do not treat retry as a permanent fix |
| B12-REVIEW | Batch12 local product implementation | Local acceptance passed; user review/final approval required before any commit/push/merge/deployment |

Current safe operating state: official account/save/report flows remain accepted, legacy/Preview non-excluded traffic intentionally retired, deletion off. No unresolved item above authorizes secrets, paid features, data writes, provider changes, deletion or new deployment.


Batch12 product limits retained for future scope: no employer organization/test-delivery/report-sharing platform, no new test tracks or unapproved launch dates. PDF/UA tagging/digital signatures and professional human assessment are not implemented. Existing Firebase CLI dependency audit findings are recorded in Batch12 evidence; broader dependency upgrades remain a separate reviewed maintenance change. None of these entries enables account deletion, live Alias Guard delivery or a new Production release.
