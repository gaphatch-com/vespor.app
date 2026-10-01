# Vespor — Web Access Control and Launch Readiness (Phase 5)

Date: 2026-09-30 · Status: draft for founder review · Depends on: all earlier phase specs of 2026-09-30

## 1. Goal and decisions

Get from "built" to "in the stores": stop the web student app from competing with the native apps, configure and verify every production service, meet store requirements, and run the launch safely. Payments remain an open decision gate.

| Decision | Choice |
|---|---|
| Web dashboard | Strip only after both iOS and Android ship, and even then **hide, do not delete**: an access flag sends non-admins to the marketing site; code stays |
| Deferred v2 API routes and DB models (forum, friends, study groups, career, expenses, AI chat, mind maps, bots) | Kept, untouched |
| `mobile-native/` (legacy iOS, referenced by no code) | Tag then delete, only with explicit founder confirmation at the time |
| Payments | Not designed here; decision gate in §7 |
| Deletion of production data (65 seeded universities, tables) | Out of scope; needs its own approval |

## 2. Current state (facts from the repo)

- `frontend/src/app/(dashboard)`: 35 files, about 5.9k lines across 25 route trees; `features/` holds about 22k lines, `components/` about 4.8k, `lib/` about 3.3k. Admin panel is `app/admin/(panel)` (moderation, sales, waitlist). Auth pages `(auth)/sign-in|sign-up`; web onboarding `(onboarding)/onboarding`.
- `middleware.ts` is deny-by-default with a launch gate (reworked in Phase 2 to `LAUNCH_GATE` and `BETA_EMAILS`).
- Auth is the Clerk **dev** instance. Git auto-deploy to Vercel does not fire; deploys use `vercel deploy --prod`.
- Guarded services not yet connected: Stripe, Razorpay, WhatsApp, Resend, Sentry, PostHog; FCM added in Phase 2.
- `.vercelignore` excludes `docs/`, `mobile-native/`, `android-native/`, `ios-native/` from uploads (file-count limit).
- CI runs lint, `tsc`, `prisma validate`, build, report-only `npm audit`. No native jobs.
- Rate limiting and the Clerk user cache are per serverless instance, not distributed.

## 3. Web access control

- New env `WEB_APP_ACCESS=admin|all`, default `admin`. Logic in `lib/auth/web-access.ts`, called from `middleware.ts` after the launch gate.
- With `admin`: a signed-in user who is not in `ADMIN_EMAILS` and requests any `(dashboard)` route or `/onboarding` is redirected to `/get-the-app`. Signed-out visitors keep the current sign-in redirect. `/api/*` is never affected (native apps need it).
- New public page `/get-the-app`: mascot, short explanation ("Vespor lives on your phone"), CTA from the Phase 4 stage config (waitlist now; store badges later). Added to `isPublicRoute` and `isLaunchWhitelist`.
- `/sign-up` redirects to `/waitlist` (while `LAUNCH_STAGE` is `waitlist`) or `/get-the-app` (later). `/sign-in` stays for admins.
- Setting `WEB_APP_ACCESS=all` restores today's behavior instantly. No code is deleted; deletion, if ever wanted, is a separate later project with its own spec.
- Admin panel stays on web, restyled to Mint only if cheap; not required for launch.

## 4. Production services

Each item is configuration plus a verification step; code already exists and is guarded.

| Service | Action | Verify |
|---|---|---|
| Clerk | Create production instance; set `pk_live`/`sk_live` in Vercel; update the native apps' publishable keys (`project.yml` `CLERK_PUBLISHABLE_KEY`, Android `gradle.properties`); configure allowed origins and redirect URLs for `vespor.app`; disable providers not needed | Sign in on iOS, Android, web admin against production; webhook `webhooks/clerk` signature check passes |
| Clerk social login | List enabled providers. If any third-party login (Google etc.) is offered on iOS, Apple requires Sign in with Apple too; either add it or restrict to email and phone | Provider list recorded in the launch checklist |
| Vercel | Fix Git auto-deploy for `main`; set all env vars in Production; confirm `.vercelignore`; confirm crons block is gone (Phase 2 moved scheduling to GitHub Actions) | A push to `main` deploys; `vercel inspect --logs` clean |
| Resend | Domain verification (SPF, DKIM), `RESEND_API_KEY`, `RESEND_FROM` | Digest email delivered to a test inbox; user text passes `escapeHtml()` |
| FCM and APNs | Firebase project, service-account JSON, APNs auth key uploaded | Push to a real device from `/api/cron/reminders` and digest |
| Sentry | Web DSN, native SDK decision (Sentry Cocoa/Android or Firebase Crashlytics), source maps | A forced test error reaches the dashboard on each platform |
| PostHog | Keys; web events from Phase 4; native events optional | Events visible in project |
| Supabase | Confirm plan, connection limits vs serverless concurrency (pooler in use), backups and point-in-time recovery | Restore drill on a scratch project |
| GitHub Actions | `CRON_SECRET` and `APP_URL` secrets; workflows for digest hourly and reminders every 10 minutes | Runs observed for 24 h; `PushDelivery` shows no duplicates |
| DNS and domain | `vespor.app` primary; no other domains in use | HTTPS, HSTS, redirect from Vercel aliases |

