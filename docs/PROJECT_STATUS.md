# Vespor project status

Updated 2026-12-04. This is the current status summary; older sprint checklists are historical.

## Web beta, 1 January 2027

Scope: [PRD](./Vespor_PRD_WebBeta.md) and [TRD](./Vespor_TRD_WebBeta.md). Mobile app follows on 31 January 2027. PR #250 hid file upload and AI tools from the web beta; it is merged, and no deployment of it is recorded here.

| Blocker | Detail |
| --- | --- |
| Web sign-up | `/sign-up` redirects to `/waitlist` in production |
| Onboarding | PR #252 merged, not deployed; `/onboarding` still closed in production |
| Student pages | `/workspace` flows to validate (VAS-59) |
| Account relink and uninvited denial | Not verified on production (VAS-8) |
| Account deletion | No delete control found in the web workspace |
| Legal pages | Still mention AI and uploads; not lawyer reviewed |
| Monitoring | PostHog and Sentry not verified live |
| Scheduled jobs | Workflow fails: `CRON_SECRET` GitHub secret is empty |

## Web onboarding rebuild — December 4

Web onboarding is rebuilt at `/onboarding` on branch `feat/web-onboarding` (not deployed; the route stays retired in production, and the workspace redirect to it runs in development only). `npm run build` passed. Walked in a browser against a local database with the dev sign-in bypass: full setup saved two subjects and two classes bounded to the term dates; quick setup saved one subject with no term or classes; skipping the term removed the timetable step; invalid year, end date, credits and class time blocked Continue; the draft survived a reload; reloading onboarding with subjects present went to `/workspace`; no horizontal scroll at 320px on the screens checked. Not verified in a browser: the `/workspace` to `/onboarding` redirect (the local server had no Clerk key, so the workspace ran as a preview), double-tap protection, and a signed-in production-like session.

## Sprint 2 verification and release readiness — December 4

