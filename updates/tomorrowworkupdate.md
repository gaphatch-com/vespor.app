# Tomorrow's Work Update

**Planned work for tomorrow** — this file is regenerated daily at **00:00 IST** (see `.github/workflows/rotate-workupdates.yml`). Pulls next steps from [`HANDOFF.md`](../HANDOFF.md) and [`docs/project-space/TASKS.md`](../docs/project-space/TASKS.md). For the complete history, see [`workupdate.md`](../workupdate.md).

---

## 2026-07-29 — Wednesday

> **Nothing is waiting on a deploy this time.** `main` == production == `526ccd4` as of last night (`vercel deploy --prod --yes`, deployment `vespor-wexc9bpmd-nishams-projects-12e66ec9.vercel.app`, verified `/` 200, `/pricing` 200, `/api/habits` 401). Habits, the premium redesign, and the full 12-area design audit all shipped and are live. Zero open PRs, working tree clean.
>
> **The natural next pickup is Round 3** — the 9 deliberately-deferred structural items in `docs/DESIGN_AUDIT_2026-07-28.md`, none started. None are launch-blocking; all are worth doing before Beta V1 if there's runway, since several (the `<QueryState>` wrapper especially) fix a class of bug rather than one instance.
>
> **What actually still blocks Beta V1 (Aug 1)** is the launch gate + the unwalked surfaces, not more code — see Track B/C below.

### Track A — Round 3 design-audit follow-through (not launch-blocking, but the next real work)

| Priority | Task                                                | Where                                                        | Notes                                                                                                                                                     |
| -------- | ---------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🟡       | **Shared `<QueryState>` wrapper**                    | subjects/tasks/notes/files/community/digest pages              | Highest-value item: every one of these hooks currently returns `[]` on fetch error, so a real outage renders as a confident "you have nothing" empty state. One wrapper fixes six pages at once. |
| 🟡       | **Single `<ArcRing>` primitive**                     | `Gauge`, `MasteryRing`, `StatCard`                              | Three separate arc-rendering + animation implementations doing the same job; consolidating is mechanical once the shared props are worked out.            |
| 🟢       | **`Button` `loading` prop**                          | 6+ call sites                                                   | Currently hand-rolled spinners; a prop removes the duplication.                                                                                            |
| 🟢       | **Input-styling consolidation**                      | ~7 files                                                        | Ad-hoc input classes re-declared per-file; also fixes an iOS zoom-on-focus bug at 375px (any input with `font-size` below 16px triggers it).               |
| 🟢       | **Card / `.panel` unification + `--scrim` token**    | shared components, 3 overlay components                        | Card doesn't use `.panel`; 3 overlays hardcode `bg-black/80` instead of a token.                                                                            |
| 🟢       | **Full ⌘K combobox ARIA**                            | `command-palette.tsx`                                          | Only the keyboard-scroll-follow bug was fixed this round. `role=combobox`/`listbox`/`option` + `aria-activedescendant` is the rest of the pattern.          |
| 🟢       | **~55-input label-association sweep**                | dialogs (task/subject/habit/assessment), onboarding wizard      | Plus step-progress ARIA announcements on the wizard.                                                                                                        |
| 🟢       | **Admin dark-lock portal leak**                       | admin panel                                                     | Sheet/DropdownMenu/dialog portals render light-on-dark in light theme, escaping `.v2-landing`'s dark lock; `ThemeToggle` is dead there and should be removed or the scope fixed. |
| 🟢       | **AI chat height calc + task-board keyboard-drag**    | `ai/chat`, task board                                           | Chat's hardcoded `dvh` calc sits behind the bottom nav on some viewports; task board has no non-drag way to change a task's priority.                       |

### Track B — Launch gates (two separate switches, both must flip before Aug 1)

