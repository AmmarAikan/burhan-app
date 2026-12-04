<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## BURHAN release policy

- The only official public BURHAN URL is https://burhan-app-jade.vercel.app/.
- Keep the existing AmmarAikan/burhan-app repository and Vercel burhan-app project. Do not create a second public app, project, or domain.
- Preview deployments are for testing. Approved tracks, accounts, Firebase persistence, reports, and future employer features belong to the same official site.
- Verify ownership isolation, secure saves, and deletion before releasing account changes. Distinguish Emulator, synthetic live identities, and actual Google OAuth evidence.
- Preserve existing Gemini variables when configuring Firebase. Use only Firebase project burhan-skills; never commit credentials.
- Prepare and verify the change and Production settings first, then obtain the user's final explicit approval before merging to main or deploying Production. Disclose any incomplete test and its impact before asking.
- After an approved release, verify the official URL and its account/report flows. Preview success alone is not Production acceptance.

## Batch 11 transition decisions (2026-12-03)

Current closure: **CLOSED — ACCEPTED SCOPE** after PR #11 merged at `b6b86acf4c983043bae5b3b9f6d0d2db3602a456`, successful PR/main CI and READY Production acceptance. Account deletion is **DEFERRED — NOT RELEASED**. Alias Guard is merged/tested but is not enforced in live delivery. Preserve SEC-EDGE-01, SEC-ALIAS-01/02, SEC-CROSS-01 and QA-CI-01. Post-deployment closure receipts/governance updates are local; no second application deployment is implied. Batch12 remains NOT STARTED until the user supplies requirements. See `docs/validation/batch11/release-closure-2026-12-03/RESULT.md`.

- Account deletion is explicitly deferred to a separate security phase, not accepted as a live feature. Keep ACCOUNT_DELETION_ENABLED=false; do not link providers or run live deletion/Journal tests without separate authorization. This deferral does not block unrelated feature preparation.
- Non-excluded old and Preview hosts are intentionally retired by Host-only WAF; the official URL remains the only public site. A future approved build may be promoted to the existing official aliases without expanding WAF exceptions. Do not silently unblock Preview.
- Alias Guard is implemented/tested locally; current delivery integration and owner Dashboard operations are not technically gated yet. Follow docs/RELEASE_RUNBOOK.md and retain that distinction in release claims.
- Final hardening closure requires the user's acceptance of the prepared local diff. Do not commit, push, merge or deploy before final approval. Batch 12 awaits user requirements; deletion work stays in docs/BACKLOG.md.
- Final approval was received for the reviewed Batch 11 package on 2026-12-03, including commit/push/PR and merge/deploy after successful CI and safe-artifact verification. Closure takes effect only after recorded Production acceptance; use the latest release-closure receipt. This approval does not activate live Alias Guard or authorize deletion.


## Batch12 release closure, 2026-12-03

The owner approved the exact 58-file package and commit/push/PR/merge/deployment. PR#12 merged at b133a4b7be76165661c5c3adafb6ce666f3203f6; PR/main check+firebase CI passed first attempt. The READY production artifact matched the approved tree. Official-site acceptance passed for all existing task routes, Desktop/Mobile, real PDF/JSON/media, milestone progress/local resume, and manual Google OAuth with the owner-confirmed approved test account. Four prior cloud attempts/revisions were unchanged; the known saved report opened and restored locally with no cloud save/delete.

Batch12 is CLOSED — ACCEPTED SCOPE. See docs/BATCH_12_CLOSURE.md and BATCH_12_RESUME.md. Closure-only documentation does not change application/fence bytes. Preserve all carried Batch11 local evidence and deferred security items. WAFv6 unchanged, ACCOUNT_DELETION_ENABLED=false, live Alias Guard NOT ENFORCED. Employer functions remain future vision; Safari/iOS and a new live Gemini invocation are not proven. No Batch13 is authorized. New changes/releases need their own scope and approval.


## Batch13 local scope, 2026-12-04

The user's new attached Pasted text authorizes local design-system/UI/refinement/certificate preparation and tests. It supersedes the older "No Batch13 authorized" transition sentence for local product work only. No commit/push/merge/deployment is authorized. Preserve Batch11 dirty files and Batch12 accepted evidence. Certificates are demonstration-only; no real issuer, live collection/Rules/IAM/env change, public verification or paid service. Use BATCH_13_RESUME.md and docs/validation/batch13 for the current checkpoint. ACCOUNT_DELETION_ENABLED=false; WAFv6/Preview exclusions/live Alias Guard/PR#4/security deferrals unchanged. No Batch14.

## Batch13 final certificate owner authorization, 2026-12-04

Latest owner attachment681bdc02-61cb-4a6d-a9ea-8540180e3b80 explicitly authorizes reviewed-file commit/push/PR/CI/merge/Production deployment, safe rollback and closure without another permission prompt. It supersedes prior release-approval waits for Batch13. Preserve all security fences; no IAM/WAF/Preview/paid-service/deletion changes. Only one live certificate test is authorized, and only after proving the previously approved test-account identity and an existing synthetic eligible attempt; otherwise retain read-only live acceptance and distinguish Emulator issuance.

The owner's final pasted certificate prompt and inline approved signature decisions supersede the initial demonstration-only limitation above for LOCAL implementation/testing. Real completion eligibility, atomic private issuance/history and PDF are authorized locally and in demo-burhan Emulators. Current policy covers five provable primary tracks; web layout and English speaking proof remain blocked per-track. Issued PDFs must omit demo/reference/discrediting disclaimers; only unissued previews are marked. Use the attached signature itself, process transparency/color without redrawing, publish only the derived institutional display asset. No raw signature source in the repo. No live certificate issuance, Git writes, release, live Rules/IAM/env changes, public verification or paid provider is authorized. Favicon is accepted; do not repeat its checks without a reason. All prior release/security boundaries remain. See docs/CERTIFICATES.md and BATCH_13_RESUME.md.
