# Batch13.1 — isolated completion verification

Owner authorized implementation and release on 2026-12-04, with USD0 additional budget. Batch14, WAFv6/IAM changes, Preview access and account deletion remain outside scope. Existing certificate records, track versions, PDF composition and original founder signature are unchanged.

## Eligibility and privacy

Policy `b13.1-completion-1` retains one current primary task per track, both original/revised submissions, required objective checks and chronology. English additionally replays the trusted Reading/Listening answers and writing validators. A valid 30–60s audio file proves only the required file submission, without speaker identity, pronunciation quality, language proficiency or CEFR claims. Certificates document platform completion without external accreditation.

Web runs the existing sanitizer and exact `runWebChecks` implementation in Chromium at360/960 for both artifacts. `scripts/prepare-web-verifier.mjs` regenerates its browser bundle on every build. HTML scripts/resources remain unsupported. VM networking is deny-all before candidate input, with browser request blocking and existing iframe CSP as additional layers.

English requires an explicit, unchecked-by-default consent and selection of the original file. No automatic local audio upload occurs. The original10MiB limit and MP3/M4A/WAV/WebM formats remain. Binary chunks are at most3MiB, within the ordinary Vercel request limit. Authenticated owner-scoped server sessions enforce exact index/size, one write lock, expiry, total file size and SHA256 against the saved attempt. FFprobe rejects video/non-audio streams; FFmpeg actually decodes bounded PCM and checks30–60s. File signatures must match the declared supported format. Metadata alone cannot qualify.

## Isolation and cleanup

The SDK uses the caller's Vercel OIDC authentication; caller credentials are never passed into the VM. Each verification uses one vCPU/2GiB, no exposed ports, no secrets, `persistent:false`, deny-all networking and a180s hard deadline. Candidate content is transferred only as files, never command arguments or environment variables. The trusted worker emits no candidate stdout/stderr, cleans temporary files in `finally`, and returns only a bounded pass/fail result. Server cleanup stops the VM on success/failure/abort. Hard expiry destroys an abandoned VM if a process/connection dies. Unconfirmed stop retains its concurrency lease until expiry plus a60s startup margin.

Only the clean tooling image is snapshotted. The initial remotely prepared image contains Chromium/Playwright-core1.65.1 and FFmpeg8.0.1, with no candidate content. A transaction-locked initialization creates one non-expiring clean tools-only snapshot before any candidate files are written. At most two bootstrap attempts are allowed; failure pauses safely. Verification sessions are never snapshotted. Snapshot availability and OIDC operation are part of live acceptance.

## Quotas, receipts and failure

Before VM creation, Firestore atomically reserves one account/platform job and concurrency lease. Limits:2/account/day,10/account/30-day window;10/platform/day,50/platform/30-day window; one active job/account and two/platform. Failed/abandoned jobs consume reservations. Each reserves its full180s worst case:50 jobs use at most2.5CPU-hours and about5GiB-hours, leaving headroom inside Hobby's5CPU-hours/420GB-hours/5000 creations/20GB transfer allowance. There are no public ports or decoded-media transfers. Provider429 sets a15-minute new-verification circuit pause. Local quota exhaustion pauses new jobs until the relevant window resets. History, ordinary tasks, existing receipts and issued certificates continue to work.

Receipts are API-only and bind owner, attempt ID, revision, SHA256, task kind, eligibility policy and verifier version. Matching receipts are reused before reserving quota. Issuance re-reads the receipt and original attempt transactionally; client flags cannot authorize a certificate. Issued records are returned before new proof checks, preserving their original name/ID/date and repeat downloads.

No raw audio is stored in Firestore, Blob, logs or snapshots. Code already explicitly saved as an attempt remains in its existing owner-scoped record; verification adds only metadata/receipts. Existing catch-all Rules deny direct receipt/session/budget access. No Rules/index/IAM change is needed. Future deletion activation must cover certificates plus verification receipts/control metadata; deletion remains disabled.

## Validation

Synthetic Hobby proof passed before implementation. The exact worker then passed12 real cloud cases: correct/overflow/unsafe web sources; actual decode of all four audio formats; short/long/corrupt/mismatched-format/wrong-hash rejection. Egress stayed blocked, candidate logs empty and temporary worker files removed; the nonpersistent VM was explicitly stopped. Auth/Firestore Emulator tests cover real certificate transactions for both new tracks, idempotency, isolation, strict ordered uploads, expiry, provider failure, proof binding, account/platform quotas and direct Rules denial. VM execution is mocked only in API integration tests; the separate cloud worker proof uses real Chromium/FFmpeg. Existing Chrome desktop/mobile consent tests passed with no pre-consent audio transfer. Exact-head CI and official-site acceptance must pass before closure.

Sources verified: [Sandbox pricing](https://vercel.com/docs/sandbox/pricing), [SDK](https://vercel.com/docs/sandbox/sdk/javascript), [request body limit](https://vercel.com/docs/errors/function_payload_too_large).