| Priority | Task                                      | Where                             | Notes                                                                                                                                                     |
| -------- | ------------------------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴       | **#158 — lift or widen the launch gate**   | `middleware.ts` / `ADMIN_EMAILS`   | Non-admin signed-in users are redirected to `/launching-soon` — onboarding is unreachable to a real student in production today. Everything in Track C below is blocked on this. |
| 🔴       | **`NEXT_PUBLIC_WAITLIST_MODE=false`**      | Vercel env                          | Separate switch. Flipping only this opens sign-up into a dead end; flipping only the gate leaves every CTA pointing at `/waitlist`.                        |

### Track C — Surfaces still never walked in a real browser (blocked on Track B)

| Priority | Task                                       | Where                  | Notes                                                                                                                                                        |
| -------- | -------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴       | **Walk `VERSION_CHECKLIST.md` §1–§7**       | `VERSION_CHECKLIST.md`  | The actual go/no-go instrument, ~74 boxes, organised by what a student does. Untickable until the gate lifts.                                                |
| 🟡       | **`/marks` + CSV import**                    | `/marks`                | Add internal + external assessments, confirm total stays blank until both graded; edit subject credits, confirm CGPA doesn't move; import a broken CSV row, confirm it's skipped with a reason. |
| 🟡       | **Digest cron**                              | `/api/cron/digest`      | `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/digest?dry=1` — confirm 401 without header, `wrong-hour` off-hour, `already-sent` same-local-day re-run, empty digests suppressed. Academic until Resend/FCM keys exist. |
| 🟡       | **⌘K search + `/digest` screen**             | `AppShell`, `/digest`   | Palette opens, results scope to the signed-in user, settings panel round-trips, habits section renders.                                                     |
| 🟢       | **#159 — sign-up submit path**               | `/sign-up`              | Still unverified by machine — Clerk's Turnstile blocks headless E2E. Needs a human click-through or a Turnstile test key.                                    |

### Track D — Open, needs a founder call (not code)

| Priority | Task                                                        | Where              | Notes                                                                                                                             |
| -------- | ------------------------------------------------------------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 🟡       | **#157 — delete the 65 seeded universities from production** | Supabase             | FK is `onDelete: SetNull` — deleting blanks `universityId` on existing profiles + community files. Leaving them is defensible.     |
| 🟡       | **#160 — `weekStartDay` / `country`**                        | `StudentProfile`     | Wire into the wizard or keep deliberately inert (currently the latter, honestly labelled).                                          |

### Track E — External dashboards (manual, needs dashboard access, not blocking Aug 1 code)

| Priority | Task                                              | Where              | Notes                                                                                                           |
| -------- | ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 🔴       | **Resend:** set up `mail.vespor.app`                 | Resend dashboard   | `EMAIL_FROM` already points to `hello@vespor.app`. The digest cannot send anything until this and/or FCM exist.  |
| 🟡       | **Clerk:** rename app                                | Clerk dashboard    | Fold into prod-Clerk migration                                                                                    |
| 🟡       | **Supabase:** rename `scholr-beta`→`vespor-beta`     | Supabase dashboard | Cosmetic                                                                                                           |
| 🟡       | **Stripe/Razorpay:** name "Vespor Student Pro"       | Stripe + Razorpay  | Not connected yet                                                                                                  |
| 🟡       | **WhatsApp:** set Business name to "Vespor"          | Meta dashboard     | Not connected yet                                                                                                 |
| 🟢       | **GitHub:** optionally `gh repo rename`              | GitHub             | Changes clone URL                                                                                                  |

### Routine

| Task                                    | Notes                                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `docs/project-space/` tracker sync        | Run docs-tracker subagent before session end — verify its claims against `git log`/`gh` before trusting them, it has been wrong twice this project on deploy state. |
| `HANDOFF.md` update                       | Keep HEAD ref + state current                                                                                       |
| `workupdate.md` / `todayworkupdate.md`    | Log every change same session                                                                                       |
| Daily rotation check                      | Confirm `rotate-workupdates.yml` actually fires and archives correctly (replaced 3 racing workflows on 07-28, BUG-042). |

---

_This file is auto-reset daily at 00:00 IST. Update the template in `.github/workflows/rotate-workupdates.yml` to change what regenerates._
