# Tomorrow's Work Update

**Planned work for tomorrow** — this file is regenerated daily at **00:00 IST** (see `.github/workflows/reset-tomorrow-workupdate.yml`). Pulls next steps from [`HANDOFF.md`](./HANDOFF.md) and [`docs/project-space/TASKS.md`](./docs/project-space/TASKS.md). For the complete history, see [`workupdate.md`](./workupdate.md).

---

## 2026-07-29 — Wednesday

### Track A — Merge and land PR #156 (first, everything else waits on it)

| Priority | Task                                                       | Where                                 | Notes                                                                                                                                                                                                   |
| -------- | ---------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴       | **Review + merge PR #156**                                 | `feat/onboarding-setup-and-v1-parity` | Four commits (`5cac1e1`, `519f8d1`, `ce80b6f`, `34eef9d`). Nothing from 07-28 is on `main`. Per RISK-17, get a second pair of eyes before clicking merge — there is no branch protection to enforce it. |
| 🔴       | **`vercel deploy --prod` after merging**                   | repo root                             | Git auto-deploy does not fire. Onboarding changes are invisible to users until this runs.                                                                                                               |
| 🟡       | **Decide #157 — the 65 seeded universities in production** | Supabase                              | Founder call, not a command: the FK is `onDelete: SetNull`, so deleting blanks `universityId` on existing profiles **and** community files. Leaving them is defensible.                                 |
| 🟡       | **#160 — `weekStartDay` / `country`**                      | `StudentProfile`                      | Wire them into the wizard or mark them deliberately inert. Still read by nothing after the wizard grew to nine steps.                                                                                   |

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

### Routine

| Task                                   | Notes                                                                                                                 |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `docs/project-space/` tracker sync     | Run docs-tracker subagent before session end                                                                          |
| `HANDOFF.md` update                    | Keep HEAD ref + state current                                                                                         |
| `workupdate.md` / `todayworkupdate.md` | Log every change same session                                                                                         |
| Daily rotation check                   | The 00:00 IST reset did **not** run on 07-28; yesterday/today were rotated by hand. Confirm the workflows are firing. |

---

_This file is auto-reset daily at 00:00 IST. Update the template in `.github/workflows/reset-tomorrow-workupdate.yml` to change what regenerates._