Migrations: production schema changes go through `npm run db:deploy` only, after a `db:diff` check, with founder approval at run time. Never `db push`; `frontend/.env.local` points at production.

## 5. Store readiness

| Item | iOS (App Store) | Android (Play) |
|---|---|---|
| Developer account | Apple Developer Program, team `W5Y853TQYX` | Play Console account |
| Listing | Name, subtitle, description, keywords, screenshots (real, from Phase 3), icon, support URL (`/support`), privacy URL (`/privacy`), marketing URL | Title, short and full description, screenshots, feature graphic, icon, support and privacy URLs |
| Privacy disclosures | Privacy manifest and App Privacy nutrition labels (email, name, academic data, usage data, photos for scan, diagnostics) | Data safety form (same data categories, encryption in transit, deletion path) |
| Account deletion | In-app path from Phase 2 (`DELETE /api/user/me`) reachable in Me | Same, plus a web URL for deletion requests on `/support` |
| Permissions text | Camera, photo library, notifications, microphone (voice notes) usage strings | Runtime permission rationale strings |
| Content rating | Age rating questionnaire | IARC questionnaire |
| AI disclosure | State that AI features send user content to a third-party model provider (DeepSeek) in the privacy policy and in-app before first use | Same |
| Testing tracks | TestFlight internal, then external beta | Internal testing, then closed testing (Play requires a closed test with testers before production for new personal accounts; check current rule at submission time) |
| Payments | Guideline 3.1.1: digital subscriptions must use in-app purchase; see §7 | Play Billing required for digital subscriptions |

Privacy policy update (text change, needs founder and legal review): push notifications, camera and photo use, AI processing by a third party, retention and account deletion, and India's DPDP Act consent and deletion rights. `/privacy`, `/terms`, `/refund` currently restyled only in Phase 4; content changes happen here.

## 6. CI, monitoring, cost guards

- CI additions: Android job (JDK 21, `./gradlew assembleDebug` and unit tests); iOS job on a macOS runner (`xcodegen generate`, `xcodebuild build`, unit tests) if runner minutes allow, otherwise a documented local pre-release check; `scripts/api-contract-check.mjs` (Phase 2); `scripts/check-contrast.mjs` (Phase 1); existing gates unchanged.
- Monitoring: uptime check on `/` and an authenticated health route; Sentry alert on error-rate spike; alert when `AiUsageLog` token sum passes 80% of `AI_TOKEN_BUDGET`; GitHub Action failure notification for the cron workflows.
- Rate limiting: the in-memory limiter does not bound abuse across instances. Before public launch, measure expected concurrent instances; if more than a handful, move the `RATE_LIMITS` buckets and the Clerk user cache to a shared store (Upstash Redis fits Vercel), keeping the same `checkRateLimit()` signature so no route changes.
- DeepSeek dependency: keep `deepseek-v4-flash` as the live model (`DEEPSEEK_MODEL` in `.env.local`); the single-file client makes provider swap cheap if outage or pricing changes.

## 7. Payments decision gate (not designed here)

Founder deferred the payment rail. Launch needs one of:
1. Store IAP (StoreKit 2 / Play Billing) through RevenueCat, webhook updating `Subscription` and plan; keep web Razorpay/Stripe for marketing-site buyers.
2. Store IAP only; retire web billing.
3. Ship Pro hidden or free during beta and decide later; the Pro upgrade sheet shows "coming soon".
Razorpay UPI in-app is not recommended (store policy rejection risk). Whichever is chosen gets its own spec and plan; nothing in Phases 2 to 4 blocks it. `billing/*` and the Stripe and Razorpay webhooks stay as they are.

