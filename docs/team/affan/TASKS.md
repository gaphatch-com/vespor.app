# Affan — My Tasks

**My personal task list** (frontend & backend UI). Full context: [`README.md`](./README.md). Live board: [`../../project-space/`](../../project-space/README.md) · your area: [`areas/frontend.md`](../../project-space/areas/frontend.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked

## ⚠️ Launch week — read this first

**Kickoff Tue 2026-08-11, 9:00am. Hard deadline: Sun 2026-08-16, 12:00am — MVP launched, no slip.**
You own **vespor.app end-to-end** (frontend + backend) this week — full context in [`MASTER_LAUNCH_PLAN.md`](../../../../../workspace/Launch-Week-Plan/MASTER_LAUNCH_PLAN.md). Sumayya QAs and supports; Nisham gives short-block backend help only if you're truly blocked, and owns devcon.io the rest of the week — don't let a request for help turn into him doing your work.

**One thing to disregard from your own `README.md`:** it lists Manrope/Inter as the fonts. That's stale. Per `CLAUDE.md` (DEC-026), the real brand is **Bricolage Grotesque** (display/headings) + **Hanken Grotesk** (body) + Instrument Serif accents, both via `next/font`. Pull every token from `frontend/src/app/globals.css` — never hardcode hex, and don't trust hex quoted in any doc including this one.

**Also disregard the July dates below the "Done (shipped)" line** — this file was last touched 2026-07-04, before the deadline moved. Nearly everything under "Now — before MVP" and "Before Beta" below is either already done or has been absorbed into this week's dated list. Treat this week's list as authoritative.

_Updated: 2026-08-10 for launch week. MVP/Beta V1 target: Sun 2026-08-16, 12:00am._

---

## Tuesday 8/11

- [ ] **Prod Clerk keys.** Swap dev → production Clerk instance. Re-verify every screen that touches auth: sign-in, sign-up, sign-out, protected route redirects, the `(onboarding)` route group, `admin/(panel)` allowlist gate (`lib/admin-auth.ts` — Clerk email allowlist, not a separate password).
- [ ] Re-run `npm run lint`, `tsc --noEmit` (frontend + backend), `prisma validate`, `npm run build` locally — confirm the **3 unresolved CI failures noted in `REMAINING_SETUP.md`** (dated 2026-07-02) are either already fixed or fix them today. This blocks everything else in CI this week.
- [ ] Standup 9:15am: report Clerk swap status + CI status.

## Wednesday 8/12

- [ ] **One live payment path.** Turn on whichever of Stripe/Razorpay has keys ready; wire Free→Pro (₹99/mo) checkout. If neither key lands today, make the Pro paywall gracefully hide/disable rather than blocking launch — do not let a slow third-party approval hold the whole product hostage.
- [ ] Flip on WhatsApp Cloud API / Resend / Sentry / PostHog for whichever keys have landed by today — all already built "guarded" (`xConfigured()` checks per `CLAUDE.md`), so this should be config, not code.
- [ ] Confirm CI is fully green (lint + tsc + prisma validate + build) before end of day — this is the gate for everything after it.

## Thursday 8/13

- [ ] Bug burn-down: pull open items from `../../project-space/BUGS.md`, close everything Sumayya flags from her E2E pass (starting today — see her list). Target zero P0/P1 by Friday.
- [ ] Any service key that lands today (Resend/Sentry/PostHog/WhatsApp/Stripe/Razorpay) — wire it in immediately, don't batch for later.
- [ ] Design-token audit: grep for hardcoded hex across `frontend/src/components` and `frontend/src/app` — everything should resolve through `globals.css` CSS vars (`bg-primary`, `bg-secondary`, `bg-surface`, `text-muted-foreground`, `border-border`). Fix what you find.

## Friday 8/14

- [ ] Full authenticated E2E pass **with Sumayya** — sit with her (or pair async) while she runs `TEST_CHECKLIST.md` against prod; fix P0/P1s live as she finds them so nothing carries to Saturday.
- [ ] Confirm zero P0/P1 open in `../../project-space/BUGS.md` before end of day.
- [ ] Help Nisham on devcon **only after** vespor's own gates are green — don't let this become the excuse to slip your own product.

## Saturday 8/15 (buffer, ends midnight)

- [ ] Perf pass: Lighthouse ≥ 85 on key pages (dashboard, subjects, attendance); quick cross-browser check (Chrome/Safari/Firefox + mobile 375px).
- [ ] Flip `NEXT_PUBLIC_WAITLIST_MODE` to `false` — this is the literal switch from waitlist to live sign-up (`app/page.tsx` and `app/landing/page.tsx` both read it). Don't flip it until everything else on this list is actually done.
- [ ] Final CI run, final smoke test on prod, stay reachable through the night for the Sunday midnight launch.

---

## Standing reminders

- Every screen: loading + empty + error states, mobile-friendly (375px), design tokens only (no hardcoded hex). Log any bug you find in [`../../project-space/BUGS.md`](../../project-space/BUGS.md).
- **Authorization is your job, not the database's.** Prisma connects via `DIRECT_URL` (the `postgres` role) which bypasses Postgres RLS — every route handler must filter by the current user's id itself. This is the first thing to check if you touch a route handler this week.
- Schema changes go through `npm run db:migrate` — `db push`/`db:reset` are renamed `danger:*` on purpose because they point at `.env.local`, which is **production**.

## ✅ Done (shipped, pre-launch-week)
- [x] Onboarding wizard — 9 steps (mode → stream → college → branch → year → grading scale + attendance rule → term → subjects → timetable), account-provisioning on complete
- [x] App shell — sidebar / topbar / responsive layout
- [x] Subjects UI — list, progress cards, create/edit dialog, color picker; detail page (Notes/Files/Attendance/Tasks tabs)
- [x] Dashboard UI — streak, mastery, Recharts activity chart, task widget
- [x] Notes editor (TipTap) · File upload UI + storage meter · Task tracker (board + calendar)
- [x] ⭐ Attendance UI + `AttendanceRing` + `BunkCalculator` (safe-to-bunk projection), session-backed (unmarked ≠ absent)
- [x] ⭐ AI study-tools hub + flashcards + quiz + explainer + mindmap UIs + free-usage banner (now on DeepSeek)
- [x] Pricing + landing + settings + waitlist pages
- [x] Marks & GPA (`/marks`), digest v2 (`/digest`), ⌘K search
- [x] Mobile pass (responsive) + native iOS/Android core-surface parity
- [x] Streams UI: `stream-picker` (shared), settings Stream card, community stream filter + badge
- [x] Admin panel UI (Clerk-gated)
