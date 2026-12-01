# Batch 9 — Practical UI/UX verification

Updated 2026-12-02. Branch: `codex/batch9-uiux-assessment`, based on `main` at `9b7d4a58c6e112a20b530b8050b727d2d7f0f7af`. Foundation checkpoint `03e9a35` was pushed before browser acceptance. This is a proposed release, not approval to merge or publish Production.

## Implemented

- `/tracks/design/tasks/event-registration`: synthetic event-registration usage evidence; candidate-defined problems, evidence references, priorities, needs, proposals and assumptions.
- Empty User Flow editor: named nodes/types, normal/error links, ordering and deletion, readable graph list and interactive path simulation.
- Empty Wireframe Builder: Heading, Text, Input, Button, Checkbox, Error and Success; labels, ordering/deletion, required/email options, dimensions and linked errors. Desktop/Mobile previews accept synthetic input and show candidate error/success states without submitting a form to any service.
- Two independent frozen designs using the existing assessment model. Mobile-study evidence appears after first commitment. Editing invalidates previous checks. Revised layout, interactive sizes, changed design and new evidence references are checked structurally.
- Local persistence, memory-only operation when storage is blocked, backup before explicit restart, reconstruction of both designs, visual report, semantic differences and JSON.
- Existing optional account pipeline supports `uiux` payloads/reports through its strict codec; UID boundaries and 180 KB limit remain. Design is available; project management remains planned. Other track implementations and demo media are unchanged.

## Actual checks

| Check                                              | Result                                                                                                                                                   |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Targeted Vitest: new task + existing cloud codec   | 8 passed in 2 files                                                                                                                                      |
| Task suite after snapshot-rationale fix            | 5 passed                                                                                                                                                 |
| Padded rationale and incomplete-report regressions | Each affected case passed separately; no full rerun                                                                                                      |
| Automated UI/UX browser cases                      | 8 passed: 4 cases on each of Desktop/Mobile                                                                                                              |
| Home regression                                    | Passed on Desktop and Mobile                                                                                                                             |
| Guest dashboard/API regression                     | Passed on Desktop; unauthenticated APIs stayed 401/no-store                                                                                              |
| Auth/Firestore Emulator API                        | 1 passed: round trip, report, UID isolation, company-representative isolation, invalid/oversized payloads, conflict, existing English-kind compatibility |
| Auth/Firestore Emulator browser                    | 2 passed: Desktop/Mobile consented save, cloud report, JSON and fresh-context restoration with exact payload equality                                    |
| Playwright MCP                                     | Full guest authoring → checks → first freeze → event → revision → report → JSON → reload completed on Desktop 1440×1000 and Mobile 390×844               |
| Final Lint / TypeScript / optimized Build          | All exit 0                                                                                                                                               |
| Tracked files and client bundles secret scan       | `ok: true`, no failures                                                                                                                                  |
| Existing routes/media smoke                        | All 10 requests returned 200; see `validation/batch9/route-smoke.json`                                                                                   |

Browser cases cover node/widget addition, ordering/deletion, graph navigation/retry, required/email preview errors and success, stale-check prevention, independent snapshots, JSON, reload, invalid stored payloads, blocked storage and inert injection text in both editor and saved report. Automated axe WCAG 2 A/AA checks reported no violations in tested report states; this does not establish complete accessibility or UX quality.

MCP final reload showed no horizontal page overflow, no Console errors and no guest `/api/` requests. Desktop emitted three unused CSS-preload warnings; Mobile reload emitted none. One screenshot scroll attempt used an exact text locator which omitted the rendered device suffix and timed out; selecting the observed `figure` accessible name succeeded. This was an evidence-capture locator issue.

## Fixes during verification

