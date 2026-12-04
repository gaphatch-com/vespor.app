# Launch readiness

## Web beta, 1 January 2027

Current target. Scope: [PRD](./Vespor_PRD_WebBeta.md). Open items on 4 December 2026:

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

## Historical: Beta V1 plan for 15 October 2026

Kept for reference. Dates, scope and some states below are out of date.

Written 2026-08-01. Ordered by *when you must start it*, not by importance —
two of these have external latency and cannot be done on the 9th.

Status legend: **BLOCKER** (students cannot be served) · **DEGRADED** (ships, but
you fly blind or a feature is dark) · **DONE**.

---

## 1. Production Clerk instance — **BLOCKER**, start first

`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in production is `pk_test`. That is a Clerk
**development** instance: hard user cap, a development banner on the sign-in UI,
and shared dev OAuth credentials.

Why it leads this list: switching requires DNS records on `vespor.app`, and DNS
propagates on its own schedule. Start it today; everything else here can be done
in an afternoon.

Steps:
1. Clerk dashboard → create a **production** instance for `vespor.app`.
2. Add the CNAME records Clerk gives you (`clerk`, `accounts`, `clkmail`, plus
   two DKIM records) to the `vespor.app` DNS zone.
3. Wait for Clerk to report all records verified.
4. Clerk production → configure the same sign-in methods as dev (email code,
   Google with **your own** OAuth client — production can't use Clerk's shared
   dev credentials). Webhooks → endpoint `https://vespor.app/api/webhooks/clerk`,
   events `user.created`, `user.updated`, `user.deleted`; copy the signing
   secret.
5. **Migrate users (DEC-054)** — dry run first, against the production DB:
   ```bash
   CLERK_PROD_SECRET_KEY=sk_live_… npx tsx scripts/migrate-clerk-users.ts
   CLERK_PROD_SECRET_KEY=sk_live_… npx tsx scripts/migrate-clerk-users.ts --execute
   ```
   It creates each student in production Clerk (passwordless, email verified,
   `external_id` = `User.id`) and points `User.clerkId` at the new id. Re-runnable.
6. In Vercel → Settings → Environment Variables → Production, replace
   `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_…`), `CLERK_SECRET_KEY`
   (`sk_live_…`) and `CLERK_WEBHOOK_SECRET`.
7. Redeploy: `vercel deploy --prod`.
8. Sign in as yourself (email code) → confirm your data is there and `/admin`
   works (`ADMIN_EMAILS` matches on verified email, so it carries over).
9. **Walk sign-up manually on `vespor.app`.** See §6 — this is the one path no
   machine has ever tested.

**Safety net — `lib/auth/clerk-relink.ts`.** `User.email` is unique, so before
this change a migrated student's first request tried to insert a duplicate row
and 500'd (the webhook too). Now `getOrCreateCurrentUser()` and the Clerk
webhook re-attach the existing row when the new Clerk user's email is
**verified** *and* the row's old `clerkId` does not exist in the current
instance (dev ids 404 against production). A live old id means a stale email,
not a migration — the relink is refused and logged (`[clerk-relink] refused`),
never handed over. So anyone the script misses still lands on their own data.

---

## 2. Error monitoring — **DEGRADED**, one hour

No `SENTRY_DSN`, no PostHog key in production. If a student hits a 500 on launch
day, nothing tells you: no alert, no stack trace, no session. You find out when
they tell you, if they bother.

The code is already written and guarded — `sentryConfigured()` / PostHog's
provider no-op until the keys exist. This is purely: create the projects, paste
the values into Vercel, redeploy.

Do this **before** launch, not after. The first hour of real traffic is when you
most need to see errors and least want to be blind.

---

## 3. Payments — decide, don't drift

No `STRIPE_*`, no `RAZORPAY_*` in production. Student Pro (₹99/mo) cannot be
sold. Razorpay in particular has a slow KYC/approval cycle — if Pro must be live
on the 10th, that application needed to be in already.

The honest options:
- **Launch free-only.** Everything works; the upgrade CTA needs to say
  "coming soon" rather than dead-ending at a checkout that 503s. Check what
  `UpgradeCta` and the Settings plan panel currently promise.
- **Delay Pro to a follow-up.** Same as above, stated publicly.

Pick one and make the copy match. The pricing page currently sells a tier that
cannot be bought.

---

## 4. Transactional email — **OFF for launch** (founder decision, 2026-08-02)

