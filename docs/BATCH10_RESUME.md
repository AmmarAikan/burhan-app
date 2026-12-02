# Batch 10 — project management verification and resumption

Updated 2026-12-02 (Asia/Riyadh). Branch `codex/batch10-project-management` starts from verified clean `main` at `fc6a175111cc4435342cf5302ac1a2c67f6cf7af`. Foundation checkpoint `5a01118` was pushed before longer browser/Emulator acceptance. No main merge or Production release is authorized.

## Implemented

- `/tracks/projects/tasks/event-platform`: fictional event-platform project, six delivery phases, sponsor deadline day 30, budget 18000 USD, fixed staff hourly rates/capacity limits, supplier available day 2, stakeholder requirements and editable assumptions.
- Real task editor: add/edit/delete/reorder, priorities, deliverables, core/optional scope, owner, duration, start, hours/day, fixed expense, dependencies and zero-duration milestones. One selected task is edited at a time; generated IDs do not dominate Mobile labels. Deleting a task atomically removes its dependency and risk references from the candidate draft only.
- Deterministic schedule/cost/effort/remaining budget, dependency cycles/missing links, supplier timing and per-member/per-day capacity conflicts. All core deliverables must precede one launch milestone through the dependency graph. Additional non-launch milestones are supported.
- Editable risk register: probability/impact 1–5, score=P×I, task references, owner, response and priority reasoning.
- Immutable first baseline, fresh-check guard, crisis before any execution: supplier ready day 8 and developer capacity 3 rather than 6 hours/day. Revised plan and independent report compare time, cost, effort, resources, risks, scope and proposed terms.
- Alternative deadline/budget proposals are supported without implying sponsor approval. Original variances and an explicit unapproved-request notice remain visible even when a proposed plan passes structural checks.
- Existing assessment/local persistence, backup-before-restart, memory-only fallback, cloud codec kind `project`, account report rendering, UID isolation and 180 KB boundary reused. Seven catalogue tracks now available; existing six engines/media unchanged.

## Defined calculation boundaries

Integer work-day boundaries start at 0; task interval is [start,start+duration). Capacity counts only days before the finish boundary. One owner and constant allocated hours/day per task; no holidays, completed actuals, overtime, resource levelling or external connections are assumed. Work=duration×hours/day; labor=work×fixed owner rate; task cost=labor+declared fixed expense. Milestones consume zero duration/hours/cost. Risk scores do not silently add financial cost. Earliest dependency/supplier schedule is a lower bound for the candidate's estimates and can still conflict on resources.

The candidate can adjust scope/estimates/assignment or request negotiated terms. Role suitability and estimates are assumptions for human review. The simulator does not assert an optimal schedule, stakeholder approval, leadership quality or professional competency.

## Actual acceptance results

| Check                                             | Actual result                                                                                                                                                                                      |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial targeted task/codec Vitest                | 9 passed / 2 files                                                                                                                                                                                 |
| Updated planner suite after launch-link safeguard | 7 passed / 1 file                                                                                                                                                                                  |
| Initial automated browser run                     | 14 passed: 8 project cases + 6 affected home/catalogue cases across Desktop/Mobile                                                                                                                 |
| Affected full workflow and new negotiation branch | 4 passed across Desktop/Mobile; no unrelated cases rerun                                                                                                                                           |
| Guest account/API regression                      | Desktop passed; unauthenticated access rejected, no guest cloud upload                                                                                                                             |
| Auth/Firestore Emulator API                       | 1 passed: exact payload/report round trip, UID and company-representative isolation, forged checks/dangling links/version/oversize rejection, revision conflict and prior UI/UX-kind compatibility |
| Auth/Firestore Emulator browser                   | 2 passed: Desktop/Mobile consented cloud save, reload, cloud report/JSON and fresh-context restoration of the exact payload                                                                        |
| Playwright MCP                                    | Full real guest editor workflow completed separately on Desktop 1440×1000 and Mobile 390×844; both snapshots, crisis, revision, comparison, actual JSON download and local reload verified         |
| Lint / TypeScript / optimized Build               | Exit 0; final added browser case also passed targeted lint                                                                                                                                         |
| Secrets scan of tracked files/client bundles      | Exit 0, no failures                                                                                                                                                                                |
| Existing routes/media smoke                       | Six prior task routes, dashboard and demo 200; main MP4/VTT/previous MP4 HEAD 200                                                                                                                  |

