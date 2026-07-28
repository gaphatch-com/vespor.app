# Vespor — Beta V1 Launch Checklist

**Target: 1 August 2026** · Tick a box when _you_ have used the feature on **production** as a real student would.

> **How to use this file.** Every box starts unticked on purpose — including features that are already built and deployed. "Built" and "works for a student on vespor.app" are different claims, and only the second one matters on launch day. Code status is in the **Built** column so you can see the gap; the checkbox is yours.
>
> **Right now you cannot tick most of this**, because `middleware.ts` redirects every signed-in non-admin to `/launching-soon` (issue #158). Lift that gate first — see §9.
>
> Legend — **Built:** ✅ shipped & deployed · 🔒 code complete, waiting on keys · ⚠️ built but degraded · ⬜ not built

---

## 1. Getting in

| ✓   | Feature                                              | Built | What to check on prod                                                                                                                  |
| --- | ---------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [ ] | Sign up with email                                   | ✅    | The submit path has **never been verified by machine** (Turnstile blocks headless tests — #159). This one genuinely needs your click.  |
| [ ] | Sign up with Google                                  | ✅    | One tap, lands signed in.                                                                                                              |
| [ ] | Sign in / sign out                                   | ✅    | Dev Clerk instance — expect the "Development mode" badge until production Clerk lands.                                                 |
| [ ] | Onboarding — mode, stream, college, branch, year     | ✅    | College is **typed, not picked from a list**. Type one that has never been used before and confirm it saves.                           |
| [ ] | Onboarding — grading scale + attendance rule         | ✅    | Six scales (India/US/UK/Canada/Germany/percentage). Pick a % and confirm it shows up on `/attendance` after.                           |
| [ ] | Onboarding — term, subjects, timetable               | ✅    | The step that matters most: finishing should leave you with a **usable** app, not an empty one.                                        |
| [ ] | Finishing onboarding actually provisions the account | ✅    | After Finish you should see your subjects on `/dashboard`, your classes on `/timetable`, and attendance sessions already materialised. |

---

## 2. Study — the daily core

| ✓   | Feature                           | Built | What to check on prod                                                    |
| --- | --------------------------------- | ----- | ------------------------------------------------------------------------ |
| [ ] | Subjects — create, edit, delete   | ✅    | Free tier caps at 5 subjects; confirm the gate message is honest.        |
| [ ] | Subject detail — modules, lessons | ✅    |                                                                          |
| [ ] | Formula cheat sheets (LaTeX)      | ✅    | Renders via KaTeX. Try a malformed formula — it must not crash the page. |
| [ ] | Notes — rich text editor          | ✅    | TipTap. Create, edit, reopen, confirm it persisted.                      |
| [ ] | Files — upload & download         | ✅    | Storage quota differs Free vs Pro.                                       |
| [ ] | Tasks & deadlines                 | ✅    |                                                                          |
| [ ] | Timetable — weekly class slots    | ✅    | Slots here are what generate attendance sessions.                        |

---

## 3. Attendance & the bunk calculator ⭐

| ✓   | Feature                                          | Built | What to check on prod                                                                               |
| --- | ------------------------------------------------ | ----- | --------------------------------------------------------------------------------------------------- |
| [ ] | Mark Present / Absent / Late / Excused           | ✅    |                                                                                                     |
| [ ] | Sessions appear automatically from the timetable | ✅    | No cron — they materialise when you open the page.                                                  |
| [ ] | **Unmarked ≠ absent**                            | ✅    | Leave a class unmarked. It must move **neither** the numerator nor the denominator.                 |
| [ ] | Cancelled class counts as neither                | ✅    |                                                                                                     |
| [ ] | Catch-up strip for unanswered classes            | ✅    |                                                                                                     |
| [ ] | Bunk calculator — "how many can I skip?"         | ✅    | The flagship number. Check it against your own arithmetic once.                                     |
| [ ] | Attendance requirement + warning bands           | ✅    | Should read `Requirement 75% — nothing counted yet` before any class, **not** "no requirement set". |
| [ ] | Carry over classes from before you joined        | ✅    | Enter attended/held. Confirm it rejects attended > held.                                            |
| [ ] | Two classes for one subject on the same day      | ✅    | Both must be separately markable (this was BUG-027).                                                |

---

## 4. Marks & GPA

| ✓   | Feature                                                                     | Built | What to check on prod                                                        |
| --- | --------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------- |
| [ ] | Add assessments (internal + external)                                       | ✅    |                                                                              |
| [ ] | Subject total stays blank until **both** halves are graded                  | ✅    | Grade only internals — the total must stay empty, not show a failing number. |
| [ ] | Published results → CGPA                                                    | ✅    |                                                                              |
| [ ] | Editing a subject's credits does **not** change a past GPA                  | ✅    | `creditsSnapshot` is frozen at entry. Worth testing once.                    |
| [ ] | Grade scales — switch mid-degree                                            | ✅    | Past results keep their original scale.                                      |
| [ ] | CSV import — preview before commit                                          | ✅    |                                                                              |
| [ ] | CSV import — a bad subject name is skipped **with a reason**, never guessed | ✅    | Deliberately break one row.                                                  |

---

## 5. Practice & planning

| ✓   | Feature                                                      | Built | What to check on prod                                           |
| --- | ------------------------------------------------------------ | ----- | --------------------------------------------------------------- |
| [ ] | Dashboard — attendance verdict, stats, today's classes       | ✅    |                                                                 |
| [ ] | Planner — today's classes, exams, tasks, reviews in one list | ✅    |                                                                 |
| [ ] | Focus timer                                                  | ✅    | Sessions persist and feed the study heatmap.                    |
| [ ] | Spaced-repetition review queue                               | ✅    |                                                                 |
| [ ] | Toolbox — unit converter, ASCII, resistor, SI, Big-O         | ✅    | Client-side only.                                               |
| [ ] | ⌘K global search                                             | ✅    | Subjects, notes, tasks, assessments, files — all scoped to you. |

---

## 6. AI study tools

| ✓   | Feature                                        | Built | What to check on prod                                                                 |
| --- | ---------------------------------------------- | ----- | ------------------------------------------------------------------------------------- |
| [ ] | AI chat                                        | ✅    | Model is `deepseek-v4-flash`.                                                         |
| [ ] | Flashcard generation                           | ✅    |                                                                                       |
| [ ] | Quiz generation                                | ✅    |                                                                                       |
| [ ] | Explainer                                      | ✅    |                                                                                       |
| [ ] | Daily AI limit is enforced and explains itself | ✅    | Free vs Pro cap.                                                                      |
| [ ] | Mindmap                                        | ⚠️    | **API exists, no UI reaches it.** Either wire it up or drop it from launch messaging. |

---

## 7. Community & account

| ✓   | Feature                               | Built | What to check on prod |
| --- | ------------------------------------- | ----- | --------------------- |
| [ ] | Community library — browse & download | ✅    |                       |
| [ ] | Community library — upload (Pro)      | ✅    |                       |
| [ ] | Settings — profile, stream, theme     | ✅    |                       |
| [ ] | Light / dark toggle actually switches | ✅    |                       |
| [ ] | Daily briefing screen (`/digest`)     | ✅    |                       |
| [ ] | Briefing preferences                  | ✅    |                       |

---

## 8. Not shipping on Aug 1 — confirm each is hidden or honest

Nothing here is broken; it is **not connected**. The risk is the UI _offering_ it.

| ✓   | Feature                     | Built | What to check                                                                                              |
| --- | --------------------------- | ----- | ---------------------------------------------------------------------------------------------------------- |
| [ ] | Stripe checkout             | 🔒    | Returns 503. **Student Pro cannot be bought** — make sure no CTA implies otherwise.                        |
| [ ] | Razorpay checkout           | 🔒    | Same. Slow approval — start early.                                                                         |
| [ ] | WhatsApp bot                | 🔒    | Landing page mentions it. Decide: soften the copy or mark "coming soon".                                   |
| [ ] | Telegram bot                | 🔒    |                                                                                                            |
| [ ] | Email (Resend)              | 🔒    | The digest **cannot send** until this exists.                                                              |
| [ ] | Push notifications          | ⬜    | No route writes a push token, so the table stays empty even with an FCM key.                               |
| [ ] | Sentry + PostHog            | 🔒    | Launching with no error tracking is a real choice — make it deliberately.                                  |
| [ ] | Digest cron runs hourly     | ⚠️    | Runs **daily** at 07:00 IST; Vercel Hobby refuses sub-daily. Non-IST users get it at the wrong local time. |
| [ ] | Commerce stream             | ⬜    | Shown disabled in the picker.                                                                              |
| [ ] | Teacher / Institution modes | ⬜    | Shown disabled in onboarding.                                                                              |

---

## 9. Launch-day gates — do these in order

| ✓   | Step                                                        | Notes                                                                                                                                                      |
| --- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ ] | **1. Lift or widen the launch gate** (`ADMIN_EMAILS`, #158) | Until this is done, **everything above is untickable** — non-admins get bounced to `/launching-soon`. Note Clerk also requires the email to be _verified_. |
| [ ] | **2. `vercel deploy --prod`**                               | Env and middleware changes do **not** apply to an existing build.                                                                                          |
| [ ] | **3. Walk §1–§7 on prod with a real non-admin account**     | This is the actual go/no-go.                                                                                                                               |
| [ ] | **4. Set `NEXT_PUBLIC_WAITLIST_MODE=false`**                | Separate switch. Flipping only this opens sign-up into a dead end; flipping only the gate leaves every CTA pointing at `/waitlist`.                        |
| [ ] | **5. `vercel deploy --prod` again**                         |                                                                                                                                                            |
| [ ] | **6. Sign up as a brand-new user and complete onboarding**  | The single most important test. First login used to 500 (BUG-039).                                                                                         |

---

## 10. Pre-launch housekeeping

| ✓   | Item                                                   | Notes                                                                                         |
| --- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| [ ] | Rotate the dev Clerk `sk_test`                         | Exposed in chat 2026-07-14.                                                                   |
| [ ] | Production Clerk instance                              | Removes the "Development mode" badge and the ~100-user cap. Not required for sign-in to work. |
| [ ] | Lawyer review of `/privacy` and `/terms`               | Drafted in-app, unreviewed.                                                                   |
| [ ] | Decide #157 — the 65 seeded universities in production | Deleting them blanks `universityId` on real profiles and community files.                     |
| [ ] | `CRON_SECRET` is not set in production                 | `/api/cron/digest` rejects everything. Academic until Resend/FCM exist.                       |
| [ ] | Lighthouse ≥ 85, cross-browser pass                    |                                                                                               |
| [ ] | Demo video + one-pager                                 |                                                                                               |

---

## 11. v1 scope — tick what ships

The main features of the app. A checked box means it **is included in v1** — a scope decision, not a "does it work" tick (that's §1–§7).

Ticked below on the evidence: built, deployed, and reachable by a student on 1 Aug. The three unticked rows are unticked because **nothing you do to the code makes them shippable that day** — they need external accounts or an app-store review. Override any of these; they are scope calls, not facts.

| Checkbox | Features                        | Notes                                                                                                              |
| -------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [x]      | Auth & onboarding               |                                                                                                                    |
| [x]      | Subjects                        |                                                                                                                    |
| [x]      | Notes                           |                                                                                                                    |
| [x]      | Files                           |                                                                                                                    |
| [x]      | Tasks                           |                                                                                                                    |
| [x]      | Timetable                       |                                                                                                                    |
| [x]      | Attendance & bunk calculator ⭐ |                                                                                                                    |
| [x]      | Marks & GPA                     |                                                                                                                    |
| [x]      | AI study tools                  | Chat, flashcards, quiz, explainer. Mindmap has no UI — excluded.                                                   |
| [x]      | Planner                         |                                                                                                                    |
| [x]      | Focus timer                     |                                                                                                                    |
| [x]      | Review (spaced repetition)      |                                                                                                                    |
| [x]      | Toolbox                         |                                                                                                                    |
| [x]      | Daily briefing                  | The `/digest` screen only. Email and push **cannot send** (no Resend/FCM keys), and the cron is daily, not hourly. |
| [x]      | Community library               |                                                                                                                    |
| [x]      | Global search (⌘K)              |                                                                                                                    |
| [x]      | Settings & themes               |                                                                                                                    |
| [x]      | Free vs Student Pro plans       | Free limits are enforced. **Nobody can become Pro** until billing has keys, so in practice everyone is Free.       |
| [x]      | Admin dashboard                 | Internal only, Clerk email allowlist.                                                                              |
| [ ]      | Billing (Stripe / Razorpay)     | Code complete, returns 503. Razorpay approval takes days — start now if this must be in v1.                        |
| [ ]      | WhatsApp & Telegram bots        | Code complete, returns 503. Meta approval is slow. ⚠️ The landing page currently advertises the WhatsApp bot.      |
| [ ]      | Mobile apps (iOS / Android)     | Both built and committed, but **not submitted to either store**, so no student can install one on 1 Aug.           |

---

_Sources: `docs/project-space/FEATURES.md` (registry), `LAUNCH_CHECKLIST.md` (go/no-go gates), `BUGS.md`, `docs/Vespor_PRD_BetaV1.md` (scope authority). If a feature is not in the PRD, it is not in Beta V1._