Investigated 2026-08-02. Resend is connected, but its free plan allows **one
domain** and `gaphatch.com` already occupies it, so `vespor.app` cannot be
verified without a plan upgrade. `lib/email.ts` sends from
`Vespor <hello@vespor.app>` (`EMAIL_FROM`), which would bounce.

Founder call: **ship without email.** A `RESEND_API_KEY` was created and then
deliberately **removed** from Vercel production — with a key present and the
domain unverified, every send would attempt and fail with a 403, filling logs
with errors. Without the key, `sendEmail()` no-ops cleanly, which is the guarded
behaviour the codebase is built around. The key itself still exists in Resend
(named `vespor-production`, sending-access only) if you want to switch this on.

Consequences to plan around:
- The digest cron now runs (§5) and computes correctly, but delivers nothing.
  The `/digest` screen in-app still works — that is where briefings are visible.
- **No waitlist invite mail.** If the launch plan is "waitlist members get in
  first", that promise currently has no delivery mechanism. Either send invites
  by hand from another address, or change the promise.
- No welcome or upgrade email.

To turn it on later, in order: upgrade Resend → add `vespor.app` → set its DNS
records → set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel → redeploy. Nothing in
the code needs to change.

---

## 5. Digest cron — **DONE** 2026-08-01

`CRON_SECRET` was never set in production. `authorized()` in
`api/cron/digest/route.ts` fails *closed* in production without it — correct
behaviour, but it meant Vercel's scheduler received a 401 every morning and no
briefing had ever been sent. Nothing logged, because from the app's side nothing
happened.

Fixed: secret generated and set in Vercel production, redeployed, verified —
`401` unauthenticated, `200` with the bearer token.

⚠️ Still divergent from DEC-035: the schedule is `30 1 * * *` (daily, 07:00 IST),
not hourly. Vercel's Hobby plan refuses sub-daily crons and the refusal fails the
whole deploy. On Pro, restore `0 * * * *` in `frontend/vercel.json`; otherwise
point an external scheduler at the endpoint hourly with the same bearer token.
Until then, students outside IST get their briefing at the wrong local hour.

---

## 6. The untested path — **BLOCKER for confidence**

Sign-*up* has never been verified by machine. Clerk's Turnstile cannot be cleared
headlessly, so every automated walkthrough — including 2026-08-01's, which drove
all 26 routes clean — entered through a Clerk backend sign-in **ticket**. That
bypasses the exact path every real student must take.

Walk this manually on production once §1 is done, in a private window:

1. `/` → primary CTA → sign-up
2. Complete Clerk sign-up including email verification
3. Land in onboarding; complete all nine steps
4. Confirm the dashboard shows *your* subjects, timetable and attendance
5. Confirm `/attendance` materialised session rows for the timetable you entered
6. Mark one class, confirm the bunk verdict changes

Steps 3–5 are where a first-login failure would hide: `getOrCreateCurrentUser()`
had a P2002 race on first login in July, and the fix has never been exercised by
a genuinely new account.

---

## 7. Current launch controls (reconciled 2026-11-01)

The student app is native-only. Do not restore `/dashboard` or a second root
page when changing launch configuration.

- `LAUNCH_GATE=off` admits signed-in students; any other value keeps the gate
  enabled. `ADMIN_EMAILS` and `BETA_EMAILS` admit only verified addresses while
  it is enabled. The tested implementation is `lib/auth/launch-gate.ts` and
  `launch-gate-clerk.ts`; API callers receive a structured 403 when gated.
- `NEXT_PUBLIC_SITE_MODE=full` shows the full marketing site. The default is
  the teaser site.
- `NEXT_PUBLIC_LAUNCH_STAGE` and the configured iOS/Android store URLs control
  public calls to action through `features/marketing/marketing.ts`.
- No production launch date is currently announced in the public config.

These changes require a redeploy. Verify the native sign-in and API flow before
changing production settings. The older PR #198 `LAUNCH_GATE=false` and web
root redirect implementation is superseded by these controls.


---

## What is already done

- **Database**: all 15 v2-batch tables migrated to production 2026-08-01;
  `db:diff` reports no difference. Before this, seven surfaces 500'd on every
  read.
- **The nine unowned surfaces**: rebuilt, four states each, reachable from their
  destination hubs (Plans 11–15).
- **Design**: every surface elevated within the Ember system; 26 routes driven
  signed-in with no errors, no failing API calls, no JS errors.
- **Marketing**: honest copy (no fabricated claims), one launch date source,
  every CTA through `getPrimaryCta()`.
- **CI bar**: lint zero warnings, `tsc --noEmit` clean, `npm run build` clean.
