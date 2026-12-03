# Batch 11 — account deletion integration and verification

> Current decision, 2026-12-03: account deletion is DEFERRED, not a completed live feature. Keep ACCOUNT_DELETION_ENABLED=false. Google linking, isolated live deletion, live Journal observation and user enablement move to docs/BACKLOG.md. The reviewed implementation below is historical/local evidence, not live deletion acceptance. Host-only containment is now active as WAF v6; see validation/batch11/finalization-2026-12-03/RESULT.md. No destructive operation is authorized by this document.

Latest read-only predeployment audit (2026-12-02): [deployment inventory and staged rollout decision](BATCH11_PREDEPLOY_SECURITY_AUDIT.md). It inventories 52 deployments / 14 aliases, identifies reachable unfenced writers and legacy deletion endpoints, and keeps the live pilot BLOCKED pending independently verified containment. This supplements the local acceptance below; it does not authorize a release or live operation.

Base: `b7c7d99138ef8a2210932d6c9c8a7cb815499392`. Branch: `codex/batch11-account-deletion-integration`.
Old PR #4 is preserved, not merged. Its selected deletion/UI/fence changes were applied to current main; current codecs, all nine serialized formats for seven tracks, listening validation and strict Firebase Admin token verification remain intact.

## Safety decisions

- Live deletion defaults OFF. No environment, rules or IAM change is authorized in this batch. Preview additionally requires an explicit single-UID server allowlist before any future pilot.
- DELETE requires exact written confirmation, literal consent, a verified/revocation-checked token, Google provider and auth_time within five minutes. Request-supplied target UIDs are rejected.
- Every profile/save/attempt-delete transaction reads the journal fence and checks the identity still exists. Batches delete only the verified owner's namespace, independent of attempt kind.
- Success requires absence of attempts, profile, Auth identity and journal. After Auth disappears, strict token verification cannot resume cleanup. Keep the fence; an authorized operator must verify the exact UID and journal operation, absence of identity/data, then finalize the minimal journal using the private recovery primitive. There is no public UID-based recovery endpoint.
- Browser storage, Speaking IndexedDB audio and downloaded JSON are not deleted automatically.

## Selective transfer and compatibility

Transferred/revised from PR #4: `firestore.rules`, account deletion route, deletion service, DeleteAccount UI, AuthProvider, dashboard and the narrow write-transaction changes in cloud/server. Copied the three named historical checkpoint/diagnosis/validation documents unchanged as historical evidence; their old token-fallback and live-test statements do not describe the new implementation.

Not imported: old Firebase Admin missing-user/JWT fallback, old dependency versions, old whole CI workflow, old codecs or browser files, synthetic signing/login helpers and live destructive harness. PR #4 is untouched. No main history was rewritten.

Current codec, report engines, English Listening validation, task engines and audio/video assets remain unchanged. Deletion enumerates the owner's entire attempts collection rather than switching on codec kind. The seven tracks use nine serialized kinds: project, uiux, web, english (legacy), english-four-skills, data, soc, marketing-adaptive and marketing-classic. Real Emulator API tests save/parse/reconstruct reports for each kind in two namespaces, delete only one namespace and compare the other profile and all records exactly. Opaque historical records are also erased without needing to decode them.

## Actual verification (2026-12-02)

- Foundation policy/codec: 6 passed; full Vitest: 122 passed, 16 files.
- Focused real Auth/Firestore Emulator API/rules: 16 passed. Covers missing/forged/expired/revoked/disabled credentials; password/custom provider rejection; old/future auth_time policy; exact phrase and consent; target UID injection; default-off kill switch; all nine formats; 20-record batches with max-size records; protected writes; Firestore/Auth/cleanup outages; operator dry-run/finalize; wrong UID/operation/surviving-data rejection; concurrent final requests and a delayed authorized write.
- Emulator browser: 4 passed on Desktop and iPhone 13 Chromium. Explicit cancellation resets confirmation, failed reauthentication sends no DELETE, offline requests and lost final responses show no false success, pending deletion resumes, localStorage and Speaking IndexedDB survive deletion/reload.
- Playwright MCP: Desktop 1440×1000 and Mobile viewport 390×844 inspected, cancellation and real Emulator batch completion verified, localStorage/audio retained; zero page errors and no horizontal overflow. Six screenshots contain only synthetic local accounts. Expected profile 409 responses during a pending fence were observed.
- The first popup-dependent browser attempt failed because `apis.google.com/js/api.js` was unreachable in Chrome and curl (12s connection timeout; DNS resolved). No app/network/protection change was made for that outage. The replacement browser acceptance uses the official Auth Emulator SDK `signInWithCredential` with fake Google IdP data, then an explicitly seeded interrupted operation. It tests the production resume UI and real Emulator APIs, **not successful Google popup reauthentication**. Separate deterministic loader-failure fixtures prove no DELETE occurs on reauth failure. Real popup account-selection/cancellation remains unverified here.
- TypeScript, Lint and optimized Build pass. Dependency production audit: zero vulnerabilities; secret scan passes. Six production-build browser checks pass (Desktop/Mobile guest account API protection, old video, new narrated video/captions/seeking). Media manifests/digests pass. The seven task entrypoints, catalog, demo and dashboard each returned 200 on Preview with zero page errors.

