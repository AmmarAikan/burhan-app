# BURHAN release and alias guard

2026-12-03. The only public site remains https://burhan-app-jade.vercel.app/.

## Implemented locally

`config/release-policy.json` defines the project/repository, three movable aliases, immutable fourth exception, fence contract and evidence freshness. `scripts/lib/release-guard.mjs` rejects missing/unsafe/stale evidence, wrong ownership, unsafe rollback, alias drift, deletion activity, unguarded auto-promotion and changed Host containment. Future reviewed SHAs are supported; the active release is not permanently pinned to 6137f9f. The immutable exception remains pinned to its own safe artifact.

`release-evidence.mjs` verifies evidence through an independently supplied read-only service adapter: owner approval, exact deployed fence/CI bytes and successful check+firebase jobs for the exact SHA. Candidate-provided safe=true is rejected. Source bytes and credentials are not included in returned proofs.

`controlled-release.mjs` defaults to dry-run. Its controller serializes local operations, refreshes the pre-check, gates promote/rollback/three-alias assignment, and verifies convergence. Partial failure stops; a fresh separately authorized guarded rollback is required. A process crash leaves the lock in place and fails closed until an operator checks it. The local lock is not a cross-machine or Vercel owner lock.

Run `npm run check:release`. Offline packet diagnostics: `node scripts/check-release.mjs --snapshot <packet.json>`. Packet contains snapshot/attestations/operation matching the exported schemas. The output is explicitly UNVERIFIED_INPUT and executionAuthorized=false; it cannot promote anything. Runtime validators are authoritative; `schemas/release-attestation.schema.json` is the exported JSON Schema for reviews/tools.

## Production activation boundary

This approval covers **local implementation and tests**, not installation of a live writer, deployment credentials or GitHub/Vercel delivery changes. The current Git integration is not automatically gated by these files. No live writer adapter, release workflow, new secret or effective vercel.json was installed. CI gets the new offline test step when this change is later approved and pushed. Do not claim enforced Production alias protection yet.

Before activating guarded delivery, review the concrete authenticated read/write adapter and owner-approval source; neither may be chosen by candidate JSON. Bind official metadata, exact source and CI to the human-reviewed release. Obtain the user's one final approval for the delivery configuration and execution. If a service cannot return deployed source or nonsecret runtime evidence, stop rather than manufacturing an attestation. Existing source/test acceptance is not silently converted into a current live attestation.

The approved design calls for one `burhan-release` CI concurrency group and disabling independent Git auto-promotion before controller activation. Proposed settings/workflow remain in the design document; no effective configuration change is included now. Bootstrap under an operator freeze so a merge cannot race an already active Git deployment. A rollback to an unfenced deployment is forbidden. Do not enable account deletion for this transition.

Stage an approved future build with `vercel deploy --prod --skip-domain`; validate READY identity and the guard, then promote only with final authorization and reconcile the three mutable aliases. Host-only WAF blocks new deployment URLs intentionally, but not Vercel control-plane build/promote APIs. Moving approved production aliases requires no new WAF exception. Preview browser acceptance requires a separately reviewed exception or local testing; never silently widen WAF to make a preview work.

## Manual operations and recovery

On Hobby, an owner can bypass any repository workflow from Dashboard or another CLI. Freeze manual promote/alias/Instant Rollback operations during releases. Apply the same candidate gate before an authorized manual change, then recheck the three aliases and immutable exception. Read-only drift detection is detection after exposure, not an owner-proof security boundary. No paid service is assumed. Fail closed if free quota is insufficient.

WAF rollback is independent: remove only `rule_retire_nonapproved_deployment_hosts_IV2qli` if it causes unintended official-site impact. Keep the v4 account rule and unrelated configuration. See `validation/batch11/finalization-2026-12-03/APPLICATION_AND_ROLLBACK.md`. Do not disable Firebase protections, alter deletion journals or downgrade code as a shortcut.

Account deletion, Google linking and live Journal acceptance are deferred to the separate security backlog. WAF is not sufficient authorization for destructive operations.
