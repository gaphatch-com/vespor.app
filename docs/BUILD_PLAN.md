# Scholr — Build Plan & Execution Roadmap
**Companion to the PRDs · How we actually ship: MVP by July 6, 2026 · Beta V1 by August 3, 2026**

> The PRDs (`Scholr_PRD_BetaV1.md`, `Scholr_Sprint1-5_PRD.md`) define **what** to build.
> This document defines **how** we build it — sequencing, who does what, service setup, risks, and the live task checklist.

---

## 0. Current State & Timeline Reality

_Last updated: Jun 28, 2026 — Days 2–3 written offline (schema + Clerk auth), awaiting Supabase + Clerk keys._

| Fact | Detail |
|------|--------|
| Repo state | **Day 1 done; Day 2 schema written offline.** Next.js 14 app scaffolded, pushed to GitHub (`devcnisham/scholr`, private) with CI (lint+type-check+build, green). Full 44-model `prisma/schema.prisma`, client singleton, seed (20 universities), RLS + storage SQL all written and `prisma validate`/`build` green. **No Supabase project/keys yet — migration + Studio verify pending.** No Clerk yet. |
| Build location | **`/Users/nishhaamm/projects/scholr`** (local SSD). Moved off the SMB share `/Volumes/os-projects/...` on D1 — npm/Next were timing out and corrupting `node_modules` over the network mount. The `/Volumes` copy is an abandoned backup. |
| Progress | S1: ✅ D1 · 🟡 D2 (schema offline, migration blocked on keys) · 🟡 D3 (auth offline, verify blocked on Clerk+DB keys) · ⬜ D4–D7. Sprints 2–5 not started. |
| Paper calendar | Assumes Day 1 = Jun 26. |
| Actual today | Jun 28 → Day 1 complete, ~2 days behind paper. |
| Effective runway | ~8 days to the **Jul 6 MVP**, ~36 days to the **Aug 3 Beta V1**. **Buffer days (D6–7, D14, D20–21, D28) are the margin — protect them.** |
| Hard deadlines | **Jul 6** — MVP release · **Aug 3** — Beta V1 release. Non-negotiable. |

**Next up:** Finish Day 2 — create the Supabase project + hand me keys (§5.1), then I run `db:migrate` + RLS + storage + seed and verify all 44 tables in Studio. The 44-model schema is already written and validates offline.

**Golden rule:** if a sprint slips, cut polish (S5) scope, never cut the foundation (S1) or the demo "wow" (bunk calc + AI flashcards + WhatsApp).

---

## 1. Execution Model

This is a greenfield, single-founder build where every sprint stacks on the last. So:

- **Primary driver = the main Claude Code thread (sequential).** Schema → API routes → components share heavy context; one thread keeps that context warm and avoids re-derivation.
- **Subagents used surgically**, only where they genuinely help:
  - **Parallel independent work** — e.g. draft the 39-table Prisma schema while design tokens/app shell are written.
  - **Isolated research** — current Clerk + Next 14 middleware pattern, Razorpay subscription API shape, WhatsApp Cloud API payload format (via `claude-code-guide`).
  - **Review** — `/code-review` on each sprint's diff before moving on.
- **Human-in-the-loop is mandatory** for: creating service accounts, pasting keys, real payments (Stripe/Razorpay test cards), and texting the live WhatsApp bot.

---

## 2. Roles (hats worn during the build)

These are responsibilities, not standing agents. Most are worn by the main thread in sequence; a real subagent is pulled in only where noted.

| Role | Scope | Run as |
|------|-------|--------|
| **Architect** | Schema, folder structure, env/secrets, RLS strategy, route design | Main thread per sprint; `Plan` agent for a hard sprint |
| **Builder** | Day-by-day feature implementation | Main thread |
| **Integrator** | Wiring Clerk / Supabase / Stripe / Razorpay / WhatsApp / Resend | Main thread, gated on your keys |
| **Reviewer** | Correctness + cleanup per sprint | `/code-review` skill |
| **QA** | E2E checklists at each buffer day | Main thread + you (real accounts) |
| **PM / tracker** | Live task list, blockers, done state | In-session task tracking |

