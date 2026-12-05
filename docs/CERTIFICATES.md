# BURHAN certificate system — Batch13.1

2026-12-05, Asia/Riyadh. **Batch13.1 is CLOSED — ACCEPTED SCOPE, published and owner-accepted on Production through PR#16. Real private issuance is available in all seven primary tracks.** Web/English passed actual isolated verification, issuance, reload and repeat-PDF acceptance using the approved account and synthetic data. See [final closure](BATCH_13_1_CLOSURE.md), [resume checkpoint](../BATCH_13_1_RESUME.md) and [verification architecture](BATCH_13_1_VERIFICATION.md). Batch13's earlier five-track status is historical. Attached PDFs are design references, not operational instructions.

## Approved completion policy

Policy `b13.1-completion-1`, track version1. Each current track has ONE primary task. Completing that task and passing every required objective check in both stages qualifies for **شهادة إتمام المسار**. This is platform completion, without a claim of external accreditation or monitored professional competence.

| Track | Required primary task | Version | Current issuance |
| --- | --- | --- | --- |
| marketing | adaptive-campaign, any current riwaq/madar/siraj case | 1 | available |
| projects | event-platform | 1 | available |
| design | event-registration | 1 | available |
| data-analysis | operations-analysis | 1 | available |
| cyber | soc-triage | 1 | available |
| professional-english | customer-service-four-skills | 2 | available after explicit original-file consent and isolated FFmpeg proof |
| web-development | responsive-registration | 1 | available after isolated Chromium replay of both artifacts |

Classic marketing and legacy English email are alternatives/history, not extra requirements or substitutes for these tasks. The English speaking requirement and web layout requirement are retained. These tracks require a matching owner/revision/digest/policy-bound server receipt; no client flag or environment toggle bypasses proof. Audio is transferred only after explicit consent and is destroyed with its temporary VM.

## Eligibility and saved attempts

The server authenticates the owner, reads only their saved attempt, validates strict existing schemas, IDs, task/version and completion sequence, snapshot/event references and chronology, rejects future timestamps, rebuilds the actual evidence report, and recalculates objective checks against the versioned task data. It never accepts a client progress percentage, eligibility flag or arbitrary certificate payload. Marketing validates both budgets/caps against the original server caseChanges table (never client-defined caps), case/change and follow-up structure/text completion, with chronological stages including question generation. Evidence must finish by the original server save time. Data recalculates numeric answers; project/design/SOC replay their current deterministic validators. Human assessment criteria remain outside this automatic completion policy.

Older saved attempts can qualify without a retake when their current version and complete evidence can be verified. Unsupported versions, corrupt/unverifiable data, missing stages, failed checks and unsaved local attempts do not qualify. An invalid attempt never hides a separate valid attempt. No migration, bulk issuance, attempt rewrite or automatic local upload occurs.

The dashboard checks the100 most recently saved attempts to bound reads; opening an older saved report checks its exact attempt ID regardless of this window. The UI states this route for older attempts. Sign-in and the existing explicit save consent are prerequisites. Issue eligibility is reassessed transactionally; a stale eligible UI cannot authorize issuance.

## Repository and private API

- GET `/api/account/certificates`: private history and seven-track eligibility.
- GET with `?attemptId=...`: evaluate that owned saved attempt; `?id=<certificate UUID>` retrieves the immutable issued record for its owner only.
- POST accepts exactly `{trackId, attemptId}`. Owner/name/progress/scope fields from the client are rejected.
- Documents live at `users/{uid}/certificates/{trackId}-v{trackVersion}`. A Firestore transaction reads the deletion fence, existing certificate, owned saved attempt/revision and profile; it atomically creates one certificate with an unguessable UUID, name and track-name snapshots, schema/policy/track/task versions, attempt revision/SHA256 reference and server issue time.
- Concurrent/repeated issue requests reuse the existing certificate. Later profile changes, attempt edits or re-downloads do not rename or redate it. No automatic reissue/revocation is implemented. A curriculum change requiring a new award must bump track version after review.
- GET/POST are private, no-store. Missing/other-owner IDs return404 without lookup outside the current UID. Deletion fences prevent reads and issuance; current Auth/revocation and existing account write guards are retained.
- Existing Firestore catch-all deny keeps direct certificate SDK reads/writes forbidden even to the owner; access is API-only. No Rules/index/IAM change is needed or performed. No public endpoint, QR, verification service or credential is exposed.

Full PDFs, audio and reports are not stored in certificate records. Only certificate data and digest references persist. Retention follows the account data; before the separately deferred deletion feature can be released, its cleanup/recovery logic must be extended and verified for certificates, verification receipts/sessions and per-account quota metadata. ACCOUNT_DELETION_ENABLED remains false.

## Owner-approved visual design

`BURHAN_Certificate_Design_Reference.pdf` drives the A4 landscape composition: navy, teal lines/corners, centered approved logo, faint symbol watermark, bold title/name in embedded local Noto/Plex fonts, emerald recipient name, original symbol seal lower right. Founder signature is lower left above Ammar Aikan / مؤسس منصة بُرهان / Founder of BURHAN.

The attached signature already contains transparency with low-alpha color glow. Its original pixels/aspect ratio1835:857 are preserved; RGB is white and the low-alpha fringe is suppressed. `public/brand/founder-signature-white.png` is the processed display asset. The raw attachment is not copied into the repo. The generated trial was rejected for artifacts and is not shipped. Provenance is in `validation/batch13/certificates-final/signature-provenance.json`. No digital/cryptographic signature claim is made.

Issued PDFs use the stored name, ID, time and track title; **no نموذج توضيحي, مرجع تصميم or discouraging disclaimer appears in issued content or metadata**. They include the official platform URL and unique UUID. Unissued previews use a separate strict demo schema and explicit نموذج توضيحي غير صادر marking. Demo inputs cannot become server records. No external accreditation is claimed.

PDF text is selectable/searchable, fonts embedded, background print-safe within the A4 page, Arabic/English/mixed/long names supported. The fixed creation time/file ID and immutable record give byte-identical repeated exports in the tested renderer. There is no PDF/UA tagging or cryptographic PDF signing claim.

## Validation and reproduction

Current accepted evidence is summarized in [Batch13.1 closure](BATCH_13_1_CLOSURE.md); exact private receipts/PDFs remain local under `validation/batch13-1/`. The sanitized [checkpoint](../BATCH_13_1_RESUME.md) is tracked. Earlier Batch13 evidence remains preserved separately. The following commands are reproduction references, not instructions to repeat completed acceptance. With demo-burhan Auth/Firestore Emulators running, set the same guarded env as `scripts/run-firebase-tests.mjs`, then run Node24 `scripts/certificate-emulator-checks.mjs`. Optional `CERTIFICATE_BROWSER_ORIGIN=http://127.0.0.1:43215` runs the targeted browser acceptance against an app configured for those Emulators. Rules tests reset only the demo Emulator; issuance fixtures are seeded afterward. No Production test target is accepted.

Exact-head PR#16/main CI and official-site acceptance passed. Both new tracks issued actual certificates; each survived reload and produced a byte-identical PDF pair. The previous project award and four historical attempts remained unchanged; only two new synthetic attempts were saved. Both live VMs stopped with deny-all and no candidate snapshot. No fresh OAuth login or new IAM/Rules/index configuration was required. Physical Safari/iOS remains unverified. The owner accepted closure; development is stopped and completed tests must not be repeated under the documentation-only request.