## Preview and retained evidence

PR: <https://github.com/AmmarAikan/burhan-app/pull/10>. Code/test checkpoint `207f7ade24106a7225bc52b6d19b2ef59c9c4d3d` Preview is READY at <https://burhan-bi0kv37td-ammar-aikan.vercel.app/dashboard>. The branch Preview has no Firebase configuration and explicitly presents guest mode. No keys, auth domains or environment settings were changed to enable it. Account UI/deletion acceptance is on the local real Emulators; no claim of authenticated deletion on hosted Preview is made. Anonymous deletion status returns 401.

Screenshots under `validation/batch11/`: Desktop/Mobile confirmation, interrupted operation and completion, plus guest Preview. They contain only synthetic `example.test` local accounts. The JSON evidence receipt records exact local/Preview outcomes. CI for the code/test checkpoint is tracked separately from this documentation-only update; see final delivery for latest head/check status. No successful old tests were deliberately rerun locally except shared policy/codec checks affected by integration; the full mandatory CI workflow still runs on GitHub.

The additional official-popup CI case initially failed its 10s cancellation assertion. Source inspection of installed Firebase Auth `PopupOperation.pollUserCancellation` established a 2–10s closure poll plus an intentional 8s auth-event grace interval. The fixture now waits for the actual Emulator account picker before closing and allows 20s specifically for that SDK cancellation path; no application delay or Google protection was changed. Its final CI result is required before claiming popup acceptance.

## Live read-only audit

Only `burhan-skills` was inspected through the existing operator session. No token, private key, real-user payload, cookie or password was exported. No identity, rule, role, binding or environment setting was changed.

- Published `(default)` Firestore release: `projects/burhan-skills/rulesets/bb7801c2-13f0-4900-a053-313f5e36253b`; source SHA-256 `de4b30e9b136b8a86406a1eac544da63f2f8f2df54573252eb89331ec8dbb376`. It matches this integration's rules exactly after newline normalization. Current main differs only in adding the journal condition to the owner-read predicate. Direct writes remain denied in both versions. **No live rule deployment is needed for the state observed today**; recheck before any future rollout.
- Preview and Production runtime service accounts each have existing `roles/datastore.user` and `roles/firebaseauth.viewer` project bindings. No deletion or signing role binding was present. Both service-account IAM policies had no extra bindings. Inherited organization/folder policies were not independently enumerated; this is not a complete effective-IAM certification.
- Existing custom role `burhanAccountIdentityDeletion` contains only `firebaseauth.users.delete`, with zero project bindings. `burhanSyntheticTestSigner` contains only `iam.serviceAccounts.signBlob`, with zero project bindings. Neither was changed.
- The exact historical synthetic UID referenced in the local Phase 2 state still exists, enabled, with no linked provider, profile, attempts or deletion journal. No replacement identity was created. `accountDeletions` is empty (zero unknown or pending jobs, no further page).
- The raw read-only evidence and exact synthetic UID are retained locally under `.codex/tmp/burhan-batch11/live-readonly.json`; credentials are not in that report. The immutable old-patch risk assessment is retained separately in managed Codex Security storage (recommendation revise; validated JSON), not confused with acceptance of this new integration.

## Remaining limits

No live deletion, live Google reauthentication, live deletion IAM propagation or cross-service live failure was tested. Emulator credentials cannot prove real Google OAuth or IAM enforcement. The strict API intentionally returns 401 after the Auth identity disappears, even if a previous successful response was lost. A residual journal needs the separately approved operator recovery procedure; an Auth deletion cannot be rolled back by Git. Do not call this a Production-approved feature.

Shared Firebase means a new fenced Preview alone is insufficient for a safe destructive pilot: older Production/retained deployments use Admin SDK and may still write without reading the fence. Before live deletion, independently inventory and protect those writers (approved compatible rollout with deletion OFF, or an approved verified account-API block). Firestore read rules alone cannot solve that cross-version write race. The runbook makes this a blocking live-test prerequisite; no block or rollout was applied here.
