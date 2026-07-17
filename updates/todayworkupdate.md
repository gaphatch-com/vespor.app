# Today's Work Update

**Only today's work** — this file holds just the current day's log and is wiped clean automatically at **00:00 IST** every day (see `.github/workflows/reset-today-workupdate.yml`). For the complete, permanent, date-ordered history across the whole project, see [`workupdate.md`](./workupdate.md) — that file is untouched by this reset and keeps growing forever.

---

## 2026-07-17 — Friday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| PM | Fixed | **Dev CSP gained `'unsafe-eval'` (development only)** — ClerkJS never mounted on localhost (`EvalError`), so sign-in was impossible locally; prod policy unchanged (verified: no `unsafe-eval` in prod CSP header) | `frontend/next.config.mjs` | Next dev/HMR + ClerkJS dev builds evaluate strings; blocked sign-in for anyone working locally | `6b11011` |
| PM | Fixed | **Bunk/AI slider tracks rendered near-white** — `w-full accent-primary` only, so Chromium painted its default track in the warm-dark theme; now match the landing treatment (`appearance-none` + `bg-border`) | `components/attendance/bunk-calculator.tsx`; `app/(dashboard)/ai/page.tsx` | Landing had `appearance-none` on 4/4 range inputs, signed-in app on 0/2 — signed-in surfaces never got an Ember pass | `6b11011` |
| PM | Fixed | **Tab icons touched their labels** (measured 0px gap on all 4 settings triggers) — added `gap-1.5` to `TabsTrigger`, matching upstream shadcn | `components/ui/tabs.tsx` | Central fix; covers settings + toolbox (9 triggers) | `6b11011` |
| PM | Fixed | **Control-Room caps that survived the craft/Ember sweeps** — settings `STUDENT PRO`/`FREE PLAN`/`YEAR 3` (same file already said "Student Pro"); admit card `SERIAL // {serial}` + `RETURNING`/`NEW ENROLMENT` | `app/(dashboard)/settings/page.tsx`; `components/auth/admit-card.tsx`; `app/(auth)/sign-{in,up}` | Ember rule: sentence case everywhere, uppercase micro-eyebrows landing-class only; retired `X // Y` eyebrow | `6b11011` |
| PM | Changed | **Dashboard Subjects list metrics labelled** — ring = mastery, right-hand % = attendance; added a quiet legend + `title` labels | `app/(dashboard)/dashboard/page.tsx` | Two different metrics sat adjacent, both unlabelled | `6b11011` |
| PM | Fixed | **`db:seed:demo` now covers the iOS-parity models** — it predated them, so a "seeded" account left the heatmap, `/timetable` and subject-detail modules + cheat sheet **empty**. Adds `StudentProfile`, `StudySession` (105 days = the API's `HEATMAP_DAYS`), `user.streak`, `Module`/`Lesson`, `Formula`, `ClassSlot`, Flashcard SRS state; wipe list extended to stay idempotent | `database/prisma/demo-seed.ts` | Demo/press screenshots were quietly lying about built features | `9502340` |
| PM | Changed | **`admit-card.tsx` docblock corrected** — described the superseded "Control Room access terminal" and called `glow-primary`/`tick-corners`/`text-glow` live styling; they are dead CSS no-ops | `components/auth/admit-card.tsx` | Stop the next person re-costuming the auth page | `6b11011` |

---

_Format matches `workupdate.md`'s Work Log table exactly. Add a row here the same session a change lands; `workupdate.md` gets the same row independently — the two are kept in sync manually, not derived from each other._