UI cases cover editable rows/reordering/deletion, invalid freeze, cycles, resource conflicts, missing core-to-launch links, changes after checks, negotiated deadlines without implied approval, corrupted local payload backup/restart, storage failure without losing in-memory answers and inert injected report text. Axe WCAG 2 A/AA checks passed in tested report states, not a complete human accessibility audit.

MCP confirmed meaningful page content, no framework overlay or horizontal overflow, zero Console errors and no guest `/api/` requests. Unused CSS-preload warnings appeared on some navigations; they did not block interaction. The first MCP script file location was outside its permitted roots; moving only temporary QA drivers/evidence to the permitted `.playwright-mcp/batch10` folder outside this Git repository resolved that tool boundary. No protection was disabled.

Fixes during acceptance: respect launch prerequisites for all core deliverables; remove duplicated brand suffix from page title. Only affected logic/browser cases were repeated. No major redesign was introduced.

## Reproducible synthetic example

First plan: analysis 0–2 (8h), design 2–5 (12h), development 5–11 (36h +1000 USD fixed), test 11–14 (12h), training 14–16 (8h), launch milestone 16; optional design 5–7 (8h). Total 84h, 5140 USD, finish 16.

Revised: omit optional design; supplier-dependent development 8–20 at 3h/day retains 36h work, test 20–23, training 23–25, launch 25. Total 76h, 4740 USD, finish 25, no resource conflicts and within original sponsor limits. Risk priority changes from 12 to 20 with a revised response. This is a test fixture, not a model answer shown in the product.

## Evidence and limitations

- Actual downloaded example report and Desktop/Mobile editor/schedule screenshots: `C:/Users/ZBOOK/Desktop/فعاليات الجامعة & Profile/Falak-EMC/.playwright-mcp/batch10/` (outside repository).
- Local execution logs and QA note: `C:/Users/ZBOOK/.codex/tmp/burhan-batch10/` (outside repository).
- Test fixtures and executable assertions are committed; transient screenshots/reports/traces are kept outside source control.
- Browser plugin not available in the listed skills; the requested available Playwright MCP was used for interactive browser acceptance, alongside existing automated Playwright tests. Nothing was reinstalled.
- Cloud acceptance is Emulator-only. No Google OAuth, live cloud save/restore, real user/profile/attempt change or deletion was performed for Batch 10. Do not write the new kind from Preview into the shared live database before compatible Production code is approved and deployed.
- No Firebase/IAM/rules/billing/credentials/auth-domain/Vercel-protection/Production settings changed. PR #4 remains OPEN at `530f323caf40a16bbdbf9ad07280b7093d740719`.
- Human review remains required for estimates, priorities, risk responses, realistic role assignment, scope/cost/deadline tradeoffs, communication, negotiation and leadership.

## Remaining delivery steps at this committed checkpoint

Push verification commit, open independent PR, inspect its CI and existing-project Vercel Preview, and smoke-test the guest Preview when access permits. Record final CI/Preview status in the PR description without modifying source or retriggering successful suites for a report-only update. If owner Vercel login is required, request that manual login rather than changing protection or extracting sessions. Stop for explicit final approval before merge/Production. Do not repeat local suites already accepted unless affected code changes.

## Final boundary safeguard

After the broader acceptance, added one narrow structural safeguard: requirements/design/development/testing/training must contain actual work tasks, rather than accepting an all-zero-duration milestone-only project. Launch remains a zero-duration milestone. One targeted unit case passed (7 unaffected cases skipped) and also confirms the previously accepted valid fixture still passes all checks. No estimate minimum or model schedule was imposed. Editor help now explains this boundary. The final CI/Preview head supersedes 130395b; exact final status will be recorded in PR #9.
