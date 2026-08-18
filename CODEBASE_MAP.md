# CODEBASE_MAP — where things live

> Target-state map — reflects the organization after the 2026-08-17 restructure completes. See the table's rows for which folders exist today.

Read this before touching code. Feature code lives in `frontend/src/features/<feature>/`;
shared code in `lib/` or `components/`. `app/` is Next routing ONLY (never add logic there).

| Folder | Owns | Notes |
|---|---|---|
| `frontend/src/app/` | routes + API handlers | Next convention; `app/api/*` validates + delegates; untouched by the restructure |
| `frontend/src/features/admin/` | admin panel UI (components only) | admin-sidebar, admin-topbar, ui |
| `frontend/src/features/ai/` | AI study-tool UI + `srs.ts` | hook: use-review |
| `frontend/src/features/attendance/` | attendance panel + bunk UI | hook: use-attendance; counting rules stay in `lib/attendance/` |
| `frontend/src/features/community/` | community library UI | hook: use-community |
| `frontend/src/features/dashboard/` | dashboard widget UI (components only; hooks/ empty) | |
| `frontend/src/features/expenses/` | expense tracker UI + `expenses.ts` | hook: use-expenses |
| `frontend/src/features/files/` | hooks only (no components) | hooks: use-files, use-resource-links |
| `frontend/src/features/forum/` | forum + study-groups UI | hooks: use-forum, use-study-groups |
| `frontend/src/features/friends/` | `streak-compare.ts` + hooks | hook: use-friends |
| `frontend/src/features/habits/` | `habit-tracker.ts` + UI | hook: use-habits |
| `frontend/src/features/library/` | `library-items.ts` + UI | hook: use-library-items |
| `frontend/src/features/life/` | life page UI (components only) | |
| `frontend/src/features/marketing/` | `marketing.ts` (LAUNCH_DATE/LABEL) + landing UI | |
| `frontend/src/features/marks/` | marks/GPA logic + UI | `marks.ts`, `csv.ts`, `grade-scales.ts`, `import-marks.ts`, `marks-import-server.ts`; hook: use-marks |
| `frontend/src/features/notes/` | notes editor UI | hooks: use-notes, use-formulas, use-note-shares, use-shared-notes |
| `frontend/src/features/onboarding/` | onboarding wizard UI (components only; hooks/ empty) | |
| `frontend/src/features/placements/` | placements UI | hook: use-internship-applications |
| `frontend/src/features/resume/` | resume UI + `resume-pdf.tsx` | hook: use-resume |
| `frontend/src/features/schedule/` | schedule UI + `schedule-optimizer.ts` | hook: use-schedule |
| `frontend/src/features/settings/` | settings UI | hooks: use-digest, use-telegram, use-whatsapp |
| `frontend/src/features/skills/` | `certifications.ts` + UI | hooks: use-skills, use-certifications |
| `frontend/src/features/study/` | study-sessions UI | hook: use-study-sessions |
| `frontend/src/features/subjects/` | subject UI | hooks: use-subjects, use-modules |
| `frontend/src/features/tasks/` | tasks UI | hook: use-tasks |
| `frontend/src/features/timetable/` | timetable UI | hook: use-class-slots |
| `frontend/src/lib/auth/` | api-auth, admin-auth, admin-nav, admin-stats, bridge-auth, plan-gate, rate-limit | every API route starts here |
| `frontend/src/lib/ai/` | client.ts (DeepSeek), ai-rate-limit, groq, stream-persona | one swappable AI client |
| `frontend/src/lib/attendance/` | bunk-calculator, sessions | the ONLY attendance counting code |
| `frontend/src/lib/time/` | ist-time | all day-dependent UI goes through this |
| `frontend/src/lib/payments/` | stripe, razorpay | guarded no-ops until keys exist |
| `frontend/src/lib/notifications/` | digest, digest-render, email, notify | one payload, three renders |
| `frontend/src/lib/integrations/` | supabase, supabase-server, telegram, telegram-bot, whatsapp, whatsapp-bot, analytics, clerk-appearance | guarded services |
| `frontend/src/lib/motion/` | motion.ts | framer-motion re-exports + shared durations/easings |
| `frontend/src/lib/utils.ts` | cn() | |
| `frontend/src/lib/prisma.ts` | Prisma client singleton | re-exports `@vespor/database` |
| `frontend/src/lib/nav.ts` | navItems, activePrimary | sidebar/topbar nav config |
| `frontend/src/lib/dashboard-widgets.ts` | DASHBOARD_WIDGET_KEYS/LABELS, LayoutEntry | dashboard widget registry |
| `frontend/src/lib/command-actions.ts` | commandActions | ⌘K palette entries |
| `frontend/src/lib/field.ts` | fieldClass | shared input styling |
| `frontend/src/lib/ranking.ts` | computeScore | votes/time-decay ranking |
| `frontend/src/lib/degraded.ts` | fetchDegradable | graceful-degradation fetcher |
| `frontend/src/lib/subject-colors.ts` | subjectColorKey, SUBJECT_COLOR_KEYS | subject color mapping |
| `frontend/src/components/ui` | shadcn primitives | add with `npx shadcn@2 add` |
| `frontend/src/components/layout` | app shell: sidebar, topbar, providers, page-header, bottom-nav, site-footer | |
| `frontend/src/components/shared` | async-states, command-palette, empty-state, stream-picker, list-row, … | cross-feature shared UI |
| `frontend/src/components/brand` | logo | |
| `frontend/src/components/control` | count-up, gauge, panel, status-lamp, tilt-card | |
| `frontend/src/components/auth` | admit-card, clerk-gate | |
| `frontend/src/components/legal` | legal-layout | |
| `frontend/src/components/launching-soon` | launch-actions | |
| `frontend/src/components/{community,files,flashcards,quiz}` | empty shells | .gitkeep only — await cleanup |
| `frontend/src/hooks/` | use-user, use-dashboard-layout, use-ai | cross-cutting hooks only; feature hooks live in `features/*/hooks/` |
| `frontend/src/store`, `frontend/src/types` | app-store.ts (Zustand), index.ts (shared types) | |
| `database/` | Prisma schema + migrations | schema edits → `npm run db:migrate` → `npm run sync:schema` |
