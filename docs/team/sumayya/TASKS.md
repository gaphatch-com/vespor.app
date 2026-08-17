# Sumayya — My Tasks

**My personal task list** (Operations & Quality). Full context: [`README.md`](./README.md) + toolkit: [`TOOLKIT.md`](./TOOLKIT.md).
The team's live trackers are now **in the repo**: [`../../project-space/`](../../project-space/README.md) — `BUGS.md`, `TASKS.md`, `FEEDBACK.md`, `CHANGELOG.md`. Keep the repo ones current (mirror to your Sheets if you prefer).

**Status:** ⬜ To do · 🔄 Doing · ✅ Done

## ⚠️ Launch week — read this first

**Kickoff Tue 2026-08-11, 9:00am. Hard deadline: Sun 2026-08-16, 12:00am — MVP launched, no slip.**
You support **vespor.app full-time this week** under Affan's end-to-end ownership — full context in [`MASTER_LAUNCH_PLAN.md`](../../../../../workspace/Launch-Week-Plan/MASTER_LAUNCH_PLAN.md). You're also supporting devcon.io in parallel — see `devcon-io/sumayya/LAUNCH_WEEK.md` in that repo — if both need you the same day, default to whichever is closer to that day's milestone.

**Disregard the July dates below** — this file was last touched 2026-07-04, before the deadline moved to Sunday 8/16. Nearly everything under "Now — before MVP" and "Before Beta" has either shipped already or is folded into this week's dated list below. Your file links (`TEST_CHECKLIST.md`, `COMMUNITY_CONTENT_TRACKER.md`, `STANDUP_AND_REPORTS.md`, `EMAIL_TEMPLATES.md`, `DAILY_SCHEDULE.md`) and the repo trackers (`../../project-space/BUGS.md`, `FEEDBACK.md`) are unchanged — keep using them exactly as before.

_Updated: 2026-08-10 for launch week. MVP/Beta V1 target: Sun 2026-08-16, 12:00am._

---

## Tuesday 8/11

- [ ] **Kick off the full authenticated E2E test pass on prod** ([`TEST_CHECKLIST.md`](./TEST_CHECKLIST.md)) — sign-up → onboarding (9 steps) → subjects → notes → files → tasks → attendance + bunk calculator → AI tools (DeepSeek) → marks/GPA → digest → ⌘K search → community → settings. Time this to start once Affan confirms the prod Clerk swap (his morning task) so you're testing against real auth, not dev keys.
- [ ] Log every issue in [`../../project-space/BUGS.md`](../../project-space/BUGS.md) with the next `BUG-###`, severity, screenshot.
- [ ] Standup 9:15am: report E2E pass status + any P0/P1 already found.

## Wednesday 8/12

- [ ] Continue the E2E pass — cover whatever payment path Affan turns on (Stripe or Razorpay); confirm the Free→Pro checkout actually completes, or confirm the paywall gracefully hides if neither key is ready yet.
- [ ] **Community content**: gather notes + past papers for 1–2 launch colleges ([`COMMUNITY_CONTENT_TRACKER.md`](./COMMUNITY_CONTENT_TRACKER.md)); quality-check + organize; target 100+ verified files.
- [ ] Upload + tag with the right **stream** (Engineering / Medical) — community stream filter + badge is live.
- [ ] Daily standup summary ([`STANDUP_AND_REPORTS.md`](./STANDUP_AND_REPORTS.md)); update the trackers.

## Thursday 8/13

- [ ] Full regression pass across both onboarding modes/streams (Engineering + Medical) — this is the day Affan is doing his bug burn-down, so file everything you find early in the day so he has time to close it.
- [ ] Re-test anything Affan marks fixed in `../../project-space/BUGS.md`; confirm closed, don't just trust the commit message.
- [ ] Keep pushing community content toward the 100+ verified file target.
- [ ] Support inbox replies ([`EMAIL_TEMPLATES.md`](./EMAIL_TEMPLATES.md)); log feedback in [`../../project-space/FEEDBACK.md`](../../project-space/FEEDBACK.md), group by theme; flag any pattern to Nisham/Affan same day.

## Friday 8/14

- [ ] **Paired E2E pass with Affan** — sit with him (or pair async) running `TEST_CHECKLIST.md` against prod one more time, top to bottom; he fixes P0/P1s live as you find them.
- [ ] Confirm zero P0/P1 open in `../../project-space/BUGS.md` by end of day — this is the actual release gate, not a nice-to-have.
- [ ] Release-readiness checklist: waitlist/launch email drafted and ready ([`EMAIL_TEMPLATES.md`](./EMAIL_TEMPLATES.md)), community content verified, demo account content confirmed with Nisham.
- [ ] Friday weekly report — both products this week, not just vespor.

## Saturday 8/15 (buffer, ends midnight)

- [ ] Final smoke test on prod, fresh browser/no cache — sign-up through core flows one more time.
- [ ] Confirm `NEXT_PUBLIC_WAITLIST_MODE=false` actually flips the site from waitlist to live sign-up once Affan does it — verify as an outside observer, don't just take his word.
- [ ] Send/schedule the launch email once everything else is green.
- [ ] Stay reachable through the night for the Sunday midnight launch — first responder for anything Sumayya-shaped (content, copy, user-facing confusion) while Affan/Nisham handle code.

---

## Standing reminders

- Test each newly-finished feature the same day it lands → log bugs immediately, don't batch.
- You do not touch code or infra — if something's broken, that's Affan's (or Nisham's, for devcon) fix; your job is finding it, describing it precisely, and flagging it early enough it doesn't become a Saturday-night surprise.
- Daily standup summary every day this week, not just when something's wrong.

## ✅ Done
- [x] First test passes of sign-up + onboarding + core flows (fed the bug list — BUG-001…013)

> Daily rhythm: [`DAILY_SCHEDULE.md`](./DAILY_SCHEDULE.md). Your Bug Log / Feedback / Progress templates in this folder are the *format*; the **repo `project-space/`** files are the shared record now.
