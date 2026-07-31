# Tomorrow's Work Update

**Planned work for tomorrow** — this file is regenerated daily at **00:00 IST** (see `.github/workflows/rotate-workupdates.yml`). Pulls next steps from [`HANDOFF.md`](../HANDOFF.md) and [`docs/project-space/TASKS.md`](../docs/project-space/TASKS.md). For the complete history, see [`workupdate.md`](../workupdate.md).

---

## 2026-08-01 — Saturday · **Beta V1 target date**

> **Branch state:** `feat/frontend-rebuild`, HEAD `829e260`, 28 commits, pushed and **deployed to production**. Tree clean. **Not merged to `main`** — this is a branch deploy, and merging is a decision, not a formality.
>
> **Deployed is not the same as verified.** Everything below assumes that distinction.

### 1. Do this first — the signed-in walkthrough

**Nothing from the rebuild has been run in a browser.** 28 commits across six surfaces passed lint + `tsc` + build; that proves it compiles. Clerk's Turnstile blocks headless sign-in, so no walkthrough happened.

**This is worth more than every other item on this page combined.** Precedent: the 2026-07-28 session found two defects in a real browser that reading never surfaced — a `P2002` race in `getOrCreateCurrentUser()` that 500'd on first login, and `marginSentence()` telling every student they had no attendance requirement.

Walk, signed in with an `ADMIN_EMAILS` account:

- `/dashboard` — mark a class Present inline; does the gauge move without a reload? Press it again to un-mark. Tick a task; does the row animate out (and disappear instantly under OS reduced-motion)?
- `/subjects/<id>?tab=attendance` — does the tab land right? Edit a name and colour on Overview; check the network PUT stores `subject-N`, not hex.
- `/onboarding` — answer to step 4, **refresh**, confirm "Picked up where you left off." Paint ~6 cells on the timetable grid. Finish; confirm the localStorage draft key is gone.
- `/settings?tab=integrations`, `/community`, `/marks?subject=<id>` — four states, not false empties.
- Kill the API (sign out mid-session) — every rebuilt surface must show a Retry card, never a designed-empty lie.

### 2. Two things that are wrong on the live public site right now

- **The homepage has no mobile menu.** `MarketingPage` is still what `/` and `/landing` render — Plan 07 Task 3 was to delete it and rebuild on the shared `SiteHeader`/`SiteFooter`, which already has the menu. On launch day this is the first thing a phone visitor hits.
- **Plan 07 Tasks 2 and 6** — `BunkCalculatorWide` port, `/launching-soon` onto the shared shell. 8 files still carry the `v2-landing` wrapper.

### 3. Founder decisions that block other work

| Decision | Why it is blocking |
| --- | --- |
| **Telegram → WhatsApp marketing rename** | Plan 07 Task 4 instructs it; **held deliberately**. Telegram is built and shipped (free on every plan); WhatsApp Cloud API is not connected and is Pro-gated. Renaming would point public copy at a non-functioning feature — the same mistake BUG-043/DEC-041 corrected in July. Do it when the keys land, or name both. |
| **Digest cron** | `vercel.json` is `30 1 * * *` (daily), not the hourly run DEC-035 needs — Hobby refuses sub-daily. The settings picker now says so honestly. Fix = Vercel Pro + `0 * * * *`, or an external scheduler. |
| **Lift the launch gate?** | `middleware.ts` still sends non-admins to `/launching-soon`. Do **not** lift it before item 1 is done. |
| **Merge `feat/frontend-rebuild` → `main`?** | Production currently runs a branch deploy. `main` is `526ccd4`. |

### 4. The largest remaining correctness gap

**The nine post-corpus surfaces are still unowned** — `/expenses`, `/forum`, `/friends`, `/library`, `/placements`, `/resume`, `/schedule`, `/shared-notes`, `/skills`. No plan ever covered them, and their **13 hooks still hand-roll the status swallow**. They carry the *same class of bug* fixed everywhere else this session: a failed fetch rendering as "you have nothing" instead of "we couldn't load it." Same sweep, same pattern — see RISK-21 and the Plan 01 deviation note.

### 5. Launch-day instruments

`VERSION_CHECKLIST.md` §1–§7 are untickable until the gate lifts. `docs/project-space/LAUNCH_CHECKLIST.md` stays the go/no-go gates. Keys still pending: Stripe, Razorpay, WhatsApp, Resend, Sentry, PostHog — all code-complete and guarded.
