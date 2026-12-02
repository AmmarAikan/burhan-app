# Approved Host-only containment execution

2026-12-03. User approval: finalization and transition, zero additional USD. Do not change billing, deployment protection, Firebase, environment or application deployments.

Preserve the v4 account rule unchanged. Insert a second rule `retire-nonapproved-deployment-hosts` with one Host not-in condition, using exactly the four verified current exclusions, first Log then Deny after confirming a guest-page match and official-site health. No Route/method/environment/persistent/bypass conditions. This uses two of the three free Hobby custom rules; no middleware or paid feature is introduced. Log traffic has ordinary usage; use only bounded probes.

Recheck official dashboard/session and deletion=false with read-only requests. Verify guest-path denial on all non-excluded names: this is a new rule/scope, not repetition of the prior account-path matrix. Correlate representative x-vercel-id with the new rule's Vercel CDN decision. Any SSO redirect alone is not denial evidence. No credentials are exported; normal authorized browser SSO only. Do not create cloud attempts or send write/delete requests.

Rollback trigger: official host unexpectedly denied, broken existing authenticated reads, wrong exclusions, invalid rule, unexpected feature cost or rule interaction. Immediately remove ONLY the new rule by its assigned ID (`rules.remove`), preserving the preexisting v4 account rule and all unrelated config. Re-read active config and official health; configuration version increments on rollback, so compare contents instead of requiring version4. Baseline is FIREWALL_BASELINE_V4.json. Never disable the firewall or restore the original empty v2 baseline.

Future builds/deployments via Vercel control plane remain available. New non-excluded deployment URLs are intentionally blocked; promote an approved hardened candidate to the three existing mutable production aliases through the guarded release procedure. No WAF exception update is required for that promotion. A new Preview UI is intentionally unavailable under this approved containment scope; an exception requires separate review. This task does not deploy or change alias targets.
