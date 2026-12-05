# Batch 12 product and report contract

Released and accepted within scope, 2026-12-03, via PR#12. See BATCH_12_CLOSURE.md for live acceptance and remaining limits; local measured evidence is retained separately under validation/batch12 and is not part of the public release package.

## Journey and progress

`src/lib/assessment/progress.ts` is the common milestone projection, reused by the task UI, catalog, track details, dashboard and private summary GET. It consumes the existing schema-validated payload; it never mutates the attempt or awards skill scores.

| Existing task family | Required milestones | Completion |
|---|---|---|
| Web / legacy English email / data / SOC / UIUX / project | First submission, revised submission | Two snapshots required; existing task engine decides whether failed checks may be submitted |
| English four skills | Reading, initial writing, listening, revised writing, speaking | Existing phase must reach `report`; missing audio on a restored device does not undo a previously recorded submission |
| Adaptive marketing | Saved first plan, revealed event, saved revised plan, completed follow-up | Existing completion timestamp and validated follow-up required |
| Classic marketing | First decision/event (two recorded milestones), revised decision, completed follow-up | Brief/initial page navigation earns no credit; existing report completion required |

Attempt progress = completed mandatory milestones / total mandatory milestones ×100, rounded down. The report displays evidence; opening it does not increase progress. A 100% submitted attempt can still contain failed objective checks. Neither percentage establishes professional competence, identity, originality or a hiring decision.

Track progress averages the best available attempt for each existing task. English includes four-skills and the retained legacy email task; marketing variants are alternatives and count as one task. Unstarted tasks count zero. Catalog and dashboard use the same definitions. Device records take precedence over a different cloud copy with the same kind/ID until the user reviews the conflict. Cloud history may be paginated: displayed totals/progress are explicitly limited to loaded records. No absent legacy percentage is invented.

Private `GET /api/account/attempts` adds an optional derived `progress` object `{completed,total,percent}`. Existing stored record/payload schemas and IDs remain unchanged. No migration, new collection, new field writes, new Rules/IAM permission or public private-data response. The shared provider caches one owner-scoped summary read across client navigation, masks stale owners immediately, and uses the existing authenticated API's before/after-await identity checks. Explicit refresh/save/page loading uses the same existing API. Empty device storage avoids loading all task codecs. Local attempts are clearly device data and are never silently attributed or uploaded to the signed-in account.

The common stepper names current/completed/locked phases and the next milestones. Required transitions still belong to the original engine. Shared checklists only describe freshness of real checks and the actual rationale minimum; they do not expose solutions. Original snapshots remain immutable. Unsaved storage failures warn on refresh/exit/link navigation. The dock reserves bottom space, wraps on mobile and respects safe-area padding. Dashboard tabs support RTL arrow keys, Home/End, active state and accessible panels. The classic display-only sidebar stepper was retired to avoid competing stage indicators; its reset action remains available.

## Dashboard evidence

The existing `/dashboard` is the single personal workspace. Overview, tracks, check insights and device history use tabs; profile, consented cloud save, conflict review and backup-before-restore retain their existing controls. Search/state filter/date sort apply to the loaded cloud history. Continuing a local attempt is a route link; continuing a cloud attempt opens its existing record and requires the existing explicit restore confirmation. It never starts or uploads a new attempt automatically.

Insights use stored check outcomes from the current local or opened cloud payload, including separate Reading/Listening results. Unknown results stay unknown. Comparisons require the same task ID, task version and matching check stage/label; different tracks are not compared as skill scores. Overview check totals are independent of the insight filter. Event-based achievements are activity markers only. Reported activity timestamps come from existing submission/event timestamps; no last-keystroke time is invented.

## Browser PDF export

`pdf-actions.tsx` imports `pdf-export.ts` on demand. jsPDF4.2.1 and AutoTable5.0.9 are MIT-licensed; the original IBM Plex Sans Arabic Regular TTF is included with its OFL license under `public/fonts`. The original app mark is reused, not regenerated. Fonts/logo are fetched from the same app. Reports, participant names and audio are never sent to a PDF provider or model.

PDF is a real downloadable A4 document with embedded font, joined Arabic glyphs, mixed-direction text, selectable/searchable text, repeating table headings, page numbers, date, task/attempt IDs and the official URL. English/code paragraphs retain their base direction when containing Arabic phrases. Download and print generate the same formatted PDF bytes. Print opens a local Blob PDF with a print action; browser permission can require manual confirmation. Optional export name is explicit local input for that export only, does not update the account and does not prove identity.

The report projection includes the available summary, task/source data, objective checks, full first/revised artifacts, rationale, draft when incomplete, event, computed comparison, line-change references, history, check-based strengths/failures and human-review limits. A partial attempt stays labeled partial. Repeated derived internals are summarized into relevant schedule/cost/source rows; all original outputs remain in the version sections and JSON. Long redundant line diffs show counts and reference the full before/after fields and full JSON. No partial report is presented as a certificate. Account UID/email/photo, local audio storage keys and audio bytes are excluded from the export model. Task content is rendered as text, never executed as HTML.

PDF errors leave the original report and JSON export available. This is not a digitally signed, tamper-proof or PDF/UA-tagged certification product. The generated searchable text can use Arabic presentation glyphs; extraction/normalization and visual checks are part of acceptance. Long evidence reports can span many pages because the original artifacts and source records remain available. Personal speaking audio stays local and is not embedded.

## Scope and operational boundaries

Seven existing tracks/nine variants; no new test tracks. `/future` is a roadmap, with no promised launch dates and no implemented employer accounts, permissions, test delivery or report sharing. No paid services or additional budget. No extra Gemini calls added.

Account deletion remains deferred and `ACCOUNT_DELETION_ENABLED=false`. Product Emulator acceptance uses `FIREBASE_TEST_SCOPE=product` to exclude destructive deletion UI scenarios while keeping the normal/default regression unchanged; the API/Rules security tests still run. Tests that expect enabled deletion cannot pass against an intentionally disabled UI, and that mismatch is recorded rather than weakening the kill switch. Emulator evidence is not live Google OAuth or Production acceptance.

Preserve all Batch11 security deferrals and final approval requirements. Do not enable live Alias Guard delivery, change WAFv6, widen Preview access, alter PR#4, merge, push or deploy under Batch12 local authorization.

## Current certificate status — Batch13.1 accepted

The Batch12 report/progress behavior above remains historical accepted context. Batch13.1 adds separate real private completion certificates for all seven primary tracks after server eligibility. A report or 100% submission progress does not itself authorize issuance. Web requires isolated Chromium replay; English requires explicit consent to temporary original-file transfer and actual isolated FFmpeg decode. Audio is not embedded in reports or retained in cloud account storage; the temporary verification VM is destroyed. No speaker identity, pronunciation or CEFR claim is made. The approved signature/report design and prior user data remain unchanged. See [certificate policy](CERTIFICATES.md), [final closure](BATCH_13_1_CLOSURE.md) and [checkpoint](../BATCH_13_1_RESUME.md). Development is stopped; Batch14 NOT STARTED.
