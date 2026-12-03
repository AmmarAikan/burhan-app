# Batch 11 finalization — acceptance and transition package

> Final authorization received 2026-12-03: the user explicitly approved the listed commit/push/PR, successful-CI-gated merge and Production acceptance. Release execution is authorized; no further approval cycle is required inside that scope. Actual merge/deployment/closure receipts are recorded separately under `../release-closure-2026-12-03/`. Screenshots remain local-only and are excluded from publication; text evidence and their integrity hashes are retained. Original approved manifests and resume paths were preserved locally before publication sanitization. Statements below describe the pre-release review checkpoint and are not live release receipts.

2026-12-03, Asia/Riyadh. Additional cost USD 0. **READY FOR FINAL REVIEW** for the local change package and accepted operational containment. Batch11 hardening closure awaits the user's final acceptance. Account deletion is DEFERRED, not delivered. Batch12 has not started.

## Applied Production containment

Live Hobby plan confirmed in Vercel UI. New rule `rule_retire_nonapproved_deployment_hosts_IV2qli` was inserted as Log (Firewall v5), then changed to Deny (v6). The old v4 account rule is preserved unchanged. Two custom rules are active/valid, no pending changes. No paid feature, Priority Project, subscription upgrade, bypass secret/link, Route condition or middleware was introduced.

New condition: **Host not in the exact four approved names -> Deny**, all HTTP methods and environments. It uses no fixed legacy-host inventory or account-path matcher. It applies to future non-excluded hosts belonging to this Vercel project. Guest pages/assets on retained old/Preview names are intentionally unavailable. This is the user-approved retirement, not a regression to be reopened.

| Inventory / scope | Verified result |
|---|---|
| Deployments / aliases | 54 / 14, 68 distinct names; complete returned inventory |
| Non-excluded hosts | 64/64 root GET responses403 on the intended hosts after normal browser SSO |
| New-rule attribution | CDN Details: action deny, custom rule_retire_nonapproved_deployment_hosts_IV2qli; request ID4dzjb-1796254065702-9c4e2741f64b matches captured x-vercel-id |
| Log phase | Old root200; new rule43 matches visible, Hobby and2 active custom rules; screenshot retained |
| Four exclusions | Each root200; three mutable aliases still mapped to approved Production; immutable fourth URL unchanged |
| Official site | dashboard200; approved UID/email visible; profile/attempts/deletion GET200; four attempts; deletion enabled=false |
| Stored synthetic report | Same existing attempt GET200 and report renders; JSON controls available; no cloud write or duplicate attempt |
| Public pages | tracks/demo200; no user-facing code changed |

The 64 root probes are acceptance of the new whole-host rule, not a repeat of the completed448 account-path cases. No raw twenty-probe replay, DELETE, provider link, cloud save, restore replay or OAuth popup cycle was performed. One dashboard evidence-capture call failed after its read because require was unavailable in the browser tool; the read-only smoke was rerun with corrected capture. One early report click did not yield recorded evidence; the captured GET and rendered report are the accepted result. No success is inferred from either incomplete capture.

Raw-wire dot/backslash/SNI-Host cases are not retrospectively declared proven. The new Host-only rule removes account-path normalization dependence; remaining exact-wire evidence is explicitly deferred. WAF is not a sufficient deletion safety boundary, and writers in other projects are outside this project's rule.

## Free cost and future releases

Hobby permits3 custom rules; current usage2. Log uses ordinary free-plan traffic quota; tests were bounded. Denied traffic does not incur CDN Requests/FDT per the official pricing page. Additional authorized/applied features cost USD0; this is feature/plan verification, not a newly exported invoice. No rate limiting/managed add-on/paid drain was enabled.

Vercel control-plane builds and promotions are not requests to these blocked application hostnames. Approved future releases can be promoted to the same three official aliases without adding a WAF exception. New deployment/Preview URLs intentionally remain blocked. An ordinary Preview browser smoke is therefore not available automatically; local tests or a separately reviewed exception are needed. No delivery configuration or automatic-promotion setting was changed by this task.

