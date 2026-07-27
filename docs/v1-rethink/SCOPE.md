# Vespor — MVP Scope (locked)

_Phase 0 · **Locked 26 Jul 2026** · Changes from here require an explicit decision, not a drift_

---

## Now — MVP, all 10 features

Confirmed in full. Nothing cut.

| # | Feature | Notes |
|---|---|---|
| 1 | **Subjects** | CRUD, per-term, credits + attendance threshold |
| 2 | **Timetable** | Recurring weekly slots, generates class sessions |
| 3 | **Attendance** | Session log + manual counter fallback, configurable threshold, alerts, bunk calculator |
| 4 | **Tasks & assignments** | Standalone or linked to subject/assessment |
| 5 | **Marks** | Assessments + final results, configurable grading scale, GPA/CGPA |
| 6 | **Planner** | Unified daily/weekly view merging classes, tasks, assessments |
| 7 | **Daily digest** | Morning briefing, timezone-aware, push + in-app (email opt-in). Built except transport — payload, hourly scheduling, in-app briefing, prefs and the cron endpoint all work; Resend and FCM are stubs in `lib/notify.ts` awaiting keys. |
| 8 | **Dark mode / themes** | light / dark / system |
| 9 | **Global search** | ⌘K across subjects, tasks, assessments |
| 10 | **Cross-device sync** | Optimistic, offline-tolerant |

Full Next (v1.1) and Later (v2+) lists live in the master plan and are unchanged.

---

## Build-order consequence of locking all 10

The daily digest is the only MVP feature that needs infrastructure nothing else touches: pg_cron, Edge Functions, Resend, FCM, push-token lifecycle, and per-user timezone resolution. Every other feature reuses the same CRUD, query, and rendering patterns.

That makes it **the last thing to build, not the first.** Two reasons:

1. It depends on real data existing — subjects, sessions, and tasks have to be there before a digest has anything to report. Building it early means building against fixtures.
2. It is the only item that can slip without blocking anything else. Nine features form a usable app on their own; the digest is additive. Sequencing it last means schedule pressure lands on the one piece that can absorb it.

**Suggested order:** foundation → subjects → timetable → attendance → tasks → marks → dashboard → planner → search → themes → sync polish → **digest last**.

Themes and sync are near-free with the locked stack — `next-themes` and shadcn handle theming; Supabase plus TanStack Query make sync largely inherent rather than a feature to build. Treat them as polish passes, not milestones.

---

## Explicitly out of MVP

Stated so they don't creep back in mid-build:

- Notes, files, focus timer → v1.1
- What-if GPA, trend graphs, grade targets → v1.1
- Calendar sync, timetable OCR import, streaks, exports → v1.1
- Expenses, flashcards, AI, community, sharing, gamification → v2+
- Localization / multi-language → v2+ (`profiles.locale` column exists now; no translation layer in MVP)
- Billing and paywalls → deferred indefinitely; everything is free ([FREEMIUM.md](FREEMIUM.md))
- Mobile and desktop → Phase 6

---

## Phase status

| Phase | Status |
|---|---|
| Idea defined | ✅ Done |
| Phase 0 — Scope lock | ✅ **Done — 26 Jul 2026** |
| Phase 1 — Data model & core flows | ✅ Done — [DATA_MODEL.md](DATA_MODEL.md), [CORE_FLOWS.md](CORE_FLOWS.md), [`../database/schema.sql`](../database/schema.sql) |
| Phase 2 — Tech stack | ✅ Done — locked in master plan §6 (the roadmap table there still reads "Not started"; it's stale) |
| Phase 3 — Design system | ⬜ Not started — next |
| Phase 4 — Build MVP | ⬜ Not started |
| Phase 5 — Test & iterate with students | ⬜ Not started |
| Phase 6 — Mobile + desktop | ⬜ Not started |

---

## Decisions still open (none block Phase 3)

1. **Final grades: manual entry or derived from assessments?** Assumed manual, with an auto-suggestion from weighted assessments that the user can override. Published grades rarely equal internal arithmetic.
2. **Email verification at signup: blocking or deferred?** Blocking is safer, deferring converts better.
3. **Does `excused` attendance count as attended?** Assumed yes.
4. **Pricing** — irrelevant while everything is free.

---

Related: [DATA_MODEL.md](DATA_MODEL.md) · [CORE_FLOWS.md](CORE_FLOWS.md) · [FREEMIUM.md](FREEMIUM.md)
