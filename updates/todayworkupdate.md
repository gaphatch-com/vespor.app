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
| — | Verified | Signed-in prod walkthrough (2 real accounts, Playwright) — one fetch per query, day endpoint, A→B cache clear all PASS | prod | QA of the identity refactor | — |
| — | Fixed | `QueryIdentityReset` cleared cache on null→user (pre-hydration null recorded as first-known) — one wasted wave on sign-in landing | `frontend/src/components/layout/query-identity-reset.tsx` (PR #185) | Walkthrough finding; null→user is arrival, not switch | — |
| — | Added | Ask Vespor chat section on `/life`; Attendance card removed (attendance stays in subject tabs + `/attendance`); `ChatPanel` extracted from `/ai/chat` | `frontend/src/components/{life/ai-chat-section,ai/chat-panel}.tsx`, `life/page.tsx` (PR #186) | Founder request — chat replaces attendance on the hub | — |
| — | Added | `.vercelignore` — excludes native apps/docs/worktrees/node_modules from the Vercel upload | repo root | Tree exceeded Vercel's 15000-file cap (`missing_archive`); four npm workspaces stay for the root install | — |
| — | Fixed | `groq.ts` `segments?: unknown` cast typed — Vercel build failed while local passed (fresh install, newer TS; file was untracked so CI never saw it) | `frontend/src/lib/groq.ts` (`bcad4c9`) | Deploys upload the working tree, not git HEAD | — |
| — | Fixed | iOS: xcodegen regen (AI files missing from project), QuizView "New quiz" let-shadowing, onboarding Finish no-op → `onFinished` closure lands user in MainTabView | `ios-native/` (`8b8818b`, branch `feat/ios-native-rebuild`) | Build broken + stuck-on-setup after Finish | — |
| — | Deployed | Three prod deploys: `vespor-azj08u1vz` → `vespor-bjv3aodsv` → `vespor-9xizirz4n`, all Ready on vespor.app | Vercel | Refactor + #185 + #186 to production | — |
| — | Merged | PR #187 (ios-native rebuild + fixes) → `fb4a958`, deployed `vespor-ofcpm5ezw` | git/Vercel | Full day close-out | — |
| — | Verified | #185 fix re-probed live: one wave of 10 data queries on sign-in landing, zero duplicates | prod | Walkthrough finding closed on production | — |

---

_Format matches `workupdate.md`'s Work Log table exactly. Add a row here the same session a change lands; `workupdate.md` gets the same row independently — the two are kept in sync manually, not derived from each other._
| — | Shipped | iOS rebuild merged (PR #187) + security/code review passes — 18 findings fixed (`f977630`, `7dfed11`) + redeploy `vespor-koi9armr7` | `ios-native/`, backend AI routes | Review gates before merge | `f977630` `7dfed11` |
| — | Shipped | android-native rebuilt in place mirroring the iOS spec (`e87c08f`, `5bc97f8`) — Ember v2, correct bunk port, all screens, PYQ practice generate | `android-native/` | Founder decision: replace, not side-by-side | `e87c08f` `5bc97f8` |
| — | Verified | Android emulator E2E vs prod (real account): marking updates bunk verdict, task CRUD persists; fixed transient 401 (retry once) + nav gaps (`52580bf`) | `android-native/`, `ios-native/` | Walkthrough findings | `52580bf` |
| — | Fixed | Android build: JDK 25 breaks Gradle 8.11 — build with Android Studio JBR 21 | build tooling | System JDK too new | memory note |