Rollback, if needed: remove ONLY the new rule by ID using rules.remove, preserving the account rule and unrelated config. Baseline v4 and precise triggers are in APPLICATION_AND_ROLLBACK.md. No rollback was necessary because the official site stayed healthy. Configuration versions increment on rollback; compare content, not the version label alone.

## Local Alias Guard implementation

Implemented: strict versioned policy and attestation schema; pure fail-closed decision kernel; independent evidence-verifier service interface; exact-source digest; offline diagnostic CLI; dry-run-by-default controller with local lock, fresh pre-check, guarded promotion/rollback, three-alias reconciliation and convergence check. The immutable fourth hostname is never treated as a mutable alias. Future approved SHAs pass; old unapproved targets fail.

**54 new offline tests passed**, including wrong ownership/SHA/source/CI, forged approval, stale/missing evidence, deletion activity, unsafe rollback, WAF/exclusion drift, concurrent changes, partial failures, lock release and zero-mutation dry-run. Targeted ESLint passed. The schema is exported from the runtime validator. No new dependency or application runtime route was added. CI has one new offline test step in the local diff; no remote CI run for this unpushed change is claimed.

Implementation boundary: no live writer/service authentication adapter or release workflow is installed, and Git auto-promotion is not disabled. The controller's mocked tests do not mean current deployments are automatically gated. Actual delivery activation remains SEC-ALIAS-01, with concrete prerequisites in docs/RELEASE_RUNBOOK.md. This follows the current approval for local implementation only. A Hobby owner can bypass repo controls from Dashboard; that limit is explicit, not resolved by a local lock. No permanent single-commit pin is imposed on the three active aliases.

No full application/Emulator/security matrix rerun was needed for Node-only tooling, CI test registration and documentation. Application code, dependencies, Rules/IAM/env and build configuration are unchanged. Required repository CI runs after an approved push; this is not yet merge/deployment acceptance of a new artifact.

## Deferred scope and closure boundary

Roadmap, Backlog, AGENTS, README, deletion status and Batch12 handoff now state: Google linking, live deletion, live Journal observation and user enablement are deferred to an independent authorized security phase. `ACCOUNT_DELETION_ENABLED=false` remains verified. Historical Journal/source/Emulator reviews remain complete within their scope and were not repeated. No live deletion acceptance exists.

Remaining risks are tracked as SEC-EDGE-01, SEC-ALIAS-01/02 and SEC-CROSS-01. They do not authorize additional security investigations automatically or start Batch12. The user's final acceptance may close the completed operational hardening/local-tooling scope while retaining these explicit backlog items. Until that acceptance, status is awaiting final approval; do not falsely mark all Batch11 deletion work complete.

## Single final approval package

Review the listed source/governance changes and sanitized evidence. Proposed next authorization: commit only the reviewed file set, push and create/update the final review PR, run required CI, then merge/deploy this exact reviewed scope only after CI succeeds and the operator rechecks alias safety/deletion=false. No PR#4 change, deletion, Google linking, WAF widening, live writer activation or delivery-setting changes are included. Any live delivery-guard activation needs its own concrete adapter/configuration diff; it is not hidden in this package.

No commit/push/merge/new application deployment has happened. The local base tree equals the Production merge tree6137f9f; application source still matches it. Preserve the historical untracked checkpoint folders; never use an indiscriminate git add . to include unrelated evidence. Batch12 remains waiting for requirements.

## Primary sources and evidence

- [Free WAF limits and request charging](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing)
- [WAF limits and rollback](https://vercel.com/docs/vercel-firewall/vercel-waf)
- [Staged production deployment](https://vercel.com/docs/cli/deploy)

See FIREWALL_BASELINE_V4.json, LOG_ACTIVE_V5.json, DENY_ACTIVE_V6.json, FINAL_ACTIVE.json, PREAPPLY_INVENTORY.json, EDGE_HOST_DENIALS.json, CDN_CORRELATION.json, OFFICIAL_POST_DENY.json, EXCLUSIONS_PUBLIC_SMOKE.json, STORED_REPORT_SMOKE.json, two screenshots, test TAP, LOCAL_VALIDATION.json and FILES_MANIFEST.json. File hashes establish local integrity; request IDs and Vercel UI establish the observed Edge decision.
