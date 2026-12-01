# Batch 7 SOC — resumed Preview verification

Date: 2026-12-01 (Asia/Riyadh). Branch `codex/batch7-soc-triage`; application commit `767a39f009bf65f79097113b7803f33c8bd7343e`; [PR #6](https://github.com/AmmarAikan/burhan-app/pull/6) remains open and unmerged. The working tree was clean on resumption; no application code has changed.

## Verified state

- GitHub Actions [Validate BURHAN, run 46529844019](https://github.com/AmmarAikan/burhan-app/actions/runs/46529844019): completed, success, application commit `767a39f`.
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
- `FIREBASE_PRIVATE_KEY` for the existing PR #4 Preview is Sensitive. Vercel returned metadata without its value; it cannot be copied through a read operation. No Production key was retrieved, and PR #4 configuration was not changed.
- Added exactly `burhan-app-git-codex-batch7-soc-triage-ammar-aikan.vercel.app` to Firebase Authorized Domains in `burhan-skills`. The operation changed only `authorizedDomains`, preserved every existing domain, and verified the exact resulting list. [Before/after domain reference](validation/batch7-soc/preview-authorized-domains.json).
- No rebuilt Preview is claimed until the seventh variable is supplied. Existing deployments retain their original configuration. A future push/rebuild will consume the branch settings, so complete the seventh value before treating such a deployment as cloud-ready.

## Pending acceptance and approvals

1. Supply the existing Preview private key directly in Vercel as Sensitive for this branch, without sending it in chat. Alternatively, obtain separate explicit approval to issue a new key for the **existing** Preview service account and store it Sensitive for this branch; no IAM role changes or new service account are needed. Neither option has been assumed authorized.
2. Identify an explicitly authorized Google test account. Do not use the user's personal account or create a new Firebase identity without separate authorization. The user completes Google authentication manually in the same MCP browser session.
3. After complete configuration, rebuild Preview, verify Google sign-in, consented synthetic SOC cloud save, reload, report JSON and restore on that test account. These are pending live acceptance; Emulator success is not evidence that these operations passed on live Preview.
4. Final separate user approval is required before merging PR #6 or deploying Production. A SOC practitioner content review is still recommended.

## Preserved boundaries

No IAM, Firestore rules, Production environment variables, Gemini variables, existing users, personal attempts or live cloud records were changed. No users were created, no account/attempt deletion was executed, no service-account key was created, and no Production deployment or merge was performed. PR #4 remains open and unchanged at `530f323caf40a16bbdbf9ad07280b7093d740719`; `main` remains `f159b06a0f70770472672b4efa0fd7f5a0143764`. No test servers or Emulators were restarted.
