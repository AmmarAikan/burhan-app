# Batch 7 — SOC L1 investigation

Verified locally on 2026-12-01. Branch: `codex/batch7-soc-triage`, based on latest `main` `f159b06a0f70770472672b4efa0fd7f5a0143764`. This is a Preview change, pending separate release approval.

## Working behavior

- `/tracks/cyber/tasks/soc-triage`: Arabic RTL workspace, two alert summaries, literal search and combined source/type/host/UTC filters, read-only event details and related records.
- Four synthetic sources, 14 initial records and six later records. A remote session and subsequent activity require correlation. A separate backup alert may be a false positive. Verified change context explains some activity; a late scheduled-task/process chain still requires investigation. The task never contacts the fictional hosts, resolves domains or executes response commands.
- Candidate-selected evidence, ordered timeline, separate observation/inference/assumption statements and references, host/account scope with observed/suspected basis, independent verdicts for both alerts, severity rationale, response plan, missing information, revision explanation.
- Eleven initial and twelve revised structural checks. Every edit invalidates the displayed check run. Submission requires fresh checks and a 20-character rationale; failed objective checks may be submitted and remain visible in the report. Passing checks never grades the professional verdict or response quality.
- Independent first/revised snapshots, change comparison, canonical record references, check references/history and JSON export. Late records are hidden in the initial UI/report; the local scenario is inspectable source, not a secret exam.
- Visitor local persistence and reload recovery. Invalid local data requires explicit replacement consent. No other task key is changed. Existing account consent/revision/restore/backup flow supports kind `soc`, its report and exact version/schema validation.
- Existing cloud limit stays **180,000 UTF-8 bytes**. Owner UID is still derived from verified authentication on the server; no client-supplied owner. The generic assessment artifact bound grows from 10 to 20 fields to fit 16 SOC fields. Task schemas keep strict exact keys, per-field bounds and the existing 300-line/10,000-character generic limits.

## Verified checks

| Check | Result |
| --- | --- |
| `npm run lint` | Pass |
| `npm run typecheck` | Pass |
| `npm test` | 98 passed across 11 files |
| `npm run build` | Pass; SOC route prerendered |
| `npm run check:secrets` | Pass |
| `npm run check:demo`, `npm run check:overview` | Pass; official/legacy video assets unchanged |
| Full Playwright suite against optimized local build, Desktop + Mobile | 64 passed; six intentionally skipped |
| Auth/Firestore Emulator API + rules suites | Seven passed, including SOC roundtrip/report, different-UID denial, forged owner/invalid data/oversize rejection |
| Emulator account browser suite, Desktop + Mobile | Four passed, including full SOC investigation, consented save, cloud report/export and identical restore into a fresh browser context |

The six ordinary-suite skips are four Emulator browser cases (run successfully in the separate Emulator suite) and two live Gemini cases. No live Gemini request or live Google OAuth was required or claimed. Existing four task flows, guest accounts, home/catalog, video and legacy video passed regression tests.

Local Emulator namespace was `demo-burhan` at `127.0.0.1:9099` / `127.0.0.1:8080`; no Google Cloud/Firebase project was created. Emulator processes were stopped after verification. Existing tests exercise deletion only against local Emulator test records, never live data.

## Actual Playwright MCP evidence

Native Playwright MCP tools were available and launched Chrome. Both 1440×1000 Desktop and 390×844 Mobile completed the real UI workflow: filter/search/details, select evidence, build timeline and statements, check, submit first version, inspect late records, revise, submit, export and reload. Tablet report checked at 820×1180. No page-level horizontal overflow.

MCP also used the official local Auth Emulator Google-provider UI (popup origin explicitly checked as `127.0.0.1:9099`) with a fictional identity. It saved the completed SOC work after review consent, reloaded the account report, downloaded and parsed the actual JSON, and restored identical work in a fresh Mobile browser context after signing in to the same Emulator identity. No cookies, session tokens, passwords or browser state exports were inspected. No real account was used.

- First snapshot preserved byte-for-byte after revision; 11/11 and 12/12 structural checks.
- Editing after checks disabled first submission until rechecking.
- Exported account snapshots matched the local snapshots; fresh-device storage started empty and matched the whole attempt after confirmed restore.
- No page errors, Console errors or HTTP ≥400 responses in the measured SOC and Emulator account flows. Rejected API/rules tests intentionally produced their expected denial responses.
- Literal HTML/script strings in search, notes, reports and a synthetic log rendering test remained text. Unknown/future record references, corrupt structured JSON, unsupported versions, oversized fields and forged snapshot checks were rejected.
- Fixed ambiguous accessible labels discovered by initial browser tests; final tests and WCAG A/AA axe checks passed on both viewport sizes. Updated home/catalog assertions from four available/three planned to five available/two planned.

Screenshots contain synthetic guest work only:

- [Desktop records after the update](validation/batch7-soc/mcp-desktop-revised.png)
- [Desktop evidence report](validation/batch7-soc/mcp-desktop-report.png)
- [Mobile decision form](validation/batch7-soc/mcp-mobile-decision.png)
- [Mobile evidence report](validation/batch7-soc/mcp-mobile-report.png)

Raw local logs and additional MCP screenshots were initially kept in ignored `deliverables/batch7-soc/`. They are now also preserved in [validation/batch7-soc/](validation/batch7-soc/) alongside the resumed Preview screenshots. No access-link parameters, browser sessions or credentials are included.

## Preview and release boundary

The existing Vercel project is `burhan-app`. At initial verification, its seven Firebase Preview variables were scoped to `codex/sixth-account-deletion`; the SOC branch had no Firebase Preview variables. The original deployment is a **guest/local-save demonstration**. Account functionality was verified on the real local Emulator, not live Google/cloud on that deployment. See the [resume checkpoint](BATCH7_SOC_CHECKPOINT.md) for the subsequently authorized branch-specific configuration and remaining live acceptance requirements.

PR #4 remains at `530f323caf40a16bbdbf9ad07280b7093d740719`, open and unchanged. No account-deletion code, Firebase rules, IAM, Production variables, video assets or existing task implementations were edited. No merge or Production deployment is authorized by this work.

The resumed Preview now has the authorized branch configuration, and live Google/cloud acceptance completed successfully on 2026-12-01 after provider connectivity recovered: manual Google login using the approved existing test account, one synthetic save, reload, cloud report/actual JSON, identical restore with local backup, rejected owner forgery and signed-out read denial. No previous SOC suite was rerun and no application code changed. See the [final acceptance checkpoint and evidence](BATCH7_SOC_CHECKPOINT.md#final-live-preview-acceptance--2026-12-01). Before release, review the investigation content with a SOC practitioner and obtain explicit final merge/Production approval. The simulation is unmonitored and locally editable; it is not identity verification, a complete semantic investigation grader or a professional certificate.

## Scenario reference semantics

The records are original normalized fixtures, not vendor collector output. Windows event meanings follow Microsoft [4625 failed logon](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4625), [4624 successful logon](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4624), and [4698 scheduled-task creation](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4698). IP addresses use [RFC 5737 documentation ranges](https://www.rfc-editor.org/rfc/rfc5737). Names, users, hashes, hosts and `.example` domains are fictional. Time correlation is explicitly subject to unverified source clock synchronization.
