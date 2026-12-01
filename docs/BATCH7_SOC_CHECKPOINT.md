# Batch 7 SOC — resumed Preview verification

Date: 2026-12-01 (Asia/Riyadh). Branch `codex/batch7-soc-triage`; application commit `767a39f009bf65f79097113b7803f33c8bd7343e`; [PR #6](https://github.com/AmmarAikan/burhan-app/pull/6) remains open and unmerged. The working tree was clean on resumption; no application code has changed.

## Verified state

- GitHub Actions [Validate BURHAN, run 46529844019](https://github.com/AmmarAikan/burhan-app/actions/runs/46529844019): completed, success, application commit `767a39f`. The documentation/evidence follow-up `92f50bcea2d94853e88db4170385785136b81cb4` also passed [run 46565649309](https://github.com/AmmarAikan/burhan-app/actions/runs/46565649309).
- Existing Vercel project `burhan-app`, deployment `dpl_DNyVczGE26jboSH19hX4jcP1dfyZ`: READY, Preview (`target: null`), application commit `767a39f`.
- [Immutable SOC Preview](https://burhan-i1a8pu48v-ammar-aikan.vercel.app/tracks/cyber/tasks/soc-triage). Vercel deployment protection remains enabled; the owner may need to authenticate. Temporary share access used for MCP is not included in this repository.
- [Branch SOC Preview](https://burhan-app-git-codex-batch7-soc-triage-ammar-aikan.vercel.app/tracks/cyber/tasks/soc-triage).

## Targeted browser checks on resumption

Native Playwright MCP launched Chrome and tested the original immutable Preview. A fresh synthetic guest SOC attempt opened 14 records; literal search for `192.0.2.44` returned four records; combined Windows Security / 4624 / WS-27 filters returned one. Event detail opened. Desktop 1440×1000 and Mobile 390×844 screenshots are preserved; Mobile had no horizontal overflow. No page exceptions or same-origin HTTP failures were observed during that measured smoke segment. This is a targeted smoke check, not a repeat of the complete suite.

- [Desktop Preview evidence](validation/batch7-soc/mcp-preview-resume-desktop.png)
- [Mobile Preview evidence](validation/batch7-soc/mcp-preview-resume-mobile.png)
- All four previous task routes returned HTTP 200 with their headings and start controls: marketing, web, English, data.
- `/demo` retained both sources and caption links. Both videos started muted browser playback without media errors: new 154.166667 seconds, legacy 64.7 seconds. This check did not repeat acoustic quality/subtitle synchronization review.
- Previously passing logic, full browser and Emulator suites were not rerun; application code is unchanged. Counts and scope remain in [the original verification report](BATCH7_SOC_VERIFICATION.md). Raw logs and additional screenshots are now tracked under `docs/validation/batch7-soc/`.

## Authorized Preview configuration progress

The resumed user request authorizes existing Firebase configuration for this branch only and its exact authorized domain, while forbidding IAM/rules/Production changes.

- Six existing Preview values were copied through the Vercel API into new variables scoped exclusively to `preview` + `codex/batch7-soc-triage`: four Web SDK variables, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`.
- Verified both project IDs equal `burhan-skills` and the runtime identity equals `burhan-preview-runtime@burhan-skills.iam.gserviceaccount.com`. No values were written into the repository.
- `FIREBASE_PRIVATE_KEY` for the existing PR #4 Preview is Sensitive. Vercel returned metadata without its value; it cannot be copied through a read operation. The user subsequently explicitly authorized issuing a new key for the existing Preview account, with no additional IAM permissions. A read-only permission probe confirmed key creation/deletion are already permitted.
- Created the authorized RSA-2048 key for `burhan-preview-runtime` and transferred it from process memory into the authenticated Vercel Secret form through a one-use loopback channel. The user completed Vercel login manually. No private-key value was printed, returned in tool results, saved to a file or included in screenshots; no browser credentials/cookies/session tokens were extracted. The one-use channel was closed after transfer and the secret references cleared.
- Vercel metadata confirms **seven** variables on `preview` + `codex/batch7-soc-triage`; `FIREBASE_PRIVATE_KEY` is `sensitive`. Every pre-existing environment variable retained its ID, scope and update timestamp, including Production, Gemini and PR #4. No Production key was retrieved.
- Non-secret key reference for future rotation/revocation: `projects/burhan-skills/serviceAccounts/burhan-preview-runtime@burhan-skills.iam.gserviceaccount.com/keys/d417ab3c91ff1881732d404d31ee9fd62965b124`. This credential remains active for the authorized SOC Preview; no key for another deployment was deleted or changed.
- Added exactly `burhan-app-git-codex-batch7-soc-triage-ammar-aikan.vercel.app` to Firebase Authorized Domains in `burhan-skills`. The operation changed only `authorizedDomains`, preserved every existing domain, and verified the exact resulting list. [Before/after domain reference](validation/batch7-soc/preview-authorized-domains.json).
- Configured rebuild for documentation commit `92f50bc`: `dpl_65Z4FKBaLV6GXg4phcyyua6Grs8n`, **READY**, [immutable SOC Preview](https://burhan-ji44ieo9w-ammar-aikan.vercel.app/tracks/cyber/tasks/soc-triage), explicit Vercel API `target: staging` (Preview, not Production). Native Playwright MCP opened the exact authorized branch alias, confirmed the Google sign-in button is visible and the missing-Firebase warning is absent. [Configured guest dashboard screenshot](validation/batch7-soc/mcp-preview-firebase-configured.png). A configured dashboard is not proof of successful cloud behavior.

## Live Google acceptance blocker

The user explicitly confirmed an existing separate Google test account and authorized one new synthetic SOC cloud attempt. Only then was the Google button clicked. Chrome failed to load `https://apis.google.com/js/api.js` with `ERR_CONNECTION_TIMED_OUT`, before opening a Google popup. The application displayed its existing generic sign-in failure message. A second diagnostic attempt remained waiting on the provider script; there was no successful popup or authentication. An independent PowerShell HEAD request to the same public script failed with `WebException` using a 15-second timeout. No browser protections, network settings, Firebase providers or API-key restrictions were altered to work around this failure.

The dashboard was reloaded to cancel the pending provider attempt and restore the idle sign-in UI. No Google account was used, no Firebase user was created, no test profile/attempt was written, and no cloud cleanup/deletion is required. No product code change is justified by this connectivity evidence. Sanitized [diagnostic reference](validation/batch7-soc/preview-google-connectivity.json) contains no credentials, account identifiers, request headers or session data.

## Pending acceptance and approvals

1. Restore ordinary connectivity to the Google provider script in the MCP browser, without disabling protections. Use the already authorized existing test account only; the user completes authentication manually after a popup actually opens. Do not use the user's personal account or create a new Firebase identity without separate authorization.
2. Verify Google sign-in, consented synthetic SOC cloud save, reload, report JSON and restore on that test account. These are **pending / blocked by provider-script connectivity**, not passed live acceptance; Emulator success is not evidence that these operations passed on live Preview. No additional IAM grant is needed or authorized.
3. Final separate user approval is required before merging PR #6 or deploying Production. A SOC practitioner content review is still recommended.

## Preserved boundaries

No IAM roles/policy bindings, Firestore rules, Production environment variables, Gemini variables, existing users, personal attempts or live cloud records were changed. No users were created, no account/attempt deletion was executed, and no Production deployment or merge was performed. The single new Preview service-account key was explicitly authorized separately. PR #4 remains open and unchanged at `530f323caf40a16bbdbf9ad07280b7093d740719`; `main` remains `f159b06a0f70770472672b4efa0fd7f5a0143764`. No test servers or Emulators were restarted. The one-use key-transfer listener is closed. A documentation-only follow-up push may trigger automatic CI/Preview builds; do not confuse those with repeated manual suites or completed live cloud acceptance.
