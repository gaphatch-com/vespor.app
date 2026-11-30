# Vespor project status

Updated 2026-11-30. This is the current status summary; older sprint checklists are historical.

## Current objective

Work on the real Vespor marketing website locally, with the founder guiding the design. Native iOS/Android feature development and backend expansion remain paused. The existing API and native source are retained.

## Repository stabilization

- Started codex/stabilize-live-site from origin/main at 1dce4ef, rather than layering newer frontend files on the older Clerk migration branch.
- Preserved the entire former working tree (including untracked files) in git stash: “Safety snapshot before repository reconciliation 2026-11-30”. Kept the earlier code archive at /private/tmp/vespor-paused-development-2026-11-28.tgz. These are local recovery copies; neither is uploaded.
- Canonical/frontend schemas now match, with the existing push-delivery/idempotency migrations from main retained. No new migration was created or applied.
- Main already supplies Node 22 CI, frontend unit tests, API contract checks and token checks. No duplicate workflow was added.
- Kept the requested port 3000 and removed the floating React Query developer button.
- Paused Firebase/waitlist-sheet experiments remain in the safety snapshot rather than being silently reintroduced. Existing environment files remain on disk and are not committed.
- Fixed task PUT subject ownership checks and scoped its response lookup to the current student. POST/PUT now reject malformed timestamps; PUT rejects blank titles. Null/empty-string clearing remains supported.
- Added 12 route regression cases, using mocked persistence/authentication; these are not live database integration tests.

## Checks

- 182 frontend tests passed across 23 files.
- Lint passed; canonical Prisma schema validated with dummy connection strings, without connecting to a database.
- Backend TypeScript check passed.
- API contract check passed: 100 documented endpoints.
- Token generation/contrast checks passed; 7 token tests passed.
- Isolated full-site production build passed (95 generated pages). Remote CI outcome is tracked on the stabilization pull request.
- Local browser smoke check passed: the full marketing homepage renders with features, pricing and waitlist links on loopback port 3000. This was not a full responsive/accessibility audit.
- Focused review of this change: no secrets/configuration migration; task write remains atomically scoped to userId; a supplied subject must also belong to that user; invalid dates stop before persistence. Full product adversarial/security review remains a pre-release gate.

## What this does not establish

Production authentication, payments, storage, email, scheduling and native offline flows were not re-certified. Existing service source does not prove keys or delivery are configured. No deployment, database migration, store submission or launch switch was requested by this stabilization.

## Next work

1. Review and merge the stabilization PR after required CI checks.
2. Continue founder-guided landing-page design; verify desktop/mobile, accessibility and Lighthouse before publishing.
3. When app development resumes, use an isolated database to verify account/attendance/tasks/files/offline flows.
4. Verify external integrations and scheduler delivery, then complete the full release security/acceptance checklist.

## Local preview

Use Node 22 or newer. `npm install`, then `NEXT_PUBLIC_SITE_MODE=full npm run dev` serves the full marketing site on port 3000. The default site mode remains unchanged for deployment. `npm run dev:local:full` is a different workflow that provisions a local Postgres database for app API development; it is not needed to preview the landing page.

If existing Clerk credentials cause a local hostname proxy loop, a public landing-only preview can run with `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY='' CLERK_SECRET_KEY='' NEXT_PUBLIC_SITE_MODE=full npm run dev`. This does not verify sign-in or authenticated APIs. Do not use the public preview as proof of account security.
