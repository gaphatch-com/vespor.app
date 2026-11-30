# Daily Workspace desktop design

Founder selected “daily workspace” after the light/mint desktop proposal. Build an academic day workspace with a fixed compact sidebar, warm neutral canvas, mint indicators, typographic hierarchy and a right-hand focus/habit rail. Responsive mobile navigation must expose the same tools; no desktop QR handoff. Preserve marketing and unrelated security/planning work.

Use /workspace as the new student entry point. Existing authenticated API handlers are retained. With configured Clerk, require a signed-in identity and keep component state scoped to that identity. Without configured Clerk in local development, use a clearly marked device-only design preview with browser persistence. Do not present preview changes as synced/account data. Production without auth must fail closed.

Daily overview, weekly class plan, subjects/attendance summary, tasks, notes, files, manual marks display, focus history, habits/expenses and settings form the navigation. Prioritize functional core loops and truthful pending/error/empty states. No AI, community, payments or invented trial limits. Existing API omissions and service configuration failures remain visible, not fabricated empty success.

Reuse bundled fonts and semantic mint tokens; sidebar wordmark and notebook-like day schedule provide identity. White panels, fine rules, restrained shadows, large greeting, small uppercase date labels; use mint for primary action, coral only for overdue/low attendance. Respect reduced motion and keyboard focus. Data views and forms are split from persistence and visual shell.

Verification: persistence/date/focus helpers unit tests; lint/build/schema validation; browser desktop/mobile smoke checks for navigation and add/complete/persist workflows. This is not full beta release/capacity acceptance.
