# Vespor v1 — Product Strategy (Phase 0)

Date: 2026-09-30 · Status: draft for founder review · Program plan: mobile-first rebuild, Phase 0 of 5

## 1. Direction

- **Native iOS + Android are the product.** Web becomes marketing site + admin + API host. The student dashboard on web is retired in Phase 5, only after native parity.
- **Positioning:** Vespor is the daily academic dashboard for Indian college students. Core loop: open the app, see today's classes, attendance margin, tasks and deadlines, act on them.
- **Name:** stays "Vespor" (domain `vespor.app`, bundle ids unchanged). The rebrand covers visuals and voice only (Phase 1).
- **Scope authority:** this document supersedes `docs/v1-rethink/SCOPE.md` (10-feature MVP) and revises `docs/Vespor_PRD_BetaV1.md` once approved.

## 2. Feature decisions

Legend: **Keep** = native screen in v1 · **New** = built for v1 · **Defer** = hidden in app, API and data untouched, revisit for v2 (nothing deleted in Phase 0).

| Area | Web route tree / API | Decision | Notes |
|---|---|---|---|
| Today / dashboard | `dashboard`, `digest` | Keep | Today is the home tab; digest is its briefing |
| Subjects | `subjects`, `semesters`, `modules`, `lessons` | Keep | |
| Tasks | `tasks` | Keep | |
| Notes | `notes` | Keep | Share-sheet and scan import land here (see New) |
| Files | `files` | Keep | Plan storage limits stay in `plan-gate.ts` |
| Attendance + bunk | `attendance` | Keep | Single counting implementation `lib/attendance/bunk-calculator.ts` |
| Marks / GPA | `marks`, `grade-scales`, `subject-results` | Keep | Published results only feed CGPA |
| Planner + timetable | `planner`, `schedule`, `timetable`, `class-slots` | Keep | Native timetable editing is new work (absent in both apps today) |
| Focus timer + habits | `focus`, `study-sessions`, `habits` | Keep | Habits kept light; scope in Phase 3 |
| Search | `search` | Keep | Global search absent in both native apps today |
| Settings / notification prefs | `settings`, `notification-prefs` | Keep | Both native apps have only a minimal Profile |
| AI study tools | `ai/explain`, `ai/flashcards`, `ai/quiz`, `ai/ocr`, `ai/transcribe`, `pyq/*`, `flashcards/review` | Keep | |
| Community library | `community`, `library-items` | Keep | Browse on Free; upload is Pro (existing rule) |
| Onboarding | `onboarding/complete` | Keep | 9-step account provisioning stays |
| Forum, friends, study groups, shared notes | `forum`, `friends`, `study-groups`, `shared-notes` | Defer | Needs moderation capacity |
| Career | `placements`, `resume`, `skills`, `certifications`, `internship-applications` | Defer | Separate product surface |
| Life admin | `expenses`, `ai/expenses/summarize` | Defer | |
| AI chat, mind maps | `ai/chat`, `ai/mindmap` | Defer | Study plan (below) is the new AI bet instead |
| Formulas, resource links | `formulas`, `resource-links` | Defer | Revisit with notes redesign |
| WhatsApp / Telegram bots | `whatsapp/link`, `telegram/link`, webhooks | Defer | Unchanged server-side; not in v1 app |
| Billing | `billing/*`, webhooks | Keep (server) | Payment rail for mobile decided in Phase 2 |
| Admin | `admin/*` | Keep | Stays on web |

## 3. New for v1

| Feature | Platform | Tier | Backend impact |
|---|---|---|---|
| Push reminders: class, deadline, digest | APNs / FCM | Free | New device-token model + registration route; cron already produces the digest payload (`lib/notifications/digest.ts`) |
| Home-screen widgets: today's classes and bunk margin | iOS WidgetKit, Android Glance | Free | Reuse existing summary endpoints; widget data model shared with offline cache |
| Offline mode: read cached data, queue writes, sync on reconnect | both | Free | Conflict rule needed (attendance is idempotent via `@@unique([userId, slotId, date])`; tasks/notes need last-write policy); design in Phase 3 spec |
| Camera scan and share-sheet import into a subject | both | Free | Reuse `ai/ocr` and `files` upload |
| AI smart study plan / exam mode | both | Pro | New AI route; inputs: syllabus, deadlines, marks, attendance; counts against AI daily cap (`lib/ai/ai-rate-limit.ts`) |

Tier rule: structural entitlements stay in `lib/auth/plan-gate.ts`; the AI cap stays in `lib/ai/ai-rate-limit.ts`. Pro (₹99/mo) = study plan/exam mode, higher AI cap, community upload, larger storage. Exact caps are set in Phase 2.

## 4. Out of scope for Phase 0

- No code, schema, route, or page changes; no deletions.
- Visual identity, tokens, screens: Phase 1 and 3.
- Payment rail (Razorpay UPI vs store IAP): Phase 2.
- Marketing site: Phase 4. Web dashboard removal: Phase 5.

## 5. Risks and open items

- **Launch gate:** `frontend/src/middleware.ts` redirects signed-in non-admin users, including `/api/*`, to `/launching-soon`. Real users cannot use the native apps until Phase 2 resolves it. Launch date in `frontend/src/features/marketing/marketing.ts` (Aug 10 2026) has already passed.
- **Timetable editing** and **global search** are missing from both native apps; they are net-new native work, not ports.
- **Deferring social/career/life admin** leaves ~40 API routes and their models live but unused by v1 clients; keep rate limits and auth intact, review before any cut.
- **Offline writes** are the riskiest new feature (conflict handling on two clients); may be scoped to read-only offline if Phase 3 design shows too much risk.
- **iOS payments:** external Razorpay for digital goods risks App Store rejection; decided in Phase 2.
- Docs made stale by this direction (fix in Phase 5): `docs/PLATFORMS.md`, `android-native/HANDOFF.md`, `ios-native/README.md`, `CLAUDE.md` status notes.

## 6. Next step

On approval: Phase 1 brainstorm (brand + design system), producing tokens for `Theme.swift`, `Theme.kt`, and `globals.css`.
