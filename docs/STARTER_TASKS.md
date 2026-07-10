# Scholr — Starter Tasks (Board)

**Ready-to-paste task list for your board (GitHub Issues / Jira `SCHOLV1` / Trello).**

> **How to use:** copy any section into your board. Each `- [ ]` line is one task/card — the **`@owner`** is the assignee, the **→** is the "done when" (acceptance criteria). Do them top-to-bottom: **M0 unblocks everything**, so it goes first. Detailed how-to for each is in the owner's playbook in [`team/`](./team/). Keep tasks small; if one feels bigger than ~2 days, split it.
>
> **To turn a line into a GitHub Issue:** the text before `—` is the **title**, the `→ done when …` is the **body/acceptance criteria**, and `@owner` is the **assignee**.

---

## 🔴 Milestone M0 — Unblock (do first; everyone waits on this)

- [ ] **Create the Supabase project** — `@Sarosh` → project exists; 5 keys copied into `.env.local`.
- [ ] **Enable pgvector** — `@Sarosh` → `create extension if not exists vector;` run successfully.
- [ ] **Run the database migration (44 tables)** — `@Sarosh` `@Ayham` → `npm run db:migrate` succeeds; all 44 tables visible in Studio.
- [ ] **Apply Row-Level Security + storage SQL** — `@Sarosh` → `prisma/rls.sql` and `prisma/storage.sql` run without errors.
- [ ] **Seed universities** — `@Sarosh` → `npm run db:seed`; 22 universities present.
- [ ] **Set up Vercel + deploy** — `@Sarosh` → repo connected, env vars added, first deploy live.
- [ ] **Wire Clerk + verify auth end-to-end** — `@Nisham` → sign-up → onboarding → dashboard works on the deployed URL; webhook syncs the user to the DB.
- [ ] **Set up the board + invite the team** — `@Nisham` → all M0–M2 tasks created as cards with owners and due dates.

---

## 🟡 Milestone M1 — Onboarding + app shell

- [ ] **Finish onboarding wizard → DB** — `@Affan` → mode→university→branch→year submits to `/api/onboarding/complete`; writes `student_profiles`.
- [ ] **Verify onboarding + universities APIs** — `@Ayham` → `POST /api/onboarding/complete` and `GET /api/universities` return correct data, scoped to the user.
- [ ] **Polish sidebar / topbar / app layout** — `@Affan` → nav works, theme toggle works, responsive at 375px.

---

## 🟢 Milestone M2 — Dashboard + subjects

- [ ] **Subjects API (CRUD)** — `@Ayham` → `GET/POST /api/subjects`, `PUT/DELETE /api/subjects/[id]`; all scoped to current user.
- [ ] **Dashboard data endpoints** — `@Ayham` → endpoints for streak, mastery %, weekly activity.
- [ ] **Subject library UI** — `@Affan` → list + progress cards, create/edit dialog, color picker, filter/sort (mock data first, then live API).
- [ ] **Subject detail page (tabs)** — `@Affan` → tab layout: Notes / Files / Attendance / Tasks.
- [ ] **Dashboard UI** — `@Affan` → streak, mastery cards, Recharts activity chart, task widget on real data.
- [ ] **Agree subjects/dashboard API shapes** — `@Ayham` `@Affan` → shared types written in `src/types/index.ts` before UI is wired.

---

## 🟢 Milestone M3 — Notes + files + tasks

- [ ] **Notes API (CRUD + search)** — `@Ayham` → create/read/update/delete notes; full-text search; TipTap JSON stored.
- [ ] **Notes editor UI (TipTap)** — `@Affan` → rich text, auto-save, pin, tags, search.
- [ ] **Storage buckets + signed URLs** — `@Sarosh` → buckets configured with 1 GB / 10 GB limits; signed URLs work.
- [ ] **File upload API (metadata)** — `@Ayham` → saves records to `storage_files`.
- [ ] **File upload UI** — `@Affan` → drag-drop, file list, storage meter.
- [ ] **Tasks API (CRUD)** — `@Ayham` → due date, priority, subject link, completed.
- [ ] **Task tracker UI** — `@Affan` → create/edit, overdue highlights, shows on dashboard.

---

## ⭐ Milestone M4 — Attendance + bunk calculator (key demo)

