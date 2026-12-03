# Daily Workspace Implementation Plan

> Execute sequentially in this chat using the existing workspace; preserve unrelated edits. No agents, migration, deployment, commit or push required.

**Goal:** Build a usable desktop student Daily Workspace at /workspace with responsive navigation and explicit account/preview data boundaries.

**Architecture:** Typed local model and API adapters feed a client workspace. Separate shell, academic views and daily-life/editor views. Local preview persists only a versioned preview namespace; account writes require successful API responses.

**Stack:** Existing Next/React/Clerk, bundled fonts, semantic mint tokens, lucide icons; no new dependencies.

## Tasks

- [x] Model and data: typed entities, sample dates relative to today, storage validation, request/error handling, focus clock helpers. Files: frontend/src/features/workspace/{model.ts,use-workspace.ts,model.test.ts}.
- [x] Workspace shell: entry page, auth boundary, sidebar/topbar, Today and shared form dialog. Files: frontend/src/app/workspace/page.tsx, frontend/src/features/workspace/{workspace.tsx,workspace.css,components.tsx}; permit signed-in workspace through launch gate without making it production-public.
- [x] Academic views: Plan, Subjects, Tasks, Notes, Files and Marks with functional controls and explicit unsupported boundaries. Files: academic-views.tsx, notes-view.tsx.
- [x] Focus/Life/Settings: working timer/session history, habits/expenses and honest data/account controls. Files: daily-views.tsx.
- [ ] Verify helper behavior, full tests, lint, build and schema. Exercise desktop/mobile in browser, fix observed issues, update this checklist and BUILD_PLAN/EXECUTION_PLAN with material limitations.


Local flow added on port 3001 with development-only registration flag, real Clerk widgets and workspace redirect. Production waitlist redirects remain. Verification: 216 tests, lint, build and schema checks passed. Browser verified auth screens and local task actions. Full authenticated save/upload flow and physical mobile checks remain pending; do not mark integration/launch acceptance complete. See BUILD_PLAN/EXECUTION_PLAN for boundaries.
