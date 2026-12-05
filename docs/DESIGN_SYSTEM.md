# BURHAN design system — Batch 13

Released Batch13 design, 4 December 2026; retained unchanged through accepted Batch13.1 closure, 5 December 2026. Reference: 12-page Design Handoff. Product behavior and historic attempts remain governed by the existing task engines and Batch12 contract.

## Foundations

`src/app/design-system.css` is the shared semantic layer imported after legacy global styles. Existing task CSS aliases resolve to these same tokens; task-specific tools and layout modules remain in place.

| Token | Value | Use |
|---|---|---|
| Navy | #062A52 | Headings and identity |
| Teal | #006D70 | Primary actions and links |
| Brand green | #00B844 | Brand detail; not normal text on white |
| Success | #166534 / #ECFDF3 | Text and light semantic background |
| Page / surface | #F6F8FA / #FFFFFF | Page and content surfaces |
| Secondary | #475569 | Supporting text |
| Border / input | #E2E8EA / #64748B | Surface separation / visible field outline |
| Warning | #854D0E / #FEF3C7 | Incident with text, not color alone |
| Error | #B42318 / #FEF3F2 | Error and next action |

The document's surface border was visually read as E2E8EA; extracted PDF text had split/reordered hex fragments, so the render was used to verify the value. Colors explicitly specified by the user take precedence.

Spacing4/8/12/16/24/32/48px. Card radius12px; fields8px. Max container1200px with desktop32px and mobile16px gutters. Target44px controls. Heading scale40/28/22px, body16px, supporting14px with responsive reductions for narrow screens. Some retained specialized task labels remain smaller where the existing dense tool requires it; this is not a WCAG font-size claim.

## Font and PDF separation

UI uses self-hosted Noto Sans Arabic variable WOFF from [Google Fonts' original font source](https://github.com/google/fonts/tree/main/ofl/notosansarabic), with bundled OFL. WOFF is461172bytes; conversion preserved outlines and variable axes. No runtime Google Fonts request, new npm dependency or paid font. Font-display swap and system fallback preserve usable text during load. A same-origin font preload removed the measured mobile font-swap layout shift in the final local sample. Local source TTF is retained only in validation evidence. The earlier attempted WOFF2 encoder lacked Brotli, so WOFF was exported using existing tools instead of installing a package.

PDF deliberately retains the existing embedded IBM Plex Sans Arabic TTF and bidi path. UI font changes cannot break report Arabic or alter historical data. Both PDFs and certificates load jsPDF on demand. Fonts/logo are same-origin; names and reports are never sent to a PDF provider.

## Components and interaction

- Shared SiteHeader: original raster logo, centered desktop navigation, separate account, current route, mobile disclosure and Escape/focus return.
- `.button`, surfaces, field/invalid/focus states, semantic colors, responsive containers and footer links are shared.
- Catalog reads the existing seven-track source,3/2/1 grid. Real local candidates supply continue destinations from their codec adapter; no new storage key or synthetic progress.
- Existing journey controls, actual milestone projection, checks, save/conflict/restore and report exports are reused. Data workspace has a reference rail on desktop and source-before-inputs on mobile. Failed current checks can annotate fields without showing the correct numerical answer.
- Reports keep both artifacts, diff/history/checks/human-review boundaries. Retained shared snapshot panels compare side by side on desktop and stack on mobile.
- Existing Achievements dashboard gains a keyboard-accessible Certificates tab; no duplicate account dashboard.
- Issued completion certificates are available in 7/7 primary tracks after server eligibility; demo marking is retained only for unissued previews. Signature/seal/design remain unchanged. Preparing/error/retry, immutable issued data and real download acceptance are documented in [CERTIFICATES.md](CERTIFICATES.md) and [Batch13.1 closure](BATCH_13_1_CLOSURE.md).
- About/Help/FAQ describe actual functions. No email, phone, live contact link or employer functionality is invented.

## Brand assets and favicon

The repository's old letter icon and `burhan-mark.svg` did not match the approved PDF logo. Page1 embeds a1297×1131JPEG; its original bytes are preserved at `public/brand/burhan-approved.jpeg`. No original editable SVG was found.

`burhan-symbol.svg` is a **raster-containing SVG with a native transparency mask**, cropped to the circular document/check/two-ring emblem. It is not an original vector logo or a traced redraw. The mask removes white/off-white paper while retaining the source color channels. Browser canvas export produces alpha PNG16/32/48/180/512, a multi-entry ICO and Apple icon. `burhan-on-dark.svg` derives a white wordmark from the same raster geometry while preserving the emblem colors; it is used in dark report/certificate headers. No original artwork was silently replaced. Generated image-tool cutouts introduced artifacts and were rejected; no generated logo is shipped.

Next metadata explicitly declares the size-specific PNG/Apple/ICO assets with a Batch13 cache version; App Router file icons use the same emblem. Original Navy/Teal/Green are preserved in light/dark examples.16px necessarily resolves less detail than32px; review the actual-size comparison and native browser evidence. Original full/symbol vector masters remain missing; do not label wrappers as recovered original vector assets.

## Figma handoff

[BURHAN Batch13 design file](https://www.figma.com/design/L4dF4l3BHEbK55EDSTZfpt) was created on the connected free Starter plan. It contains color/spacing/radius variables, paint/type styles, local component variants/instances, desktop catalog and editable live Home reference, mobile reference, workspace/report and certificate compositions. No subscription was purchased. The schematic compositions are design handoff references; the running code, screenshots and actual PDFs are authoritative for final behavior and layout. They are not a claim that every runtime state has a fully synchronized Figma twin. Asset and certificate white-wordmark refinements in code are documented in the fidelity ledger.