## 8. Docs and repo cleanup

- Rewrite `CLAUDE.md`: new direction (mobile-first, marketing plus API on web), Mint tokens and file locations (retire the "Two palettes" and Ember notes), new env vars, new commands, status notes replaced.
- Update or replace: `docs/PLATFORMS.md`, `docs/BUILD_PLAN.md` phases, `docs/lifecycle/*`, `docs/project-space/*` (TASKS, DECISIONS, RISKS, CHANGELOG, WORKLOG), `workupdate.md`, `ios-native/README.md`, `android-native/README.md` and `HANDOFF.md`, `README.md`, `.claude/agents/*` references to `mobile-native`.
- Record decisions as DEC entries: mobile-first, Mint rebrand, launch-gate flag, GitHub Actions cron, FCM v1, hide-not-delete web, payments deferral.
- Tag `pre-web-strip` is not created (nothing is stripped). `mobile-native/` removal, if confirmed: tag `pre-mobile-native-removal`, then delete, and update `.vercelignore` and docs.

## 9. Quality gates before public launch

Run in this order; each must be clean or its findings triaged:
1. `npm run lint`, `tsc --noEmit` (frontend and backend), `prisma validate`, `npm run build`, `npm run db:diff`.
2. `/code-review high` on the full program diff, then `/security-review`.
3. Manual security checklist (CLAUDE.md focus): every new route filters by `userId` (IDOR); webhook signatures (Clerk, Stripe, Razorpay, WhatsApp, Telegram); no secret in a `NEXT_PUBLIC_` variable (new ones are `LAUNCH_STAGE`, store URLs only); AI rate-limit bypass; cron endpoints closed without `CRON_SECRET` in production; account deletion cannot delete another user; push token rebinding cannot leak notifications; idempotency keys scoped per user.
4. End-to-end walkthrough on real devices, production Clerk, production-like env: onboarding, mark attendance offline then reconnect, receive class push, add widget, scan a note, AI explain, delete account.
5. Accessibility audit of both apps: VoiceOver and TalkBack, Dynamic Type and font scale, contrast script.

## 10. Launch sequence and rollback

1. Beta: `LAUNCH_GATE=on`, `BETA_EMAILS` populated, TestFlight and Play internal; `LAUNCH_STAGE=waitlist` (or `beta` with TestFlight/Play links).
2. Soft launch: stores approved; `LAUNCH_GATE=off`; `LAUNCH_STAGE=live`, `NEXT_PUBLIC_IOS_URL` and `NEXT_PUBLIC_ANDROID_URL` set; notify waitlist through Resend (respect suppression and consent).
3. Watch for 72 h: error rate, AI spend, cron duplicates, rate-limit 429s, support inbox.
4. Rollback: `LAUNCH_GATE=on` returns the API to admin and beta users; `LAUNCH_STAGE=waitlist` removes store links; app versions can be pulled from sale in each store console; DB migrations are additive so no data rollback is needed.

## 11. Risks and open items

- **Payments undecided** can block store approval or monetization; see §7.
- **Sign in with Apple** requirement depends on enabled Clerk providers.
- **Store review timing** is outside our control; submit early for TestFlight review.
- **Production Clerk migration** invalidates dev-instance users; only test users exist today, but the native apps must be rebuilt with the new publishable key.
- **Per-instance limiter** is the main scale risk; mitigation in §6.
- **GitHub Actions cron** lag and the 60-day inactivity disable; a heartbeat alert covers it.
- **Founder-owned inputs:** Apple and Google accounts, Firebase project, APNs key, Resend domain, production Clerk, legal review of policy text.
- **Hidden web dashboard** keeps ~35 pages of code to maintain against changing APIs; accepted, revisit deletion after launch.

## 12. Next step

Program design is complete: five specs (Phases 0 to 5). Next is implementation. Recommended build order: Phase 2 slice one (launch gate and contract), Phase 4a and 1 tokens in parallel with Phase 3a, then continue by slice; each slice gets an implementation plan from the writing-plans skill before code.