1. Blocked `localStorage.getItem` permits a memory-only attempt; a failed backup still prevents overwriting an existing attempt.
2. Snapshot rationale validation accounts for the existing assessment schema's trimming while preserving original artifact text.
3. A report with fewer than two frozen designs cannot claim both are reconstructable.
4. Flow previews show destination labels instead of generated identifiers where available.
5. Test-only Emulator harness supports scoped UI/UX runs and a configurable loopback web port. Windows excluded ports prevented 3107/3205 binding; system network settings were preserved. Successful optimized browser runs used 5510 and Emulator web used 5511 (Auth 9099, Firestore 8080). Default CI ports remain unchanged.

## Review evidence

- [Desktop revised wireframe](validation/batch9/mcp-desktop-wireframe.png)
- [Mobile revised wireframe](validation/batch9/mcp-mobile-wireframe.png)
- [Actual MCP-downloaded example report](validation/batch9/uiux-example-report.json): first flow has 5 nodes, revised 6; both wireframes have 8 elements. Mobile layout changes from 2 columns to 1, controls from compact to comfortable, with revised error/CTA text and a review step. These are fixture choices, not a model answer shown in the task.
- Execution logs remain under ignored `deliverables/batch9/`. Committed report/example/screenshots document the acceptance results.

## Cloud and release boundaries

- Cloud acceptance used only local demo Auth/Firestore Emulators and synthetic identities. No Google OAuth or live cloud save was attempted for Batch 9. No real account or attempt was accessed, created or deleted.
- Do not save the new `uiux` kind from Preview to the shared live database before compatible Production release. Current Production does not yet know this kind.
- No Firebase settings, rules, IAM, billing, service-account keys, authentication domains or Production environment variables changed. PR #4 was untouched. No main merge or Production release is authorized.
- Graph validity, labels, required elements, evidence IDs, rationale lengths and reconstructable snapshots are deterministic checks. Evidence interpretation, prioritization, message clarity, usability, accessibility and creativity require human review. This low-fidelity simulation is not a real registration service or identity/proficiency certificate.
- Merge approval is separate. After an approved compatible release, perform one live Google/save/restore check with the separately authorized test account and synthetic attempt; never use personal data or delete existing attempts.

## Delivery continuation

Implementation and local/Emulator acceptance are complete. Push verification, open an independent PR, record CI and the existing project's Preview status, then smoke-test guest Preview if access permits. If Vercel owner authentication is required while the user is away, record the gate without changing protection, extracting sessions or configuring Firebase.

## PR / Preview checkpoint

- Independent [PR #8](https://github.com/AmmarAikan/burhan-app/pull/8) is open. Verification commit `0a1c00a` was pushed; subsequent changes are limited to catalogue regression expectations and this delivery note.
- Its Preview deployment `dpl_AWoYVyCvvKUAh7ktpthYdNLVnwkj` reached READY at `0a1c00a`: [UI/UX Preview](https://burhan-fcczpl57r-ammar-aikan.vercel.app/tracks/design/tasks/event-registration). Opening it through Playwright MCP redirected to Vercel owner login. Remote browser acceptance is therefore incomplete; READY is a successful deployment, not evidence of application acceptance on that host. No protection or sharing setting was changed. An owner login in the existing MCP Preview tab is the only human input needed for that check.
- GitHub Actions run [46744735921](https://github.com/AmmarAikan/burhan-app/actions/runs/46744735921) was still running when this note was saved. Final CI/deployment status is reported in PR #8; do not infer success from this checkpoint note.
- During final regression review, `tests/tracks.spec.ts` still listed Design as planned. Updated that affected catalogue/detail expectation to six available tracks and only Projects planned; added the actual Design detail → task entry assertion. The two affected cases passed on both Desktop and Mobile (4 passed, 11.7s). No product-code change was needed and no unrelated scenario suite was rerun locally.
- PR #4 remains OPEN at `530f323caf40a16bbdbf9ad07280b7093d740719`; main remains `9b7d4a5`. Local logs and the protected Preview tab are retained for resumption. No credentials or session data were extracted.