---

## 2A. Agents Needed (Surgical Use)

Honest framing: this is a greenfield solo build that stacks sprint-on-sprint, so **most work runs in the main thread, not in agents.** Agents are pulled in only where they genuinely help. Nothing below is spawned unless explicitly requested.

### Agents worth using

| Agent | Where it helps in Scholr | When |
|-------|--------------------------|------|
| **`Plan`** (architect) | Designs the hard pieces before coding: 39-table schema + RLS, AI route/streaming architecture, billing + webhook flow. Returns a step plan, not code. | S1 (schema), S3 (AI), S4 (billing/WhatsApp) |
| **`general-purpose`** | Parallel *independent* build chunks — e.g. draft the full Prisma schema while the main thread writes design tokens + app shell. | S1 D2; occasionally later |
| **`claude-code-guide`** | Up-to-date how-to for integrations that drift: Clerk + Next 14 middleware, Anthropic SDK streaming, WhatsApp Cloud API payloads, Vercel cron auth. | S1 D3, S3 D17/19, S4 D24/25 |
| **`Explore`** | Read-only "where is X / what calls Y" sweeps once the codebase is large. Useless while the repo is near-empty. | S3 onward |
| **`claude`** (catch-all) | Generic fallback when a task fits none of the above. | As needed |

### ⭐ Adversarial Reviewer — "Principal Engineer + Security Expert" (the agent you asked for)

A single dedicated review agent that reads the whole change/thread with two mindsets at once:

