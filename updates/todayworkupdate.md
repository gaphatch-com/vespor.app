# Today's Work Update

**Only today's work.** Rotated at **00:00 IST** daily — yesterday's entries move to [`yesterdayworkupdate.md`](./yesterdayworkupdate.md), they are never deleted. Permanent history: [`workupdate.md`](../workupdate.md).

---

## 2026-08-17 — Monday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| — | Verified | Lint + `next build` gate clean on the in-tree React Query identity refactor | repo root | Commit gate before shipping 42-file refactor | — |
| — | Changed | All 34 data hooks drop `user?.id` from query keys — identity-free keys | `frontend/src/hooks/*` | Clerk hydrates async; user-id keys made first render key off `undefined`, then re-key after hydration = every query fetched twice per cold load | DEC-051 |
| — | Added | `QueryIdentityReset` — clears the entire Query cache when the signed-in identity actually changes | `frontend/src/components/layout/query-identity-reset.tsx`, mounted in `providers.tsx` under ClerkProvider | Centralized cache isolation replacing per-key user ids; first-known-id not cleared (initial sign-in is not a switch) | DEC-051 |
| — | Added | `GET /api/attendance/day?date=yyyy-mm-dd` — one day's session rows across all subjects in one round-trip | `frontend/src/app/api/attendance/day/route.ts` | Today screen used to call `/api/attendance?subjectId=…` once per timetable subject, each returning that subject's entire history just to find today's row | — |
| — | Changed | `use-attendance.ts` consumes the day endpoint; `today-classes.tsx` fetches the day once instead of per-subject history | `frontend/src/hooks/use-attendance.ts`, `frontend/src/components/dashboard/today-classes.tsx` | N requests + full history download to render N tick marks | — |
| — | Changed | Launch checklist: target date corrected to Aug 10 (DEC-050), stale July deploy-SHA block replaced with pointer to HANDOFF | `VERSION_CHECKLIST.md` | "1 August 2026" and `c4f4c14`/`2431b8c` were stale; launch moved on founder call 2026-08-01 | DEC-050 |
| — | Changed | Week-of-Aug-11 plans committed (Clerk prod swap, CI-green verification, E2E pass) | `docs/team/{affan,nisham,sumayya}/TASKS.md` | Teammate task sync | — |
| — | Changed | Session-end paper trail: HANDOFF block, summarizechat writeup, project-space trackers, workupdate ledger | `HANDOFF.md`, `summarizechat.md`, `docs/project-space/*`, `workupdate.md` | Standing rule — next session resumes from HANDOFF + summarizechat | — |
| — | Shipped | Committed code + docs and pushed branch `chore/remove-duplicate-codeql` | git | Full wrap-up per founder request | — |

---

_Format matches `workupdate.md`'s Work Log table exactly. Add a row here the same session a change lands; `workupdate.md` gets the same row independently — the two are kept in sync manually, not derived from each other._