Sprint 1 closed on December 4 with all seven issues Done. Sprint 2 is active December 4–18 (IST), using the same two-week duration, on the [Vespor board](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234). [VAS-8](https://gaphatch.atlassian.net/browse/VAS-8) is In Progress and is the first high-priority work item by board rank.

Production sign-in returned HTTP 200, signup redirected to the waitlist, and signed-out file and attendance APIs returned HTTP 401. All 20 focused launch-gate and account-relink tests passed. The approved Google-backed Clerk account opened the production dashboard. Clerk sign-out cleared access to the account API. Production email sign-in passed after code entry. The protected account endpoint returned the expected account and a Clerk ID. A read-only check confirmed exactly one app row for the verified QA email, linked to the current production Clerk ID and retaining subject records. Signed-in beta denial and a controlled before-and-after legacy relink remain open. The documented demo fixture has one production database row with five subjects and no matching production Clerk identity. Mailbox access was confirmed and the baseline captured the app user ID and all five subject IDs. Clerk still showed the email verification form after the signup attempt, and the demo production identity was absent. Beta denial and relinking verification are pending completed signup.

Rechecked December 4 at about 14:57 IST: the 20 gate and relink tests passed. Signed out on `vespor.app`, `/sign-up` redirected to `/waitlist`, `/dashboard`, `/subjects` and `/attendance` redirected to `/launching-soon`, the user, files and attendance APIs returned 401, and a bad Clerk webhook signature returned 400. The founder decided to use only their own account, so no demo user was created in Clerk Production. Signed-in beta denial (403 `launch_gate`) and the controlled before-and-after legacy relink remain unverified on production.

## Marketing homepage release QA — December 4

The founder approved both previews for [VAS-24](https://gaphatch.atlassian.net/browse/VAS-24). [PR #247](https://github.com/gaphatch-com/vespor.app/pull/247) merged at `01466b1` after all checks passed, including the dependency audit after updating transitive DOMPurify to 3.5.1. VAS-24 is done.

[VAS-21](https://gaphatch.atlassian.net/browse/VAS-21) is Done. Vercel promoted the merged build at `01466b1` to `vespor.app` and `app.vespor.app`. The rollback target is `dpl_AZKsyCh8euTb5SwmZCUUgnb6itfR`. [Vercel deployment](https://vercel.com/nishams-projects-12e66ec9/vespor/CdCYfDSreYG1eA3TfX2y69rfvoPP).

Live Chromium checks passed at 1440, 390, and 320 px for homepage layout, pricing, canonical metadata, and signup routing. Keyboard skip navigation passed on desktop and mobile, and the public privacy and terms pages returned HTTP 200. A Google-verified live waitlist submission showed the confirmation and one matching registration in the admin view after reload.

Production Lighthouse performance was 97 on desktop and 98 median on mobile (78, 98, 99) against the target of 85. The two isolated mobile reruns had a 1.4 s Largest Contentful Paint. Accessibility scored 100 on both desktop and mobile.

## Marketing homepage verification — December 4

[VAS-24](https://gaphatch.atlassian.net/browse/VAS-24) finishes the current homepage by stacking the pricing cards below 360 px and using the launch-stage CTA label and destination in the footer. The existing layout and copy were used for the desktop and mobile review.

The full-site production build passed Chromium checks at 1440, 390, and 320 px for overflow, hero images, feature and pricing links, mobile menu focus and Escape, and navigation to the waitlist. Lint, build, Prisma validation, and 227 frontend tests passed.

## Sprint 1 and lifecycle backlog — December 3

Sprint 1 was originally scheduled for December 3–17 (IST). The [Vespor board](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234) contains the website iteration (VAS-24), stabilization PR (VAS-25), Clerk DNS (VAS-5), production cutover (VAS-6), webhook verification (VAS-7), and restoring workspace attendance marks (VAS-63).

- [PR #237](https://github.com/gaphatch-com/vespor.app/pull/237) initially failed the build because three imported stylesheets were missing. Commit `826f720` restores the missing files. [Replacement CI](https://github.com/gaphatch-com/vespor.app/actions/runs/47057754647) passed. [VAS-63](https://gaphatch.atlassian.net/browse/VAS-63) fixes attendance reload using saved session records from the existing account-scoped day endpoint. The workspace restores present, absent, and cancelled marks by slot. The production build redirects both workspace routes to the launch page and keeps registration on the waitlist. Reopening student web routes requires the acceptance work in [VAS-59](https://gaphatch.atlassian.net/browse/VAS-59). The final [GitHub CI run](https://github.com/gaphatch-com/vespor.app/actions/runs/47059315240) passed, and PR #237 merged into main at `9118727`. Production rollout is tracked separately.
- Public DNS returned Namecheap nameservers and no CNAME answers for the five required Clerk records. Registrar access is needed before DNS writes and the coordinated Vercel cutover.
- The public website footer uses the launch-stage CTA label so store links display “Get the app” when configured. The change is local. Lint, the production build, Prisma validation, and five marketing tests passed.
- The [lifecycle backlog](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234/backlog) now has 11 epics and 53 tasks. The new epics cover foundation and onboarding (VAS-28), student workspace (VAS-35), AI study tools (VAS-29), community (VAS-33), launch and post-launch operations (VAS-36), and deferred Phase 2/3 work (VAS-31). Existing implementation stays subject to verification before tasks are closed.

## Production deployment — December 3

[VAS-64](https://gaphatch.atlassian.net/browse/VAS-64) shipped in [PR #240](https://github.com/gaphatch-com/vespor.app/pull/240), merged at `c0dd33d`. Vercel promoted [deployment dpl_D1nkiMAej2WjkbszLEuz1k4HXnj2](https://vercel.com/nishams-projects-12e66ec9/vespor/D1nkiMAej2WjkbszLEuz1k4HXnj2) to both `vespor.app` and `app.vespor.app`. The build includes PR #237. The previous deployment, `dpl_7BA3eQFNQr8TjgCU8DZpH4DVvB8U`, is the rollback target.

Upload reservations stay private until the object is stored. On the owner's next upload after 15 minutes, stale reservations are cleaned up and quota is released after storage confirms cleanup. Seven focused tests exercised interruption, failed cleanup, quota, and a concurrent delete. All 228 frontend tests, lint, build, Prisma validation, API contract, and PR CI passed.

Live checks confirmed homepage and waitlist returned 200, workspace and signup redirects remained in place, and signed-out file and attendance endpoints returned 401. The upload race tests ran outside production.

Public DNS still has none of the five Clerk CNAMEs. Namecheap access is needed before production key cutover or webhook verification. Vercel Production does not have `CLERK_WEBHOOK_SECRET`.

## VAS-64 upload release fix — December 3

[VAS-64](https://gaphatch.atlassian.net/browse/VAS-64) keeps quota reservations private until object storage confirms an upload. File lists, search, download, and deletion use the published record. An interrupted upload remains reserved for at least 15 minutes. On the owner's next upload, expired reservations are cleaned in batches, and quota is released once storage confirms cleanup.

The focused regression tests cover interrupted storage calls, cleanup failures, quota accounting, and a concurrent delete before publishing. This change requires no database migration.

## Beta V1 release

The Jira [Beta V1 release](https://gaphatch.atlassian.net/projects/VAS/versions/10039) is unreleased and has no release date. Its Fix Version tracks Sprint 1 and Sprint 2 work, plus backlog tasks for app foundation, student workflows, AI study tools, community, production readiness, beta rollout, and immediate production smoke tests. Deferred integrations and native release work, Phase 2/3 planning, and ongoing post-launch operations stay in the lifecycle backlog.

## Clerk production DNS — December 3

[VAS-5](https://gaphatch.atlassian.net/browse/VAS-5) is done. Saved all five production Clerk CNAMEs in Namecheap. Clerk verified both authentication CNAMEs and all three email CNAMEs. Added Clerk's monitoring-only `_dmarc` TXT record (`v=DMARC1; p=none;`) after confirming no existing DMARC policy. Public resolvers now serve it. Verified TLS on `clerk.vespor.app` and `accounts.vespor.app`, including the account portal sign-in screen in a browser.

[VAS-6](https://gaphatch.atlassian.net/browse/VAS-6) and [VAS-7](https://gaphatch.atlassian.net/browse/VAS-7) are done. Vercel Production uses its dedicated Clerk keys and webhook signing secret on deployment `dpl_AZKsyCh8euTb5SwmZCUUgnb6itfR` from `2af0a0b`. Preview retains its development keys. On December 4, verified the completed Google portal sign-in via the authenticated Vespor user API. Clerk's signed Production `user.created` delivery `01M8Y3086YM4G83HQJZP2QEGM2` carried the same Clerk user ID and returned HTTP 200 with `received: true`. The invalid-signature check returned HTTP 400. On December 4, revoked the original never-used `Vercel Production` key after Clerk email verification and confirmed the active `Vercel Production Runtime` key remains listed.

## External service setup — December 2

Founder authorized production Clerk setup using the free plan and the existing
server-side beta gate, plus Google prerequisites and both GA4 and PostHog.

- Created the default Clerk production instance for `vespor.app`:
  `ins_3MuMs5DDQbs6syxXDITboyX8swW`. Cloning development was blocked by the paid
  Allowlist feature; development configuration was left intact.
- Created production webhook `ep_3MuN2SYC5m91DejCf1f0e9uRKIq` targeting
  `https://vespor.app/api/webhooks/clerk`, subscribed only to `user.created`,
  `user.updated`, and `user.deleted`. Signing secret is not yet installed in
  Vercel; delivery has not been tested. No live Clerk key swap or deploy occurred.
- Clerk domain remains unverified. Required CNAMEs: `clerk` →
  `frontend-api.clerk.services`; `accounts` → `accounts.clerk.services`;
  `clkmail` → `mail.og4fnwow22t5.clerk.services`; `clk._domainkey` →
  `dkim1.og4fnwow22t5.clerk.services`; `clk2._domainkey` →
  `dkim2.og4fnwow22t5.clerk.services`. Clerk also displays `_dmarc` TXT
  `v=DMARC1; p=none;`; inspect any existing DMARC policy before changing it.
- Google Cloud project `vespor-600b6` already has production OAuth audience and
  Vespor branding/home/privacy/terms URLs. Existing auto-created client belongs
  to Firebase. Created a separate web client named `Vespor Clerk Production`,
  redirect `https://clerk.vespor.app/v1/oauth_callback`, after explicit approval.
  Stored its client ID/secret in the Clerk production Google connection; saved
  the configuration and verified the connection reports Enabled. End-to-end
  sign-in remains pending DNS and the coordinated production key cutover.
- GA4 property `565442240` exists with measurement ID `G-1LHYSKBBH4` and reports
  no website data received. Declined optional Google email subscriptions at the
  founder's request. No tracking code or deployment added.
- PostHog account is accessible; active project `774541` is named `Default
  project` and displays no events. Production PostHog variables remain absent.
- Search Console opens its property setup screen; domain verification pending.
- Vercel production already has Resend credentials/sender, cron secret,
  Firebase web config, Supabase, Clerk development keys, DeepSeek, and Groq.
  Configuration presence does not establish delivery or end-to-end health.
- Before live auth cutover, coordinate native release configuration: iOS
  `project.yml` and Android `gradle.properties` still embed the development
  publishable key. Native feature work remains paused.
- Confirmed Namecheap is the DNS provider. Its browser session requires login;
  no DNS changes have been made.
- Created and read back the [Vespor Jira backlog](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234/backlog)
  through the Atlassian integration: four epics (`VAS-1`–`VAS-4`) and nineteen
  child tasks (`VAS-5`–`VAS-23`), all To Do with descriptions, acceptance
  criteria, priorities and current/deferred labels. Epics cover production auth,
  analytics/observability, website/production readiness, and deferred/native
  integrations. No sprint was started or completion claimed for unverified work.

Next: sign into Namecheap, finish Clerk DNS,
install the production keys and webhook secret together, verify beta gating and
user sync, and then validate native authentication and analytics delivery.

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
