# Tomorrow's Work Update

**Planned work for tomorrow** — this file is regenerated daily at **00:00 IST** (see `.github/workflows/rotate-workupdates.yml`). Pulls next steps from [`HANDOFF.md`](./HANDOFF.md) and [`docs/project-space/TASKS.md`](./docs/project-space/TASKS.md). For the complete history, see [`workupdate.md`](./workupdate.md).

---

## 2026-07-29 — Wednesday

> **First action of the day: `vercel deploy --prod`.** `bb7ecc8` (habit tracker) went live yesterday, but `main` has moved past it — the marketing-copy fix (`2431b8c`) and every doc commit after it are **not** on production. Until you ship, `/pricing` still lists a **Telegram bot as a Free-tier perk** and both bots as Pro perks, all of which return 503 (BUG-043). That is the one thing on this page a visitor can see. Habit tracker is already live; this is about the copy fix.
>
> **Then walk `VERSION_CHECKLIST.md`** — the launch instrument now, ~74 boxes organised by what a student does. §1–§7 are untickable until the launch gate lifts (#158), so lifting the gate is what unblocks the rest of the week.
>
> `DEEPSEEK_MODEL` is **settled** — `deepseek-v4-flash` on production + preview, type `encrypted`, verified by `vercel env pull`. The earlier "AI has been broken for four days" claim was **retracted** (BUG-041, DEC-042); do not re-open it.

### Track A — Deploy (first; everything else waits on it)

| Priority | Task                                                       | Where                  | Notes                                                                                                                                                                                                                                                                                                                     |
| -------- | ---------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴       | **Deploy `main` to production** — `vercel deploy --prod`   | deploy                 | `c4f4c14` is live; `main` is `2431b8c`. Git auto-deploy does not fire. **Then verify on the live site** that `/`, `/pricing`, `/features`, `/waitlist` and the footer no longer advertise the WhatsApp/Telegram bots (BUG-043) — that is the point of the ship. Smoke-test `/onboarding`, `/marks`, `/digest` and ⌘K too. |
| 🔴       | **Walk `VERSION_CHECKLIST.md` §1–§7 on production**        | `VERSION_CHECKLIST.md` | The actual go/no-go. Blocked on the launch gate (#158) — lift or widen `ADMIN_EMAILS` first, per its §9. Every box is deliberately unticked: "built and deployed" is not the same claim as "works for a student".                                                                                                         |
| 🟢       | **Re-run the branch catch-up**                             | git                    | The six per-area branches were fast-forwarded to `3f2ee38` yesterday and already lag `2431b8c`. `git merge --ff-only origin/main` per branch — never a plain merge; they are meant to be pure views of `main`.                                                                                                            |
| 🟡       | **Decide #157 — the 65 seeded universities in production** | Supabase               | Founder call, not a command: the FK is `onDelete: SetNull`, so deleting blanks `universityId` on existing profiles **and** community files. Leaving them is defensible.                                                                                                                                                   |
| 🟡       | **#160 — `weekStartDay` / `country`**                      | `StudentProfile`       | Wire them into the wizard or mark them deliberately inert. Still read by nothing after the wizard grew to nine steps.                                                                                                                                                                                                     |

### Track B — The surfaces still never walked in a browser

| Priority | Task                             | Where                 | Notes                                                                                                                                                                                                                                                    |
| -------- | -------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴       | **`/marks` + CSV import**        | `/marks`              | Add internal + external assessments, confirm the total stays blank until both are graded; edit subject credits, confirm CGPA does **not** move. Import `SAMPLE_CSV`, break a subject name, confirm the row is skipped with a reason rather than guessed. |
| 🟡       | **Digest cron**                  | `/api/cron/digest`    | `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/digest?dry=1`. Confirm 401 without the header, `wrong-hour` off-hour, `already-sent` on a same-local-day re-run, empty digests suppressed.                                         |
| 🟡       | **⌘K search + `/digest` screen** | `AppShell`, `/digest` | Palette opens, results scope to the signed-in user, settings panel round-trips.                                                                                                                                                                          |
| 🟢       | **#159 — sign-up submit path**   | `/sign-up`            | Still unverified by machine; Clerk's Turnstile blocks headless E2E. Needs a human click-through or a Turnstile test key.                                                                                                                                 |

### Track C — Launch gates (two separate switches, both must flip)

| Priority | Task                                     | Where                            | Notes                                                                                                                                                    |
| -------- | ---------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🟡       | **#158 — lift or widen the launch gate** | `middleware.ts` / `ADMIN_EMAILS` | Non-admin signed-in users are redirected to `/launching-soon`, so onboarding is unreachable in production today.                                         |
| 🟡       | **`NEXT_PUBLIC_WAITLIST_MODE=false`**    | Vercel env                       | Separate switch from the launch gate. Flipping only this opens sign-up into a dead end; flipping only the gate leaves every CTA pointing at `/waitlist`. |

### Track D — External dashboards (manual, needs dashboard access)

| Priority | Task                                             | Where              | Notes                                                                                                           |
| -------- | ------------------------------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------- |
| 🔴       | **Resend:** set up `mail.vespor.app`             | Resend dashboard   | `EMAIL_FROM` already points to `hello@vespor.app`. The digest cannot send anything until this and/or FCM exist. |
| 🟡       | **Clerk:** rename app                            | Clerk dashboard    | Fold into prod-Clerk migration                                                                                  |
| 🟡       | **Supabase:** rename `scholr-beta`→`vespor-beta` | Supabase dashboard | Cosmetic                                                                                                        |
| 🟡       | **Stripe/Razorpay:** name "Vespor Student Pro"   | Stripe + Razorpay  | Not connected yet                                                                                               |
| 🟡       | **WhatsApp:** set Business name to "Vespor"      | Meta dashboard     | Not connected yet                                                                                               |
| 🟢       | **GitHub:** optionally `gh repo rename`          | GitHub             | Changes clone URL                                                                                               |

### Track E — Premium redesign follow-ups (#165 merged + deployed 07-28 evening)

| Priority | Task                                                          | Where               | Notes                                                                                                                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🟡       | **Re-run the 7 deferred audit areas**                         | design audit agents | After 9pm IST session reset Saturday. First wave completed: landing, header-nav, primary-controls, forms, mobile-layout. Deferred: ui-primitives, control-shared, tasks-attendance, ai-community-digest, settings-onboarding-admin, a11y, states.                                                                       |
| 🟡       | **Fix the known audit-found bugs** (listed in priority order) | frontend            | Sunday classes save but render empty on timetable; dashboard verdict/agenda flash false empty states during load; notes/files can't be assigned a subject from UI; notes title/tags/search lack visible focus indicator; subjects avatar ink fails WCAG AA on light. All in `DESIGN_AUDIT_2026-07-28.md` on the branch. |
| 🟡       | **Merge PR #165 once audit is complete**                      | github              | Branch carries its own edits to DECISIONS.md (DEC-043), CHANGELOG.md, and todayworkupdate.md — pending conflict on merge. Manual resolve required.                                                                                                                                                                      |

### Routine

| Task                                   | Notes                                                                                                                                                                                                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/project-space/` tracker sync     | Run docs-tracker subagent before session end                                                                                                                                                                                                          |
| `HANDOFF.md` update                    | Keep HEAD ref + state current; note any changes to habits tree or redesign PR                                                                                                                                                                         |
| `workupdate.md` / `todayworkupdate.md` | Log every change same session                                                                                                                                                                                                                         |
| Daily rotation check                   | `rotate-workupdates.yml` fixed the three racing workflows on 07-28 (BUG-042) — confirm the new single job actually fired and reset the files as expected.                                                                                             |
| Parallel session in the tree           | Habits work (`Habit`/`HabitLog` in `schema.prisma`, `api/habits/`, `components/habits/`, `use-habits.ts`, `lib/habit-tracker.ts`) shipped in parallel session. If in tree: needs `npm run sync:schema` before next `tsc`/`build`. Never `git add -A`. |

---

_This file is auto-reset daily at 00:00 IST. Update the template in `.github/workflows/rotate-workupdates.yml` to change what regenerates._
