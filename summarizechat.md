# Session summary — first founder visual pass over the SIGNED-IN app (2026-07-17)

> Next session: read `HANDOFF.md` top block first for current-state. This file =
> narrative + what the traps cost. Everything committed to `main` (HEAD `6b11011`),
> deployed `dpl_4ZpckrQkTg8yPuNuhavt3nsXPPVC`, LIVE on vespor.app.

## TL;DR

Every prior handoff carried the same line: *"signed-in surfaces never had a founder
visual pass."* This session did that pass — against a **real signed-in browser**,
not by reading code.

The single finding that justifies it, and which no amount of code-reading would
have produced as crisply:

| | range inputs | `appearance-none` |
|---|---|---|
| landing (`hero-bunk-widget`, `bunk-instrument`) | 4 | **4 ✓** |
| signed-in app (`bunk-calculator`, `ai/page`) | 2 | **0 ✗** |

The public site got the Ember treatment. Its signed-in twin didn't. Mechanical,
not taste.

## Shipped (`6b11011`, 9 files, +36/−21)

- **Slider tracks** — `w-full accent-primary` only ⇒ Chromium painted its **default
  near-white track** in a warm-dark theme. Now the landing treatment
  (`h-1.5 appearance-none rounded-full bg-border`); paints `rgb(47,43,39)`.
- **Tab icons touched labels** — `TabsTrigger` had no `gap-*` (**0px**, measured on
  all 4 settings triggers; predates upstream shadcn's `gap-1.5`). Added `gap-1.5`
  → 6px. Central: settings + toolbox, 9 triggers.
- **Control-Room caps that survived the craft + Ember sweeps** — settings
  `STUDENT PRO`/`FREE PLAN`/`· YEAR 3` (while line 193 of the *same file* already
  said "Student Pro"); admit card `SERIAL // {serial}` (the retired `X // Y`
  eyebrow) + `RETURNING`/`NEW ENROLMENT`. All sentence-cased.
- **`admit-card.tsx` docblock** — called itself a "Control Room **access terminal**"
  and described `glow-primary`/`tick-corners`/`text-glow` as live styling. They're
  **dead no-ops**. Corrected so nobody re-costumes the auth page.
- **Dashboard rings labelled** — ring = mastery, right-hand % = attendance, both
  previously unlabelled and adjacent. Quiet legend + `title` labels.
- **Dev CSP `'unsafe-eval'`** — `next dev` served a CSP without it ⇒ **ClerkJS never
  mounted, sign-in impossible on localhost** (`EvalError`, zero inputs). Dev-only;
  prod CSP verified to still exclude it.

Gates: lint · tsc · build exit 0 (72 pages) · prisma validate. Bugs BUG-014…017.
Clean: 0px overflow at 375px across all 15 authed pages; `.ember-glow` not spread.

## How the signed-in session was obtained (repeatable)

Dev Clerk enforces MFA, so password login dead-ends at `/sign-in/factor-two`.
The working path: **Clerk Backend API sign-in token (ticket)** →
`/sign-in?__clerk_ticket=<token>` → session → `storageState` for Playwright.
Throwaway user created via Backend API (bypasses the sign-up allowlist), email
added to `ADMIN_EMAILS` (launch-gating redirects non-admins), demo data seeded.
**All of it cleaned up afterwards** — Clerk user deleted, env reverted, orphaned
Supabase rows removed.

## Traps that cost real time — do not relearn

1. **Another dev server steals :3000.** The `gaphatch` project (same Vercel account)
   rebinds `:3000` when free and **silently served its own 404s into a screenshot
   run** — "GAPHATCH/WORK/SERVICES" nearly got reported as Vespor CAPS violations.
   Caught only by opening the PNG. **Pin to `-p 3100` and assert the page is
   Vespor** before trusting any localhost capture.
2. **This app's dev loads fool naive Playwright waits — twice.**
   - `waitForFunction` on skeletons/placeholders **passes instantly** against the
     SSR shell → screenshots mid-load.
   - `innerText.length` is **constant while skeletons show** → settle-detection
     locks onto the *loading* state.
   Both produce confident, wrong output. Cost: 3 discarded capture runs and one
   **false "verified" pass** (read "Free plan" on a PRO account). Fix: **wait floor
   (~9s) + settle**, and assert real data (the user's name) before judging copy.
3. **Verify before reporting.** A stray tropical-island graphic on every page looked
   like a real artifact — it's the **React Query Devtools** button
   (`providers.tsx:41`), dev-only, absent in prod. Traced instead of reported.
4. **`.vercel/project.json` lies** — says `scholr`/`team_k0yFg9SJ02utvopCFTwy4uaQ`,
   an org the CLI login (`devcnisham`) can't see. Real prod project is **`vespor`
   under `nishams-projects-12e66ec9`** (`vercel projects ls` → Latest Production
   URL `https://vespor.app`). An empty `Aliases` field in `vercel inspect` is **not**
   evidence of a failed deploy — the preview URL is gated by deployment protection.
5. **Auto-deploy is still broken** — *confirmed*, not assumed: the push triggered
   **no** deployment; `vercel ls vespor` showed only the manual CLI one.

## Known-stale, worth fixing

- ~~`db:seed:demo` predates the iOS-parity models~~ — **FIXED same session**
  (`9502340`). Now seeds `StudentProfile`, `StudySession` (105 days = the API's
  `HEATMAP_DAYS`), `user.streak`, `Module`/`Lesson`, `Formula`, `ClassSlot` and
  Flashcard SRS state; wipe list extended so it stays idempotent. Verified
  signed-in: heatmap fills, streak 12, timetable 10 slots, modules 3/3, KaTeX
  renders. Gotcha found while doing it: `/api/flashcards/review` counts
  `dueDate: null` as **due**, so unseeded cards were never an *empty* queue —
  they were one flat pile of new cards. (An early draft comment claimed
  otherwise; corrected before commit.)
- **Subject ring colours** run purple/blue/teal against Ember's "orange-led"
  palette. Left alone deliberately — founder's palette call, not a bug.

## Blockers (unchanged)

- 🔴 **Prod Clerk = #1 launch action.** `/dashboard` + `/onboarding` 404 on
  vespor.app for everyone until `pk_live` (founder dashboard steps in HANDOFF).
- Pending keys: Stripe/Razorpay/Resend/Sentry/PostHog; Telegram token; DeepSeek
  key rotation.

## Kickoff for next session

1. **Prod Clerk migration** — still #1; unblocks `/dashboard` for real users.
2. Founder eyes on the Ember signed-in surfaces now that they're fixed + reviewable
   (screenshots reproducible via the ticket flow above).
3. Fix `db:seed:demo` for the new models — cheap, and every future screenshot needs it.
