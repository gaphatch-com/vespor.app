# Requirements Specification — Scholr Beta V1

_Phase 1 · Before building · Owner: Product/Eng · Status: baseline_

> Canonical scope lives in `docs/Scholr_PRD_BetaV1.md` + `docs/Scholr_Sprint{1..5}_PRD.md`. This is the consolidated functional + non-functional requirements view. If it isn't here or in the PRD, it isn't Beta V1.

## Functional requirements

### FR-1 Accounts & onboarding
- Sign up / sign in (Clerk v6).
- Onboarding: choose university (seeded, 20 universities), add subjects.
- Free vs Student Pro tier state.

### FR-2 Subjects (academic structure)
- CRUD subjects; each holds notes, files, tasks, attendance, study tools.
- Per-subject attendance threshold config.

### FR-3 Notes
- Rich-text notes (TipTap) per subject; create/edit/delete; search.

### FR-4 Files & storage
- Upload files to a subject (Supabase Storage); list, preview, delete.
- Screenshot OCR: image → extracted text → AI summary → saved note.

### FR-5 Tasks & deadlines
- CRUD tasks with due dates; per-subject and global views; reminders.

### FR-6 Attendance + Bunk Calculator (🟣)
- Mark attendance per lecture (present/absent).
- Real-time "safe to bunk?" against per-subject threshold.
- Forward projection: classes remaining before dropping below threshold.

### FR-7 AI study tools
- Flashcards, quiz, explainer, mindmap generated from the student's material (Claude / NIM).
- Rate-limited per tier.

### FR-8 PYQ Intelligence (🔵)
- Upload past-year papers → extract questions → topic-frequency chart → exam-topic prediction.

### FR-9 Community library
- Share/browse notes and materials across users; discover by subject/university.

### FR-10 WhatsApp bot (🟠)
- Link number once; save notes/photos; ask AI; receive reminders — no repeated sign-in.

### FR-11 Payments & tiers
- Student Pro ₹99/mo via Stripe + Razorpay; entitlement gating; webhooks verified.

### FR-12 Notifications
- Transactional email (Resend); reminders via WhatsApp.

## Non-functional requirements

| Area | Requirement |
|------|-------------|
| **Performance** | Core pages interactive < 2.5s on mid-range Android over 4G; API p95 < 500ms (excl. AI calls). |
| **Scalability** | Handle first-cohort load (hundreds→low-thousands) on Vercel + Supabase without redesign. |
| **Security** | RLS on every table; no cross-user reads (IDOR); webhook signatures verified; no `NEXT_PUBLIC_` secret leaks. |
| **Privacy** | Student data isolated per user; deletion supported; India-first data expectations (see LEGAL_COMPLIANCE). |
| **Availability** | Best-effort during beta; graceful degradation when a provider (AI, WhatsApp) is down. |
| **Cost** | AI usage rate-limited per tier; free tier must stay economically sustainable. |
| **Accessibility** | Keyboard navigable, sufficient contrast in light + dark (MD3 tokens). |
| **Mobile-first** | Designed for phone screens; WhatsApp path for install-averse users. |
| **Observability** | Sentry (errors) + PostHog (product analytics) wired before launch. |
| **i18n-ready** | Currency/university/language abstracted for later expansion. |

## Constraints (locked)

- Stack: Next.js 14 (App Router, TS) · Supabase (Postgres + pgvector + Storage) · Prisma · Clerk v6 (pinned) · Anthropic Claude + OpenAI (embeddings/Whisper) · Stripe + Razorpay · Resend · WhatsApp Cloud API · Vercel · PostHog · Sentry · shadcn/ui + Tailwind 3.4 · Zustand · TanStack Query · TipTap · sonner.
- Monorepo (npm workspaces): `frontend/` · `backend/` · `database/` · `ai/`.
- Design tokens (MD3): primary `#3525cd`, secondary `#9d4300`, tertiary `#005338`; fonts Manrope + Inter.

## Acceptance (Beta V1 done)

- All FR-1…FR-12 implemented and demoable.
- All four differentiators live.
- Payments working in both gateways.
- Quality gates passed (see [../02-after-building/TESTING_QA_PLAN.md](../02-after-building/TESTING_QA_PLAN.md) and [../03-before-launch/LAUNCH_READINESS_CHECKLIST.md](../03-before-launch/LAUNCH_READINESS_CHECKLIST.md)).

---

Related: [ARCHITECTURE_DESIGN.md](ARCHITECTURE_DESIGN.md) · Sprint PRDs · `docs/BUILD_PLAN.md`.
