# The v1 rethink

_Imported 27 Jul 2026 from `vespor-v1` ([devcnisham/vespor-v1](https://github.com/devcnisham/vespor-v1), HEAD `41dc124`)._

## What this is

In July 2026 the main build had sprawled — 54 API routes, 52 models, features across five sprints — and it had become hard to say what Vespor actually *was*. So a second, deliberately small repo was written from scratch to answer that: `vespor-v1`. It locked a 10-feature scope, designed the data model properly, and built a working prototype on fixtures.

It was never a shippable app. Next 16, no Prisma, in-memory store, fake cookie auth, a `schema.sql` that was never applied. Its value was the **thinking**, and that thinking has now been ported into the real codebase.

## What was ported (27 Jul 2026, branch `feat/v1-port`)

| From v1 | Landed as |
|---|---|
| `assessments`, `subject_results`, `grade_scales`, `semesters` | Prisma models + `/marks` + `lib/marks.ts`, `lib/grade-scales.ts` |
| `class_sessions` + the unmarked/cancelled rules | `AttendanceRecord` extended with `slotId`/`sessionStatus`/nullable `status`, `lib/sessions.ts` |
| `attendance_forecast()`, `subject_attendance` | `summarize()` / `countSessions()` / `marginSentence()` in `lib/bunk-calculator.ts` |
| Tick strip | `components/attendance/tick-strip.tsx` |
| Daily digest | `lib/digest.ts`, `lib/digest-render.ts`, `/api/cron/digest` (hourly), `/digest` |
| CSV marks import | `lib/csv.ts`, `lib/import-marks.ts`, `/api/marks/import{,/commit}` |
| `search_all()` + ⌘K | `/api/search`, `components/shared/command-palette.tsx` |

## What was deliberately NOT ported

- **The palette, the fonts and the UI.** Vespor's Ember identity and existing screens are unchanged. Only the *semantic* status tokens (`--safe`/`--caution`/`--critical`) and the tick strip crossed over, and the tokens resolve to hues already in the palette.
- **The SQL views and functions.** They have exact TypeScript equivalents and main's architecture puts this logic in route handlers; carrying both would create a second source of truth.
- **Next 16 / React 19 / Tailwind 4 patterns**, including `proxy.ts`. Main is pinned to Next 14 because Clerk v6 requires it.
- **`SCOPE.md`'s demotions.** v1 pushes notes/files/focus to v1.1 and AI/community/flashcards to v2+. **No existing feature was hidden or removed.** See `DEC-V1-08` in `docs/project-space/DECISIONS.md`.

## Scope authority

**`docs/Vespor_PRD_BetaV1.md` and the sprint PRDs remain the scope authority.** The documents in this folder are the reasoning behind a set of specific decisions, preserved verbatim as they were written. They are *not* a competing roadmap, and where they disagree with the PRD, the PRD wins.

`design-preview.html` is a standalone reference mockup of v1's own visual language. It is **not** wired to the app and does not reflect Vespor's actual tokens — open it for the ideas, not the colours.
