# Batch 10 — project management checkpoint

Branch `codex/batch10-project-management` starts from verified clean `main` at `fc6a175111cc4435342cf5302ac1a2c67f6cf7af`. No Firebase/IAM/rules/live settings changed. No changes to PR #4, previous six engines or demo media. No merge/Production release is authorized.

## Foundation (WIP, not release acceptance)

- Route `/tracks/projects/tasks/event-platform`: Arabic RTL planning of a fictional event platform, six delivery phases, sponsor deadline day 30, budget 18000 USD, bounded team rates/capacities and supplier release day 2.
- Editable task/responsibility/dependency/priority/cost/milestone/scope planner, deterministic timeline, per-day capacity conflict checks, supplier gates, cycle detection and editable risk register. One focused task editor avoids displaying all fields at once on Mobile.
- After first immutable baseline: supplier release day 8 and developer capacity 3 rather than 6 hours/day. This occurs before any execution, so the simulation does not rewrite completed work.
- Optional unapproved change request supports reasoned deadline/budget negotiation. The original sponsor limits and variances remain visible; passing structural checks never grants stakeholder approval.
- Two immutable snapshots, fresh-check guard, visual schedule/risk/resource report, differences and JSON reconstruction. Existing local store and optional account adapter kind `project`, UID and 180 KB boundaries remain.
- Catalogue/detail integration and affected catalogue tests updated for seven available tracks.

## Actual checks so far

- Targeted Vitest: 9 passed in 2 files (6 planner cases + existing cloud codec cases).
- TypeScript: exit 0.
- Fixture first plan: finish day 16, 5140 USD, 84 work hours. Revised: finish day 25, 4740 USD, 76 hours, no resource conflicts. Development remains 36 hours (6×6 → 12×3); optional design is deferred. This is a test fixture, not a model solution supplied to the candidate.
- Covered logic: cycles/dangling links, dependency/supplier timing, half-open resource boundaries, deterministic earliest scheduling without resource levelling, unapproved negotiation, stale-check/snapshot/forgery protection, report differences and cloud payload limits.
- Build/Lint/browser/Emulator/Preview acceptance are not yet completed at this checkpoint.

## Exact continuation

1. Save/push this foundation checkpoint before longer tests.
2. Add full-cycle Desktop/Mobile UI tests and real Auth/Firestore Emulator save/report/restore/isolation tests using synthetic identities only. No new-kind live writes from Preview while Production lacks the codec.
3. Run appropriate Lint/TypeScript/Build, then targeted browser tests and Playwright MCP. Verify actual calculations, invalid input, resource changes, crisis, immutable baselines, report/JSON/reload, storage errors and inert injection text. Do not rerun unrelated successful assessment cycles.
4. Capture Desktop/Mobile evidence and a generated example report outside the repository under `C:/Users/ZBOOK/.codex/tmp/burhan-batch10/`. Keep actual test sources in Git. Record results here and in the independent PR.
5. Push final work, create independent PR and verify existing-project Vercel Preview and CI. Use owner Vercel login if required; never change protection or provision Firebase credentials/settings to work around access. Stop for final approval before main/Production.

Remaining human review: realistic estimates, role suitability, risk priorities/responses, scope tradeoffs, leadership and stakeholder negotiation. No automatic professional competency score is claimed.
