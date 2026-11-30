<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## BURHAN release policy

- The only official public BURHAN URL is https://burhan-app-jade.vercel.app/.
- Keep the existing AmmarAikan/burhan-app repository and Vercel burhan-app project. Do not create a second public app, project, or domain.
- Preview deployments are for testing. Approved tracks, accounts, Firebase persistence, reports, and future employer features belong to the same official site.
- Verify ownership isolation, secure saves, and deletion before releasing account changes. Distinguish Emulator, synthetic live identities, and actual Google OAuth evidence.
- Preserve existing Gemini variables when configuring Firebase. Use only Firebase project burhan-skills; never commit credentials.
- Prepare and verify the change and Production settings first, then obtain the user's final explicit approval before merging to main or deploying Production. Disclose any incomplete test and its impact before asking.
- After an approved release, verify the official URL and its account/report flows. Preview success alone is not Production acceptance.

## Autonomous Browser Testing and Verification

- Prefer the configured Playwright MCP server for interactive browser verification when it is available. Check tool discovery, the actual server connection, and Chrome startup in the current session; a global installation or successful tool self-test does not establish application acceptance. If tools are absent from the session, state that limitation and distinguish a direct MCP client connection from native Codex tool availability. Do not reinstall or change global MCP configuration merely to refresh an existing chat.
- Keep Vitest, automated Playwright suites, Firebase Emulator API/rules tests, typecheck, lint, build, and secret/demo checks. Interactive MCP checks supplement these checks rather than replacing them.
- Follow this workflow: inspect the interface; exercise the relevant functions; inspect Console, Network and API outcomes; check Desktop, Tablet and Mobile; record evidence and limitations; fix only defects within the current task; rerun affected checks after a fix. Preserve local work and existing release policies.
- Check the home page, track catalog and four available tasks, account dashboard, cloud-save consent, reload/restore, JSON export, deletion confirmation, empty states and errors as applicable to the change. Test account ownership and interrupted deletion using authorized synthetic identities; use Emulator fault injection for partial-failure/recovery cases instead of damaging live infrastructure.
- Use isolated browser sessions and synthetic task content for screenshots. Capture evidence without personal email addresses, profile/account details or session secrets; crop to a safe region or mask private UI in memory before capture, and disclose masking. Never commit credentials or browser-session artifacts.
- Do not extract browser cookies, tokens or passwords, inspect authentication request headers, export a signed-in storage state, or disable browser protections. Open genuine Google sign-in when needed, hand authentication to the user, then resume in that same browser session. Never infer successful OAuth from a visible login button or a restored synthetic session.
- Do not click account deletion on a personal/existing user account. Any live deletion must be explicitly authorized for a newly created, separately identified synthetic test UID and its namespace only. Verify ownership isolation and final removal of attempts, profile, Auth identity and execution journal. Do not remove a protective deletion journal blindly after an error.
- Limit temporary IAM privileges to the approved principal and permission; remove them after testing unless a new approval says otherwise. Shared Firebase rules affect Production even during Preview testing: compare the deployed version, record rollback references, prove compatibility, and stop before a live rules change if unexpected drift or account risk appears.
- Record the exact Git commit, environment, viewports, automated versus manual evidence, Console/Network findings, screenshots and remaining release limitations. Do not merge, alter main, or deploy Production without separate final authorization. Rate Limiting and App Check remain outside this task unless explicitly requested later.