- **Most-senior software developer** — hunts *every* bug: logic errors, race conditions, unhandled async/await, null/undefined paths, off-by-one in the bunk-calc math, broken state, N+1 Prisma queries, missing error handling, type holes, dead code, bad edge cases.
- **Cybersecurity expert (red-team mindset)** — audits for: missing auth checks on API routes, **RLS bypass / IDOR** (reading another user's subjects/notes), unverified webhook signatures (Clerk/Stripe/Razorpay/WhatsApp), secrets leaking to the client (`NEXT_PUBLIC_` misuse), injection, SSRF in signed-URL/file flows, rate-limit bypass on AI routes, OTP/phone-verification weaknesses, file-upload abuse, and PII exposure.

**How it's run:** a `general-purpose`/`claude` agent briefed with that exact dual-persona prompt, combined with the built-in skills:
- **`/code-review`** at `high`/`ultra` effort → correctness + cleanup bug pass on the sprint diff.
- **`/security-review`** → the cybersecurity audit pass.

**When it runs:**
- End of **every sprint** (on that sprint's diff) — quality gate before moving on.
- A deep full-thread pass at **S4 close** (auth + payments + webhooks all live) and again at **S5 D34** before the production deploy.

**Output:** a ranked findings list (severity × confidence) with file:line and a concrete fix for each — applied to the working tree on your approval.

> This is the most valuable agent in the whole build. Treat its sprint-end pass as mandatory, not optional.

### Agents NOT needed

- **`project-manager`** — overkill; the §4 checklist + in-session tracking already cover PM, and a PM agent just re-derives context we share.
- **`statusline-setup`** — unrelated (terminal status line only).
- A standing "team of agents" in parallel — each starts cold and re-derives the schema/context; sequential main-thread work is faster and cheaper here.

### Mental model

```
Main thread (me)  ── drives the build, holds context, writes the code
   │
   ├─ Plan agent ............... start of hard sprints (schema, AI, billing)
   ├─ general-purpose ......... parallel independent chunks (e.g. schema draft)
   ├─ claude-code-guide ....... integration "how does X work today"
   ├─ Explore ................. code searches once the repo is big (S3+)
   └─ ⭐ Adversarial Reviewer .. /code-review (high|ultra) + /security-review
                                  every sprint-end + before prod deploy
```

---

## 2B. Skills Needed

Skills are slash-commands invoked in the main thread (some pair with the Adversarial Reviewer). Mapped to when they fire in the build:

### Core build skills

| Skill | Purpose in Scholr | When |
|-------|-------------------|------|
| **`/init`** | Generate `CLAUDE.md` (codebase conventions, scripts, structure) right after scaffold so every later session has context. | S1 D1, refresh end of each sprint |
| **`/claude-api`** | **Mandatory before writing any AI code** — current model ids, streaming, structured-JSON output, token/cost params for flashcards, quiz, explainer, and WhatsApp "ask AI". Prevents wrong model ids / bad streaming. | S3 D17/18/19, S4 D25 |
| **`/code-review`** | Correctness + cleanup bug pass on each sprint diff (`high`/`ultra`). Half of the Adversarial Reviewer. | Every sprint-end (D7/14/21/28/34) |
| **`/security-review`** | Security audit of pending changes — auth, RLS/IDOR, webhook signatures, secrets. Other half of the Adversarial Reviewer. | Every sprint-end; deep at D28/D34 |
| **`/simplify`** | Quality-only cleanup (reuse, dedupe, altitude) — no bug hunting. Use on buffer days to keep the codebase lean. | D14, D20, D28 buffers |
| **`/verify`** | Run the app and observe real behavior to confirm a change works (not just tests). | Buffer days + before demo (D33/35) |
| **`/run`** | Launch/drive the Next.js app to see a feature live or grab a screenshot. | Throughout, esp. demo prep |

### Setup / workflow skills (run once, early)

| Skill | Purpose | When |
|-------|---------|------|
| **`/update-config`** | Configure `settings.json`: allow `npm`/`prisma`/`vercel`/`npx` commands without prompts, set env, optionally a Stop-hook that runs `tsc --noEmit` + lint after each turn. | S1 D1 |
| **`/fewer-permission-prompts`** | Scan the session and auto-allowlist common safe commands to cut friction across the 35-day build. | Early S1, re-run if noisy |

### Optional / situational

| Skill | Use case | Likely needed? |
|-------|----------|----------------|
| **`/review`** | Review a GitHub **PR** specifically (vs `/code-review` on the working diff). | Only if you adopt a PR workflow |
| **`/loop`** | Re-run a command on an interval (e.g. poll a Vercel deploy). | Rare — deploy waits only |
| **`/schedule`** | Scheduled **cloud** Claude routines (≠ the app's Vercel cron jobs). | No — app crons are code |
| **`/keybindings-help`** | Customize terminal shortcuts. | No — unrelated to the build |

> Note: the app's reminder/digest cron jobs (S4 D26, S5 D32) are **Vercel Cron + `vercel.json`** — written as code, *not* the `/schedule` or `/loop` skills.

---

## 3. Critical Path & Sequencing

```
S1  Scaffold → Schema+RLS → Auth → Onboarding → App shell      [blocks everything]
S2  Dashboard → Subjects → Subject detail → Files → Notes → Tasks   [blocks AI + community]
S3  Attendance → BUNK CALC ⭐ → AI Flashcards ⭐ → Quiz → Explainer   [the demo wow]
S4  Community → Stripe → Razorpay → WhatsApp ⭐ → Profile           [differentiators + revenue]
S5  Landing → Mobile → Sentry/PostHog → Emails → Seed → QA → Deploy → SUBMIT
```

**The two true risk points (start de-risking in Sprint 1):**
1. **DB schema (S1 D2)** — every later feature depends on it. Verify all 44 tables in Prisma Studio before leaving S1.
2. **Slow external approvals** — **WhatsApp Business (Meta)** and **Razorpay** can take days to approve. *Begin those account applications during Sprint 1* so they're ready by Sprint 4.

---

## 4. Live Task Checklist

> Status legend: `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked (needs you)
> This becomes the in-session tracked task list the moment we start coding.

### Sprint 1 — Foundation + Auth + Onboarding (D1–7)
- [x] **D1** Scaffold: `create-next-app@14` (TS, Tailwind, ESLint, App Router, src-dir), install deps (Clerk **v6** for Next 14 compat), shadcn/ui + 12 components, folder structure, MD3 Tailwind tokens, globals.css (Manrope+Inter, light/dark), util/lib/store/types, root layout providers (Clerk guarded until keys exist), Prettier, git init. `build`/`lint`/`dev` green. _Note: project moved to local disk; GitHub remote + Vercel deploy deferred._
- [~] **D2** Supabase + Prisma: full 44-model `schema.prisma` ✅, client singleton ✅, seed (20 universities) ✅, `rls.sql` + `storage.sql` ✅, db scripts via `dotenv -e .env.local` ✅, `prisma validate`/`build` green ✅. **Pending keys:** `db:migrate` (enable pgvector + create tables), apply `rls.sql` + `storage.sql` (`scholr-files` bucket), `db:seed`, verify all 44 tables in Studio  ⟵ **critical path**
- [~] **D3** Clerk auth (written offline, guarded so build stays green without keys): `middleware.ts` (protects `/dashboard`,`/onboarding`) ✅, `(auth)` sign-in/sign-up pages + layout ✅, `/api/webhooks/clerk` (svix-verified `user.created/updated/deleted` → Prisma upsert user + FREE subscription) ✅, `use-user` hook + `/api/user/me` ✅, auth-aware root redirect ✅, `svix` dep ✅, `lint`/`build` green ✅. **Pending keys:** Clerk pub/secret keys to test sign-in; webhook needs Supabase DB (D2) + `CLERK_WEBHOOK_SECRET` (set after first deploy) to verify end-to-end
- [ ] **D4** Onboarding: 4-step flow (mode → university → branch → year), progress UI, `/api/onboarding/complete` → `student_profiles`, redirect to dashboard
- [ ] **D5** App shell: Sidebar, TopBar, dashboard layout wrapper, Zustand store, TanStack Query provider, shadcn theme vars, TS types
- [ ] **D6–7** Buffer: E2E auth→onboarding→dashboard test, `tsc --noEmit`, lint, mobile 375px check, Vercel staging + prod deploy
- [ ] **D7 ⭐ Adversarial Review #1** (first run): `/code-review` (high) + `/security-review` on the S1 diff — focus on auth gaps, RLS/IDOR on early routes, Clerk webhook signature verification, `NEXT_PUBLIC_` secret leaks. Fix findings before S2.
- [ ] **DoD**: `npm run build` zero TS errors · 44 tables in Studio · Clerk webhook creates user+subscription · live on Vercel · Adversarial Review #1 findings resolved

### Sprint 2 — Dashboard + Subjects + Notes + Files (D8–14)
- [ ] **D8** Home dashboard: stats/subjects/tasks/activity API routes, streak counter, mastery cards, Recharts weekly chart, task widget, continue-learning
- [ ] **D9** Subject library: CRUD API, SubjectCard, create dialog, color picker, filter/sort, empty state, free-tier 5-subject gate
- [ ] **D10** Subject detail: `[id]` page, header w/ stats, 4 tabs (notes/files/attendance/tasks), breadcrumb, 404 on wrong owner
- [ ] **D11** File upload: drag-drop component, Supabase Storage helper, upload/list/delete API, storage meter (1GB/10GB), plan limit enforcement, file list w/ signed-URL download
- [ ] **D12** Notes editor: TipTap install, NoteEditor w/ toolbar, debounced auto-save, note CRUD API, NoteList (pin/tags), client search
- [ ] **D13** Task tracker: task CRUD API, create sheet, TaskRow, overdue detection, dashboard widget wire-up, subject-detail tasks tab
- [ ] **D14** Buffer: mobile pass (375px), loading skeletons, empty states, error toasts, Prisma query optimization
- [ ] **D14 ⭐ Adversarial Review #2**: `/code-review` (high) + `/security-review` on S2 diff — IDOR on subjects/notes/files/tasks routes, signed-URL abuse, storage-limit bypass, N+1 Prisma queries. Fix before S3.
- [ ] **DoD**: dashboard real data · subject CRUD · file→Storage+row · notes auto-save · tasks CRUD · responsive · Review #2 resolved

### Sprint 3 — Attendance + AI Study Tools (D15–21)
- [ ] **D15** Attendance: page, attendance CRUD API, mark dialog (present/absent/late), duplicate prevention, history list, weekly timetable, `attendance_settings`
- [ ] **D16 ⭐** Bunk calculator: AttendanceRing SVG, `bunk-calculator.ts` math, BunkCalculator UI (threshold slider, "what if" simulator), summary API, dashboard warning banner — **verify math by hand**
- [ ] **D17 ⭐** AI flashcards: `/api/ai/flashcards/generate` (Claude → JSON), rate limiting (`ai_usage_logs`), generator UI, deck management, 3D flip study UI
- [ ] **D18** AI quiz: `/api/ai/quiz/generate` + submit, setup→quiz→results→review flow, score ring, quiz history
- [ ] **D19** AI explainer: `/api/ai/explain` streaming, simple/detailed/feynman modes, study-tools hub (bento grid), usage banner, save-as-note
- [ ] **D20–21** Buffer: centralized rate-limit middleware, ProUpgradePrompt, streaming error handling, loading states, input validation, E2E S3 test
- [ ] **D21 ⭐ Adversarial Review #3**: `/code-review` (high) + `/security-review` on S3 diff — verify bunk-calc math by hand, AI rate-limit bypass, prompt-injection / unvalidated Claude JSON, AI-route auth, cost/abuse on generate endpoints. Fix before S4.
- [ ] **DoD**: attendance saves · bunk math correct · all 3 AI tools call Claude & persist · free cap 3/day enforced · Review #3 resolved

### Sprint 4 — Community + Billing + WhatsApp (D22–28)
- [ ] **D22** Community: page + grid, CommunityFileCard, community API (list/upload/verify/download), upload sheet, university filter, download counter
- [ ] **D23** Stripe: install, products/prices (₹99/mo, ₹799/yr), checkout API, webhook handler, customer portal, pricing page, `plan-gate.ts`
- [ ] **D24** Razorpay: install, plans, subscribe API, RazorpayButton widget, webhook handler (HMAC verify), pricing-page India section, locale detection
- [ ] **D25 ⭐** WhatsApp core: webhook GET verify + POST handler, phone verify/OTP flow, "save note" + "ask ai" commands, `sendWhatsAppMessage` helper, help message, `bot_messages` log
- [ ] **D26** WhatsApp extras: "bunk" command (fuzzy match), task reminder rows, Vercel cron skeleton, link/unlink UI in profile
- [ ] **D27** Profile/settings: account/plan/whatsapp/storage/appearance/danger sections, profile update API, theme toggle, storage usage API
- [ ] **D28** Buffer: Stripe + Razorpay + WhatsApp E2E tests, community dedupe check
- [ ] **D28 ⭐ Adversarial Review #4 (deep / full-thread)**: `/code-review` (ultra) + `/security-review` — auth + payments + webhooks now all live. Audit every webhook signature (Stripe/Razorpay/WhatsApp/Clerk), OTP/phone-verification weaknesses, plan-gate bypass, IDOR across all routes, file-upload abuse, PII exposure. Highest-stakes review. Fix before S5.
- [ ] **DoD**: community filter/upload/download · Stripe + Razorpay update subscriptions via webhook · WhatsApp save/ask/bunk work · profile complete · Review #4 resolved

### Sprint 5 — Polish + Landing + Submit (D29–35)
- [ ] **D29** Landing page (SSR): hero, social proof, features grid, differentiators, pricing, seeded testimonials, waitlist CTA, nav, SEO meta
- [ ] **D30** Mobile: bottom nav (<768px), sidebar responsive behavior, page-by-page fixes, 44px tap targets, breakpoint testing
- [ ] **D31** Perf + monitoring: Sentry (wizard + error boundaries), PostHog (provider + key events), skeleton audit, Lighthouse ≥85, image optimization
- [ ] **D32** Emails (Resend): welcome/pro-upgrade/digest/attendance-alert templates, send helpers, trigger points, cron routes, `vercel.json`
- [ ] **D33** Seed/demo: `demo@scholr.app` account, `demo-seed.ts` (5 subjects, 15 notes, 150 attendance, 10 decks, 10 quizzes, 10 tasks, 5 community files), `WALKTHROUGH.md`
- [ ] **D34** Final QA: full checklist across all flows, custom domain, update all webhook URLs to prod, audit ~22 env vars in Vercel, final deploy
- [ ] **D34 ⭐ Adversarial Review #5 (final, pre-deploy)**: `/code-review` (ultra) + `/security-review` on the full app — last gate before production. No committed secrets, all routes auth-gated, RLS enforced, all webhooks signature-verified, prod env hygiene. Must be clean before D35 submit.
- [ ] **D35 🚀** Submit: smoke test, demo video, investor one-pager, tag `v0.1.0-beta`, open waitlist, share deliverables

---

## 5. Service Setup Guide (click-by-click, in the order you'll need them)

> ⏰ **Start the two ⏰ items NOW, during Sprint 1** — their approval is slow and they block Sprint 4.

### 5.1 Supabase — *needed Sprint 1, Day 2*
1. Go to **supabase.com** → sign in → **New project**.
2. Name `scholr-beta`, set a strong DB password (save it), pick region closest to India (e.g. `ap-south-1` Mumbai), Free tier is fine for beta.
3. Wait ~2 min for provisioning.
4. **Project Settings → API**: copy **Project URL**, **anon public key**, **service_role key**.
5. **Project Settings → Database → Connection string**: copy both the **Pooling** (port 6543, for `DATABASE_URL`) and **Direct** (port 5432, for `DIRECT_URL`) strings. Swap in your DB password.
6. **SQL Editor → New query** → run `create extension if not exists vector;`
7. Hand me: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`.

### 5.2 Clerk — *needed Sprint 1, Day 3*
1. Go to **clerk.com** → sign in → **Create application**.
2. Name `Scholr`, enable sign-in methods: **Email** + **Google**.
3. From **API Keys**: copy **Publishable key** (`pk_test_…`) and **Secret key** (`sk_test_…`).
4. Webhook is set later once we have a Vercel URL: **Webhooks → Add Endpoint** → URL `https://<vercel-url>/api/webhooks/clerk`, events `user.created`, `user.updated`, `user.deleted` → copy **Signing secret** (`whsec_…`) → that's `CLERK_WEBHOOK_SECRET`.
5. Hand me: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` now; `CLERK_WEBHOOK_SECRET` after first deploy.

### 5.3 Vercel — *needed Sprint 1, Day 1/6*
1. Go to **vercel.com** → sign in with GitHub.
2. We'll `git push` to a GitHub repo first, then **Add New → Project → Import** that repo.
3. Add all env vars under **Settings → Environment Variables** (I'll give you the exact list per sprint).

### 5.4 Anthropic (Claude) — *needed Sprint 3, Day 17*
1. Go to **console.anthropic.com** → **API Keys → Create Key**.
2. Add billing / credits.
3. Hand me: `ANTHROPIC_API_KEY` (`sk-ant-…`).

### 5.5 ⏰ WhatsApp Cloud API (Meta) — *START NOW, used Sprint 4 Day 25*
> Slow: needs a Meta Business account + app review. Begin in Sprint 1.
1. **developers.facebook.com** → **My Apps → Create App** → type **Business**.
2. Add the **WhatsApp** product. This creates a test number + a **Business Account**.
3. From WhatsApp → API Setup: note **Phone Number ID**, generate a **temporary access token** (we'll later make a permanent system-user token).
4. Choose your own **Verify Token** string (any secret you invent).
5. Webhook config comes after deploy: callback `https://<vercel-url>/api/webhooks/whatsapp`, subscribe to `messages`.
6. For production you must add a real phone number and complete **business verification** — *this is the slow part; start it early.*
7. Eventually hand me: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`.

### 5.6 ⏰ Razorpay — *START NOW, used Sprint 4 Day 24*
> Slow: live mode needs KYC/business verification. Test mode works immediately.
1. **razorpay.com** → sign up → start **KYC / business verification** now (slow).
2. **Settings → API Keys** → generate **Test** keys first: `RAZORPAY_KEY_ID` (`rzp_test_…`), `RAZORPAY_KEY_SECRET`.
3. Create recurring **Plans**: ₹99/month and ₹799/year → note plan IDs.
4. **Settings → Webhooks** (after deploy): URL `https://<vercel-url>/api/webhooks/razorpay`, choose a webhook secret, subscribe to `subscription.*` + `payment.failed`.
5. Hand me: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_PLAN_MONTHLY`, `RAZORPAY_PLAN_YEARLY`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`.

### 5.7 Stripe — *needed Sprint 4, Day 23*
1. **stripe.com** → sign up → stay in **Test mode** for the build.
2. **Products → Add product** "Scholr Student Pro" → add two recurring prices: ₹99/month, ₹799/year (currency INR) → note the two `price_…` IDs.
3. **Developers → API keys**: `STRIPE_SECRET_KEY` (`sk_test_…`), `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`).
4. **Developers → Webhooks** (after deploy): endpoint `https://<vercel-url>/api/webhooks/stripe`, events `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.deleted` → copy `STRIPE_WEBHOOK_SECRET`.
5. Hand me: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`, `STRIPE_WEBHOOK_SECRET`.

### 5.8 Resend — *needed Sprint 5, Day 32*
1. **resend.com** → sign up → **API Keys → Create**.
2. **Domains → Add domain** (e.g. `mail.scholr.app`) and add the DNS records it shows (slowish DNS propagation — start mid-S4 if you have the domain).
3. Hand me: `RESEND_API_KEY`, `EMAIL_FROM`.

### 5.9 Sentry + PostHog — *needed Sprint 5, Day 31*
- **Sentry**: sentry.io → new **Next.js** project → copy **DSN** + create an **auth token** → `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`.
- **PostHog**: posthog.com → new project → copy **Project API key** → `NEXT_PUBLIC_POSTHOG_KEY`, host `https://app.posthog.com`.

### 5.10 Domain (optional) — *Sprint 5, Day 34*
- Buy `scholr.app` (or similar), add it in Vercel → Domains, update DNS, then update `NEXT_PUBLIC_APP_URL` + every webhook URL above to the real domain.

---

## 6. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| WhatsApp business verification delay | High | Blocks S4 differentiator | **Start Meta app now**; demo with test number if verification lags |
| Razorpay KYC delay | High | Blocks India billing | **Start KYC now**; Stripe test mode covers the demo if needed |
| 39-table schema error | Medium | Cascades into every sprint | Extra care D2; verify in Studio; RLS tested before S2 |
| Timeline slip (already ~2 days) | Medium | Misses Jul 6 MVP / Aug 3 Beta | Protect buffer days; cut S5 polish before cutting features |
| AI JSON parsing flakiness (Claude) | Medium | Flashcard/quiz failures | Strict prompt + JSON validation + retry path |
| Claude model id drift | Low | Build-time confusion | Use current ids (e.g. `claude-sonnet-4-6`); confirm via claude-api skill at S3 |
| Solo-founder bandwidth on QA | Medium | Bugs reach demo | Buffer-day E2E checklists are mandatory, not optional |

---

## 7. Immediate Next Actions

**You (in parallel, today):**
1. ⏰ Start **WhatsApp Business (Meta)** app + verification — §5.5.
2. ⏰ Start **Razorpay** signup + KYC — §5.6.
3. Create **Supabase** project + **Clerk** app and send me those keys — §5.1, §5.2 (unblocks Sprint 1 verification).

**Me, when you say go:**
1. Sprint 1 Day 1 — scaffold the Next.js app + design system + folder structure + git, and turn this checklist into a live tracked task list.
2. Pause at each point where I need a key, with the exact env var named.

---

*Scholr · Build Plan · Companion to Beta V1 PRDs · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
