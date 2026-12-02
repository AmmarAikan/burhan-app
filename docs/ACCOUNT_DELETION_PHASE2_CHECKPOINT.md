# PR #4 Phase 2 — safe checkpoint, 2026-11-30

Stopped at the user's request to preserve usage and prioritize safety. This is an incomplete acceptance checkpoint, not release approval.

## Source and browser instructions

- Branch: `codex/sixth-account-deletion`; tested application base: `258990513829c7b2b94ffcf155aa950afdd1a514`. PR #4 remains open and unmerged. No Production deployment was requested or performed.
- `AGENTS.md` appends `Autonomous Browser Testing and Verification`, preserving the Next.js and BURHAN release instructions.
- Native Playwright MCP tools were absent from this chat's tool discovery. The installed, cached Playwright MCP 0.0.86 server was connected using its actual MCP SDK client; it exposed 25 tools and launched isolated Chrome. This was a direct MCP connection, not native Codex tool exposure. No reinstall or browser protection change was made.

## Completed verification

- Local lint, type generation/TypeScript, 90 Vitest tests, production build, secret check and demo artifact check passed before the stop request.
- Latest Firebase Emulator run completed: **17 API/rules/deletion checks and 4 browser tests passed**, zero failures. Coverage includes ownership isolation, recent authentication, explicit consent, partial failure/recovery, concurrent writes, deleted-identity cleanup, and preservation of local attempts.
- Added a differential rules compatibility test and a fixture of the previously deployed rules. Active-owner reads and denial of guest/other-user access and client writes agree under both versions.
- In the same actual MCP browser session, the user completed real Google sign-in and saw the correct profile. Dashboard reads, reload, cloud report JSON download and restoration of an existing synthetic sample worked after the new rules deployment.
- MCP checks exercised home, tracks, the four task interfaces and their validation messages, plus video playback. Catalog viewports: Desktop 1440×1000, Tablet 820×1180, Mobile 390×844; no document horizontal overflow was detected. This is not full responsive acceptance of every account workflow.
- Deletion UI required the exact phrase and consent checkbox; cancellation worked. Final deletion was never clicked on the personal account. Screenshots exclude the account header or mask personal UI, including the confirmation region.
- Observed Google popup `window.closed` COOP warnings despite successful sign-in, plus existing browser warnings. Do not weaken browser security to silence these. Full final Console/Network acceptance remains incomplete.

## Live Firebase state at stop

- Only project `burhan-skills`, Firestore `(default)`, was used. The prior rules matched `main` without unexpected drift.
- Previous ruleset / rollback reference: `projects/burhan-skills/rulesets/42c3c178-31c9-4585-9579-c0a607b4395c`.
- Deployed ruleset: `projects/burhan-skills/rulesets/bb7801c2-13f0-4900-a053-313f5e36253b`, published 2026-11-30 04:53:56 UTC to `projects/burhan-skills/releases/cloud.firestore` after compatibility checks. These rules remain live and are shared with Production. There was no Production code deployment.
- Temporary role `burhanAccountIdentityDeletion` contains only `firebaseauth.users.delete`. Its Preview binding was removed and absence verified.
- Separately approved role `burhanSyntheticTestSigner` contains only `iam.serviceAccounts.signBlob`. Its operator binding on the Preview service account was removed and absence verified. No Runtime signing grant or private-key export was used. The original signing condition was not extended beyond 05:13 UTC.
- Both custom role definitions remain unbound. The project policy matches its recorded baseline after normalizing policy etag/version; unrelated pre-existing grants were preserved. Production Runtime retains its existing datastore/user-reader roles only.
- No Firebase Auth provider or Production/Gemini environment setting was changed in this test.

## Incomplete live synthetic deletion

Exactly one separate synthetic identity was created. The test harness reached custom-token exchange (HTTP 200), then failed its `localId` response assertion before calling any authenticated Preview account endpoint. The harness needs review; this does not establish deletion success or an application deletion defect. A signing propagation delay and a tool-session interruption were also encountered; temporary bindings were explicitly cleaned up afterwards.

Read-only verification at safe stop found:

- Test Auth identity **still exists**; total identities: three, including the two original identities.
- Test profile absent; test attempts: zero; deletion journal absent, therefore no deletion phase was entered and no protective journal was removed.
- Both original identities remain present. No real user's account or attempts were deleted.

The exact test UID, final read-only audit, script, rule rollback source, test logs and screenshots are preserved in a local `phase2` artifact directory beside this chat's visualization artifacts. `SAFE-STOP-STATE.json`, `live-synthetic-state.json` and `RESUME.md` identify the single UID. Do not create a second test identity or rerun a creation path blindly. Credentials, cookies and session exports are not committed.

## Resume boundary

Do not automatically restore temporary IAM, start tests, or perform cleanup. Read the local checkpoint and obtain the user's instruction to resume. Recheck Git/PR, IAM, current rules and the exact existing synthetic UID before proceeding. Review the custom-token response assertion without extracting the personal browser session. Any further temporary signing access needs a fresh bounded authorization because its approved window has ended. Reauthorize only the existing one-permission Preview delete grant if testing resumes; never grant Production deletion rights in this phase.

Outstanding: live synthetic save/delete and complete cleanup acceptance; live cross-user API deletion isolation; remaining MCP cloud-save/empty-state/full responsiveness checks; complete final Network/Console review; full application Playwright rerun and fresh Google-session check if the MCP session cannot be resumed. The Node tool timed out and reset its kernel, so continued browser-session usability is unverified. Gemini live-provider output was not tested; Preview fallback must not be reported as Gemini output. Rate Limiting and App Check remain out of scope.

CI and Vercel were green for `2589905`. The checkpoint commit will trigger fresh PR checks and a Preview build; those results must be read separately and must not inherit the previous commit's status. No merge or Production release is authorized.
