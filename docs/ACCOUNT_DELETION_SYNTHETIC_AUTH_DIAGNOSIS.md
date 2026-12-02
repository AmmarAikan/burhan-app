# PR #4: synthetic authentication harness diagnosis

Scope: diagnosis and local repair only, resumed from `fdcd31e`. No IAM grants, signing, token exchange, user creation, account deletion, rules deployment, merge or Production deployment were performed in this session.

## Cause and evidence limits

The local `live-deletion-once.cjs` stopped after HTTP 200 at `assert.equal(login.localId, uid)`. The [official accounts.signInWithCustomToken response](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/signInWithCustomToken) documents `kind`, `idToken`, `refreshToken`, `expiresIn`, and `isNewUser`; it does **not** promise `localId`. Requiring that field was a harness error, not evidence of an application deletion failure.

The original response body was deliberately not retained. Its exact runtime keys cannot be reconstructed from the saved error report, and no fresh exchange was authorized. The response contract and saved assertion location establish the faulty assumption; this session does not claim inspection or verification of an old live ID token.

## Repair

- `scripts/lib/synthetic-login.mjs` accepts the documented response without requiring `localId`.
- It verifies the returned ID token using Firebase Admin `auth.verifyIdToken(idToken, true)` before returning it to the harness. The verified `uid` and `sub` must equal the saved synthetic UID; audience/issuer must match `burhan-skills`, and the sign-in provider must be `custom`. An unverified JWT decode or a claimed response `localId` cannot establish identity. See [Firebase Admin token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
- The diagnostic summary contains only allowlisted field names, types and a count of unknown fields. It never includes values, unknown field names, tokens, token hashes, cookies, credentials, or raw SDK/API error details. Credentials are removed from the response object on success and failure; the unused refresh token is not retained.
- `isNewUser: true` is rejected. The expected UID must have the synthetic-test format, and the existing harness separately binds it to the exact locally saved UID. Missing state now prevents replacement-identity creation. A separate explicit invocation guard was added; that flag is not user authorization.
- The local harness was patched to import this repository helper. `scripts/patches/live-deletion-login.patch` records the exact integration and guards for review; the original harness remains preserved locally. No live harness entrypoint was executed. The old signing-expiry setting remains expired and must not be bypassed without fresh approval.

## Local verification

`node --test scripts/tests/synthetic-login.test.mjs`: **19 passed, zero failed**. Fixtures contain fake opaque strings only. An injected verifier checks the adapter's handling; these tests do not claim real Firebase signature verification or successful live deletion.

Coverage: success without `localId`; type-only diagnostics; a misleading `localId` with another verified UID; wrong subject, audience, issuer and provider; rejected/expired/revoked verification; unexpected new identity; missing optional default-false flag; malformed or non-200 responses; strict project/UID scope; removal of credentials from response objects and sanitized errors. The focused test command is `npm run test:synthetic-auth` and is included in PR CI.

Only focused tests, lint of the two changed JavaScript files, harness syntax and patch-integrity checks are relevant to this change. The application-wide Vitest, Playwright and Emulator suites were not rerun in this diagnosis session.

## Read-only live audit

Checked 2026-11-30 23:42 (+03), project `burhan-skills` only:

- Temporary role bindings: project **0**, Preview service account **0**, Production service account **0**. Project policy matches the recorded baseline after normalizing etag/version; unrelated pre-existing grants remain unchanged.
- `accountDeletions` aggregate count: **0**. No pending deletion journal was removed or changed.
- The exact previously created synthetic Auth identity exists and is enabled. Its profile and deletion journal are absent. Its UID remains in local `live-synthetic-state.json`; no new identity was created.
- Full safe audit: local `phase2/SYNTHETIC-DIAGNOSIS-READONLY.json`. Original stop reports and evidence remain intact.

## Required approval for the next live step

The smallest next step is **authentication-only** acceptance of this repair with the same saved synthetic UID. It requires fresh, separate approval to temporarily rebind the **existing** one-permission `burhanSyntheticTestSigner` role (`iam.serviceAccounts.signBlob`) to the current authorized Firebase CLI operator on the existing Preview service account only, for at most ten minutes; sign a short-lived custom token for that UID; immediately remove the binding; exchange the token in memory; record field types only; and verify the ID token's identity with Firebase Admin. Do not create a user, enable a provider, export a private key, read a personal browser session, change Production, or grant Runtime signing.

That authentication-only check does not require `firebaseauth.users.delete`. A later live deletion acceptance needs separate approval for the existing Preview-only delete binding and synthetic-data/deletion scope. Neither approval was requested or assumed in this diagnosis session. Stop here until instructed.