- [ ] **Attendance API** — `@Ayham` → mark present/absent/late; list; edit/delete; no duplicate mark per subject+date.
- [ ] **Bunk-calculator logic** — `@Ayham` → `src/lib/bunk-calculator.ts` returns `canBunk`, `mustAttend`, `projectedPercentage`; math verified by hand.
- [ ] **Attendance summary API** — `@Ayham` → `GET /api/attendance/summary?subjectId=` returns `{attended,total,percentage,canBunk,mustAttend}`.
- [ ] **Attendance UI** — `@Affan` → mark present/absent/late, history list.
- [ ] **AttendanceRing component** — `@Affan` → SVG ring, color-coded by threshold.
- [ ] **BunkCalculator UI** — `@Affan` → "can bunk X" / "attend X more"; threshold slider; "what if" simulator.

---

## ⭐ Milestone M5 — AI study tools (paid hook)

- [ ] **Add Anthropic SDK + key** — `@Sarosh` → `@anthropic-ai/sdk` installed; `ANTHROPIC_API_KEY` set.
- [ ] **Flashcards generate API** — `@Sarosh` → `POST /api/ai/flashcards/generate`; returns JSON cards; saves deck + cards; logs usage.
- [ ] **Quiz generate API** — `@Sarosh` → `POST /api/ai/quiz/generate`; MCQs saved to `quiz_sessions` + `quiz_questions`.
- [ ] **AI rate limiting** — `@Sarosh` → `src/lib/ai-rate-limit.ts`; free = 3/day, Pro unlimited; returns 429 when exceeded.
- [ ] **Share AI endpoint shapes with Affan** — `@Sarosh` → request/response documented so UI builds in parallel.
- [ ] **Study-tools hub UI** — `@Affan` → bento grid of tools + free-usage banner.
- [ ] **Flashcard generator + flip study UI** — `@Affan` → generate → preview → flip study (prev/next, progress).
- [ ] **Quiz session UI** — `@Affan` → setup → question flow → results (score ring) → review mode.

---

## 💳 Milestone M6 — Billing

- [ ] **Stripe checkout API** — `@Nisham` → `/api/billing/stripe/checkout` creates a subscription session.
- [ ] **Stripe webhook handler** — `@Nisham` → verifies signature; updates `subscriptions` to pro/free.
- [ ] **Plan gating** — `@Nisham` → `src/lib/plan-gate.ts`; Pro features blocked for free users.
- [ ] **Pricing page** — `@Nisham` `@Affan` → Free vs Pro table + upgrade CTA.
- [ ] **Deploy/config support for webhooks** — `@Sarosh` → webhook URL + secrets set in Vercel.

---

## 🚀 Milestone M7 — Landing + QA + ship

- [ ] **Landing page** — `@Nisham` `@Affan` → hero, features, pricing, waitlist CTA; SSR/SEO.
- [ ] **Mobile pass (375px)** — `@Affan` → every screen works on mobile; bottom nav.
- [ ] **Seed a demo account** — `@Ayham` → 5 subjects with notes, attendance, flashcards for the demo.
- [ ] **Adversarial review** — `@Nisham` → run `/code-review high` + `/security-review`; fix auth/RLS/secret findings.
- [ ] **Production deploy + custom domain** — `@Nisham` `@Sarosh` → live on the real domain; build green.

---

## 🧭 Operations & Quality (Sumayya — ongoing from day one)

- [ ] **Set up tracking sheets** — `@Sumayya` → Bug Log, Progress Tracker, Feedback, and Community Content sheets/folder created.
- [ ] **Own the board** — `@Sumayya` → cards kept current (To-do / Doing / Review / Done), daily.
- [ ] **Daily standup summary** — `@Sumayya` → post who's doing what + who's blocked, each day.
- [ ] **Test each finished feature** — `@Sumayya` → run it on desktop + phone; log bugs with screenshots in the Bug Log.
- [ ] **Re-test fixed bugs** — `@Sumayya` → confirm fixes and close them out.
- [ ] **Pre-release test pass** — `@Sumayya` → check all main flows before MVP (Jul 6) and Beta (Aug 1).
- [ ] **Seed community content** — `@Sumayya` → gather 100+ verified notes/past papers; organize; upload + tag when the feature is ready.
- [ ] **Demo account content** — `@Sumayya` `@Ayham` → 5 subjects with notes, attendance, and flashcards for the launch demo.
- [ ] **Support inbox & waitlist** — `@Sumayya` → answer early users, collect feedback into the Feedback sheet, send waitlist updates.

---

## Standing tasks (every sprint)

- [ ] **Daily standup (10 min)** — `@all` → each posts done / doing / blocked.
- [ ] **Review open PRs** — `@Nisham` → reviewed within a day; `main` stays green.
- [ ] **Keep the board current** — `@Sumayya` → move cards across To-do / Doing / Review / Done.

---

*Tip: paste M0 into your board today and assign it. Once M0 is green, M1–M2 open up for everyone in parallel.*
