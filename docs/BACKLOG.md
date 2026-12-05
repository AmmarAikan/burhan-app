# BURHAN Backlog — explicit deferred work

Updated 2026-12-05. Batch13.1 is CLOSED — ACCEPTED SCOPE; all seven primary tracks issue real private completion certificates after eligibility verification. The owner accepted final Production results. Development is stopped; Batch14 NOT STARTED. Additional authorized budget USD 0. This backlog does not authorize execution.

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
| QA-CI-01 | Intermittent mobile Emulator initialization/local-player restoration | Earlier profile-region timeouts and the Batch13.1 main local-player restoration assertion passed after one identical failed-job-only retry. Exact cause is not proven; do not treat retry as a fix. Separate scope required; no new investigation authorized |
| B12-REVIEW | Batch12 product release | CLOSED — ACCEPTED SCOPE: final approval, PR#12, successful PR/main CI, READY Production and actual official-site/account/PDF acceptance. No new cloud save |

Current safe operating state: official account/save/report flows remain accepted, legacy/Preview non-excluded traffic intentionally retired, deletion off. No unresolved item above authorizes secrets, paid features, data writes, provider changes, deletion or new deployment.


Batch12 product limits retained for future scope: no employer organization/test-delivery/report-sharing platform, no new test tracks or unapproved launch dates. PDF/UA tagging/digital signatures and professional human assessment are not implemented. Existing Firebase CLI dependency audit findings are recorded in Batch12 evidence; broader dependency upgrades remain a separate reviewed maintenance change. None of these entries enables account deletion, live Alias Guard delivery or a new Production release.

## DEP-CLI-TAR-01 — development tool archive dependency

2026-12-03 release preflight: the existing audit's high-severity package is `tar@7.5.24`, a dev-only transitive dependency of `firebase-tools@15.37.0` and `node-gyp`. `npm explain tar` confirms both paths; no `node_modules/tar/` entry is present in the final Next server `.nft.json` traces. App/PDF code does not import it. The reviewed CI installs fixed lockfile dependencies and starts Auth/Firestore emulators; it does not process user-supplied tar archives or deploy through Firebase App Hosting. Native build/header tooling can still use tar, so this is a tooling/supply-chain maintenance risk, not a claim that installing dev dependencies is risk-free.

The advisory concerns archive extraction/path containment and related denial-of-service cases; see [GitHub advisory GHSA-mhqm-9wj8-w7r4](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4). No reachable production-request extraction path was identified in the reviewed build. Non-blocking for this approved Vercel release; retain all 16 audit findings for a focused Firebase CLI/node-gyp compatibility update and revalidation. Do not use `npm audit fix --force`, change the lockfile without review, or extract untrusted archives in build/test tooling. No dependency upgrade was performed for Batch12 release.

Batch12 closure: all accepted product features are released. Remaining limits are real-device Safari/iOS, PDF/UA tagging/digital signatures, a new live Gemini invocation, DEP-CLI-TAR-01 tooling maintenance, and the existing security deferrals above. The new4December request separately authorizes Batch13 local product work. Security activation remains deferred; Batch13 feature release was explicitly authorized separately.


## Certificate release status and retained follow-up

- CERT-01: RELEASED in Batch13: owner-approved b13-completion-1, one current primary task/track; classic marketing and legacy email excluded, verifiable historical attempts accepted. Production PR#14 accepted.
- CERT-02: CLOSED — RELEASED in 7/7 primary tracks through Batch13.1: server replay/proof, immutable owner-scoped transactions, name/date/ID snapshots and accepted Emulator/security/browser/live issuance/download evidence. No migration/Rules change.
- CERT-WEB: CLOSED — RELEASED AND LIVE-ACCEPTED in Batch13.1: isolated Chromium replay of both submissions at 360/960, retaining mandatory checks; real issuance, reload persistence and byte-identical PDF pair. See BATCH_13_1_CLOSURE.md.
- CERT-ENGLISH: CLOSED — RELEASED AND LIVE-ACCEPTED in Batch13.1: explicit consent, original-file chunks and actual isolated FFmpeg decode; live issuance/reload/PDF pair verified with synthetic data. Metadata alone cannot authorize issuance. No identity/pronunciation/CEFR claim or silent upload.
- CERT-DELETE: DEFERRED — cover certificates, verification receipts/sessions and per-account quota metadata in future deletion cleanup/recovery/retention tests before activation; deletion remains disabled.
- CERT-03: public verification only after privacy/consent review; no UID/email/answers/private report exposure.
- BRAND-01: obtain approved editable full/symbol vector masters. Current SVG assets wrap/mask the supplied raster; they are not original vectors.
- B13-RELEASE: CLOSED — PR#14, successful exact-head PR/main CI, READY Production and approved live certificate acceptance. See BATCH_13_CLOSURE.md.

Batch13.1 is closed; see [closure](BATCH_13_1_CLOSURE.md) and [checkpoint](../BATCH_13_1_RESUME.md). No Batch14 work is started. Do not repeat accepted tests or add improvements under this documentation request. Safari/iOS physical-device acceptance, PDF/UA, cryptographic PDF signatures, public certificate verification and external professional certification remain unimplemented/unverified.
