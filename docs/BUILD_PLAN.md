# Vespor — Build Plan & Execution Roadmap

> **Current delivery (2026-12-03)** — [Project status](PROJECT_STATUS.md) · [Active Jira board](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234) · [Lifecycle backlog](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234/backlog) · [Beta V1 release](https://gaphatch.atlassian.net/projects/VAS/versions/10039). The dated milestones below are historical.
**Companion to the PRDs · How we actually ship: MVP by July 6, 2026 · Beta V1 by August 1, 2026**

> The PRDs (`Vespor_PRD_BetaV1.md`, `Vespor_Sprint1-5_PRD.md`) define **what** to build.
> This document defines **how** we build it — sequencing, who does what, service setup, risks, and the live task checklist.

---

## Marketing homepage verification — December 4

[VAS-24](https://gaphatch.atlassian.net/browse/VAS-24) finishes the current homepage by stacking the pricing cards below 360 px and using the launch-stage CTA label and destination in the footer. The existing layout and copy were used for the desktop and mobile review.

The full-site production build passed Chromium checks at 1440, 390, and 320 px for overflow, hero images, feature and pricing links, mobile menu focus and Escape, and navigation to the waitlist. Lint, build, Prisma validation, and 227 frontend tests passed. Founder review is pending before the VAS-21 release QA handoff.


## 0. Current State & Timeline Reality

_Last updated: Jul 6, 2026 — **MVP shipped and live**; the Clerk-keys blocker described below is resolved (Clerk connected since Jul 3). Kept for history; see `docs/project-space/master-overview.md` for current state._

| Fact | Detail |
|------|--------|
| Repo state | **MVP live in production**: **https://vespor.app** (also `scholr-in.vercel.app`, Vercel `scholr` project, auto-deploys from `main`). Supabase connected (project `jhzlyipurjooqclnlijk`): 44 tables + pgvector + RLS on all + storage + 20 universities. Built & verified E2E on prod (10/10, Jul 6): onboarding, app shell, dashboard, subjects (CRUD + 5-subject free gate), notes (TipTap), files (Storage), tasks, attendance + bunk calculator, AI suite (flashcards, quiz, explainer, mindmap, chat — via **DeepSeek**), student streams, admin dashboard, settings, pricing + contact, landing page, **Stripe billing** (code built & guarded, pending keys), and a **native SwiftUI iOS app (`mobile-native/`)**, iOS-simulator-verified. **Security audit complete (Dec 2):** Semgrep clean, CodeQL 1 FP, npm audit clean. **Lighthouse:** Perf 55 / A11y 96 / BP 77 / SEO 91. **Load test:** k6 p95=12.3s (cold starts). |
| Build location | **`/Users/nishhaamm/projects/scholr`** (local SSD). The SMB share `/Volumes/os-projects/...` is an abandoned backup — npm/Next corrupt over it. |
| Progress | S1 ✅ · S2 ✅ (incl. subject-detail `[id]` page) · S3 ✅ · S4 ✅ (community, Stripe + Razorpay, WhatsApp bot, profile/settings — all built & guarded) · S5 ✅ landing · monitoring · emails · demo seed · native iOS (SwiftUI, verified in Simulator) · full E2E QA (10/10 on prod) · ⬜ perf/Lighthouse pass still open. **MVP shipped Jul 6; remaining Beta work is service keys (Stripe/Razorpay/WhatsApp/Resend/Sentry/PostHog) + production Clerk/custom domain.** |
| Actual today | Jul 6, 2026 — MVP release day, shipped. |
| Effective runway | Done: **Jul 6 MVP**. ~26 days to **Aug 1 Beta V1**. |
| Hard deadlines | **Jul 6** — MVP release ✅ done · **Aug 1** — Beta V1 release. |

**Current gate:** none for MVP — it's live on `vespor.app` (the only production domain — the `scholr.ed.co` custom domain plan was dropped 2026-07-14, `vespor.app` is enough). For Beta: production Clerk instance, plus Stripe/Razorpay/WhatsApp/Resend/Sentry/PostHog keys (all guarded, code-complete). Full detail: `docs/project-space/TASKS.md`.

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

| Agent | Where it helps in Vespor | When |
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

| Skill | Purpose in Vespor | When |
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
- [x] **D2** Supabase + Prisma: full 44-model `schema.prisma`, client singleton, seed (20 universities), `rls.sql` + `storage.sql`, db scripts. **Live:** Supabase project `jhzlyipurjooqclnlijk` — 44 tables + pgvector + RLS on all + storage + 20 universities seeded.
- [x] **D3** Clerk auth: `middleware.ts`, `(auth)` sign-in/sign-up pages, `/api/webhooks/clerk` (svix-verified → Prisma upsert user + FREE subscription), `use-user` hook + `/api/user/me`, auth-aware root redirect. Keys connected Jul 3; sign-in verified end-to-end on prod.
- [x] **D4** Onboarding: flow + progress UI, `/api/onboarding/complete` → `student_profiles`, redirect to dashboard
- [x] **D5** App shell: Sidebar, TopBar, dashboard layout, Zustand store, TanStack Query provider, theme vars, TS types
- [x] **D6–7** Buffer: E2E auth→onboarding→dashboard test — done, unblocked once Clerk keys landed Jul 3; re-verified 10/10 on prod Jul 6.
- [~] **D7 ⭐ Adversarial Review #1** — the formal D7-slot review didn't run standalone; ad-hoc `/security-review` + `/code-review high` ran Jul 4 on the streams diff (clean, 1 finding fixed #40). See `docs/project-space/WORKLOG.md` (2026-07-04).
- [x] **DoD**: build zero TS errors ✅ · 44 tables in Studio ✅ · live on Vercel ✅ · Clerk webhook E2E ✅ (verified Jul 3+)

### Sprint 2 — Dashboard + Subjects + Notes + Files (D8–14)
- [x] **D8** Home dashboard: stats/subjects/tasks/activity, streak, mastery cards, weekly chart, task widget
- [x] **D9** Subject library: CRUD API, cards, create dialog, filter/sort, empty state, **free-tier 5-subject gate** (enforced in `/api/subjects`, Jul 2)
- [x] **D10** Subject detail `[id]` page — built: header (name/code/mastery) + notes/tasks/files sections + attendance link; cards link to it. (Sub-resources also remain as standalone pages.)
- [x] **D11** File upload: drag-drop, Supabase Storage helper, upload/list/delete API, storage meter, signed-URL download
- [x] **D12** Notes editor: TipTap, toolbar, debounced auto-save, note CRUD API, list (pin/tags), search
- [x] **D13** Task tracker: task CRUD API, create sheet, overdue detection, dashboard widget
- [~] **D14** Buffer: responsive/skeletons/empty states/toasts — largely in place; not formally audited
- [!] **D14 ⭐ Adversarial Review #2** — not yet run. Run before beta (IDOR on subjects/notes/files/tasks, signed-URL abuse, storage-limit bypass).
- [x] **DoD**: dashboard real data · subject CRUD · file→Storage+row · notes auto-save · tasks CRUD · responsive (Review #2 pending)

### Sprint 3 — Attendance + AI Study Tools (D15–21)
- [x] **D15** Attendance: page, CRUD API (`/api/attendance` + `[id]` + `settings`), mark present/absent/late, history
- [x] **D16 ⭐** Bunk calculator: `bunk-calculator.ts` math, ring UI, threshold/"what if", summary — **math should still be re-verified by hand in Review #3**
- [x] **D17 ⭐** AI flashcards: `/api/ai/flashcards/generate`, rate limiting (`ai_usage_logs`), generator + deck mgmt + flip UI. _Note: AI provider is **DeepSeek** (`deepseek-chat`, OpenAI-compatible; was Groq), not Claude — set `DEEPSEEK_API_KEY`._
- [x] **D18** AI quiz: `/api/ai/quiz/generate` + submit, results/review flow, quiz history
- [x] **D19** AI explainer: `/api/ai/explain`, modes, study-tools hub. _(Also built beyond plan: `/api/ai/mindmap` + `/api/ai/chat` copilot.)_
- [~] **D20–21** Buffer: rate-limit lib (`ai-rate-limit.ts`) ✅, streaming/loading states ✅; centralized validation not formally audited
- [!] **D21 ⭐ Adversarial Review #3** — not yet run. Run before beta (verify bunk math, AI rate-limit bypass, unvalidated model JSON, AI-route auth/cost).
- [x] **DoD**: attendance saves · bunk math computed · all AI tools call the model & persist · free cap 3/day enforced (Review #3 pending)

### Sprint 4 — Community + Billing + WhatsApp (D22–28)
- [x] **D22** Community: real API (list/upload/download, university + search filters), grid, upload composer, Pro-gated upload, download counter. Verify (moderation) UI deferred.
- [x] **D23** Stripe: `stripe` dep, checkout API, portal API, webhook handler (signature-verified), `plan-gate.ts`, settings wiring, pricing page. **Pending:** live keys + price IDs + register webhook endpoint
- [x] **D24** Razorpay: subscribe API + hosted checkout, HMAC-verified webhook, PlanActions India-first. **Pending:** keys + webhook registration
- [x] **D25 ⭐** WhatsApp core: signature-verified webhook, phone/OTP link, save/ask commands, `sendWhatsAppMessage`. **Pending:** approval + keys + DB migration (`verifyCode` fields)
- [x] **D26** WhatsApp extras: "bunk" command (real attendance + bunk-calc), link/unlink UI in Settings. Reminders cron via B6 digest.
- [x] **D27** Profile/settings: account + plan + appearance + sign-out + **WhatsApp link + storage-usage bar**
- [~] **D28** Buffer: E2E tests pending Clerk keys; build/lint green across all of the above
- [~] **D28 ⭐ Adversarial Review #4** — Stripe diff `/security-review` (clean) + a session-wide security review of community/Razorpay/WhatsApp/emails/monitoring (clean; OTP hardened to CSPRNG). Full `/code-review` pass still owed.
- [x] **DoD**: community ✅ · Stripe ✅ + Razorpay ✅ via webhook · WhatsApp save/ask/bunk ✅ · profile ✅ (Review #4 partial)

### Sprint 5 — Polish + Landing + Submit (D29–35)
- [x] **D29** Landing page: auth-aware marketing `page.tsx` (hero, features, differentiators, pricing CTA) — refine copy/testimonials later
- [x] **D30** Mobile: responsive web ✅ + PWA ✅ + **native SwiftUI iOS app (`mobile-native/`)** (Jul 9). Capacitor WebView wrapper removed — native is the path forward.
- [~] **D31** Perf + monitoring: Sentry + PostHog wired & guarded (init + pageviews + `capture`). **Lighthouse audit complete (Dec 2):** Perf 55 / A11y 96 / BP 77 / SEO 91 — production build with caching/edge will improve Perf/BP significantly. **Load test complete:** k6 p95=12.3s (cold starts + auth redirects). **Pending:** DSN/keys
- [x] **D32** Emails (Resend): welcome/upgrade/task-digest templates + triggers (Clerk + Stripe webhooks) + `/api/cron/task-digest`. **Pending:** key + domain + `vercel.json` cron
- [x] **D33** Seed/demo: `demo-seed.ts` (Pro demo user: 5 subjects, 15 notes, 10 tasks, ~150 attendance, 10 decks, 10 quizzes, 5 community files) + `db:seed:demo` + `docs/WALKTHROUGH.md`
- [ ] **D34** Final QA: full checklist, custom domain, prod webhook URLs, env audit, final deploy
- [x] **D34 ⭐ Adversarial Review #5 (final, pre-deploy)** — completed 2026-12-02 (Semgrep/CodeQL/npm audit clean, log injection fixed, JSX escaping fixed)
- [ ] **D35 🚀** Submit: smoke test, demo video, one-pager, tag, open waitlist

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
2. Name `Vespor`, enable sign-in methods: **Email** + **Google**.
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

### 5.5a ✅ Telegram Bot API — *the primary/universal bot channel (free + Pro), added Jul 14*
> Fast to set up (no approval): chat **@BotFather** → `/newbot` → get `TELEGRAM_BOT_TOKEN`. Choose a `TELEGRAM_WEBHOOK_SECRET` (any secret; echoed in the `X-Telegram-Bot-Api-Secret-Token` header). Note the bot username → `TELEGRAM_BOT_USERNAME` (for the `t.me/<bot>?start=<code>` deep link). Register the webhook (`setWebhook` with `url=https://vespor.app/api/webhooks/telegram` + `secret_token`). DB `telegram_accounts` table already created (`db:push`, Jul 14). Optional self-host via `TELEGRAM_API_BASE_URL` (`tdlib/telegram-bot-api`).

### 5.5b ⏰ WhatsApp Cloud API (Meta) — *Pro-only channel; slow approval, START NOW*
> Slow: needs a Meta Business account + app review. Begin in Sprint 1. (WhatsApp is gated to Student Pro; Telegram above covers the free tier.)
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
2. **Products → Add product** "Vespor Student Pro" → add two recurring prices: ₹99/month, ₹799/year (currency INR) → note the two `price_…` IDs.
3. **Developers → API keys**: `STRIPE_SECRET_KEY` (`sk_test_…`), `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`).
4. **Developers → Webhooks** (after deploy): endpoint `https://<vercel-url>/api/webhooks/stripe`, events `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.deleted` → copy `STRIPE_WEBHOOK_SECRET`.
5. Hand me: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`, `STRIPE_WEBHOOK_SECRET`.

### 5.8 Resend — *needed Sprint 5, Day 32*
1. **resend.com** → sign up → **API Keys → Create**.
2. **Domains → Add domain** (e.g. `mail.vespor.app`) and add the DNS records it shows (slowish DNS propagation — start mid-S4 if you have the domain).
3. Hand me: `RESEND_API_KEY`, `EMAIL_FROM`.

### 5.9 Sentry + PostHog — *needed Sprint 5, Day 31*
- **Sentry**: sentry.io → new **Next.js** project → copy **DSN** + create an **auth token** → `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`.
- **PostHog**: posthog.com → new project → copy **Project API key** → `NEXT_PUBLIC_POSTHOG_KEY`, host `https://app.posthog.com`.

### 5.10 Domain (optional) — *Sprint 5, Day 34*
- Buy `vespor.app` (or similar), add it in Vercel → Domains, update DNS, then update `NEXT_PUBLIC_APP_URL` + every webhook URL above to the real domain.

---

## 6. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| WhatsApp business verification delay | High | Blocks S4 differentiator | **Start Meta app now**; demo with test number if verification lags |
| Razorpay KYC delay | High | Blocks India billing | **Start KYC now**; Stripe test mode covers the demo if needed |
| 39-table schema error | Medium | Cascades into every sprint | Extra care D2; verify in Studio; RLS tested before S2 |
| Timeline slip (already ~2 days) | Medium | Misses Jul 6 MVP / Aug 1 Beta | Protect buffer days; cut S5 polish before cutting features |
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

*Vespor · Build Plan · Companion to Beta V1 PRDs · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*


### 2026-11-01 ? Public website visual refresh

Retained the marketing page structure and interactive demos. Added a web-scoped paper/graphite/forest theme, quieter Hanken typography and card corners, solid accents in place of pastel gradients, and a geometric V identity in public brand placements and the browser icon. Removed the Nunito font request and continuous decorative floating. Native app tokens remain unchanged. Validation results are recorded in the accompanying chat.


### 2026-11-01 - Lower homepage redesign

Preserved the hero and the Everything in one app introduction. Replaced the lower homepage card grid with six editorial product chapters: attendance, working bunk calculator, study/flashcards, widgets, pricing, and FAQ; added a full-width waitlist close and a homepage-scoped forest footer. The interactive phone demo stays paused. Existing prices, plan entitlements, forms, and sample flashcard behavior are retained.

Art direction follow-up: layered paper attendance artwork with animated dial and meters, restrained scroll parallax, kinetic editorial type, a forest widget chapter, and an acid-paper study/invitation treatment. Reduced-motion alternatives included. Validation: lint, production build (isolated .next-verify output), and Prisma schema validation passed. Browser automation was intermittent; mobile visual QA remains unverified.

Restored prior homepage coverage in the new design: catch-up and task screen crops, marks/CGPA visual, offline sync preview, class/deadline reminders, feature ribbon, all widget variants, and the static Today phone showcase. Interactive phone behavior stays paused.

Homepage refinement: removed the duplicate phone showcase, repeated feature summaries, repeated reminders card, feature marquee and redundant interlude. Kept one dedicated widget section, one essentials row and the working calculators/flashcards. Added a large responsive VESPOR wordmark to the footer.

Public page refinement: redesigned waitlist (including confirmation state), pricing, FAQ with topic navigation, and support with direct email/data help. Preserved plan entitlements, FAQ content and existing signup behavior. Added restrained scroll entrances, staggered copy and phone motion to feature cards, with reduced-motion support. Simplified repeated marketing copy. Footer now uses dim title-case Vespor in the logo font, with descender space so the p is fully visible.

Validation for public-page refinements: npm run lint, isolated production build, and Prisma schema validation passed. Waitlist, confirmation, pricing, FAQ, support and features all returned HTTP 200 locally. Footer descender clipping corrected with visible overflow, 1.15 line height and bottom padding.

Restored all eight distinct homepage widget assets in one responsive gallery, including small/medium class, attendance and deadline widgets, the day overview and lock-screen widgets. FAQ answers now use individual expandable cards across the homepage, FAQ and pricing pages.


## 2026-11-30 — Daily Workspace local implementation

Added `/workspace` with Today, Plan, Subjects, Tasks, Notes, private Files, manual Marks, Focus, Life Track and Settings views. The UI uses the current mint tokens and bundled fonts. Existing APIs are reused; no services, migrations or production deployment were changed. A labelled browser-only preview is available when Clerk is deliberately disabled locally; account data requires authenticated API calls.

Production redirects the workspace and preview routes to the launch page. A separate localhost:3001 server enables `NEXT_PUBLIC_WEB_BETA=true` only in development: landing CTA → Clerk sign-up/sign-in → `/workspace`. Registration remains retired in production. The auth layout keeps two sides, the existing Vespor wing wordmark, brand colors, an abstract wing illustration and uncluttered forms. Browser/app icons now share the wing mark, generated from design tokens by `scripts/gen-web-icons.mjs`.

Validation: 216 tests passed; lint, production compilation/type checking, and Prisma schema validation passed. Browser checks confirmed landing → registration, sign-in switching, preview loading, task creation/completion, and Life Track navigation. Actual account creation/login and persisted account writes have not been exercised. Mobile CSS is implemented but device verification remains pending (the browser viewport override did not change the reported layout width). This is a local implementation, not launch readiness or capacity evidence. Preview file bytes last only for the open tab; the focus timer resets when leaving its view; published-grade entry is not a full assessment-component editor. Final API integration and restore/load testing remain pending.


## 2026-11-30 — Light workspace redesign

Replaced the workspace stylesheet with a light design system across Today, Plan, Subjects, Tasks, Notes, Files, Marks, Focus, Life Track and Settings. White sidebar/content surfaces, neutral canvas, mint selected states/actions, larger body text, consistent panels/forms and responsive stacking replace the old notebook styling and dark Focus card. Today has separate summary cards; navigation promotions and verbose headings were removed. Existing persistence/auth handlers are unchanged.

Validation: lint, isolated production build, 216 tests and schema validation passed; localhost:3000/workspace returned HTTP 200. Browser access reported unavailable for this chat, so visual and responsive interaction acceptance remains pending. No commit, push or deployment.


Local review: `/workspace/preview` now renders labelled sample data on the development-only web-beta server (port 3001). It performs no account API requests; production returns not-found or auth protection. `/workspace` remains authenticated.


## 2026-11-30 — Workspace layout correction

Founder screenshot showed the previous redesign retained too much of the old sidebar/dashboard structure. Replaced desktop navigation with a horizontal header, removed the sidebar from desktop flow, combined greeting and metrics in a compact welcome band, and arranged agenda/tasks/focus as separate columns. Shared shell applies to every workspace view; tablet uses two content columns and mobile retains the drawer with stacked sections. Account and preview render the same layout component. Lint passed and localhost:3001 preview returned HTTP 200 with the v2 shell marker. Browser visual verification remains unavailable; do not treat HTTP checks as screenshot/interaction acceptance.


## 2026-11-30 — Founder dashboard references

Implemented the founder's supplied dashboard references as workspace v3: inset rounded canvas, narrow dark icon rail with accessible names/hover labels, sculpted stat cards, notes shortcut, a wide seven-day study chart built from actual study-session minutes, and smaller Focus/habit/Life Track panels. Shared rounded styling extends to subject cards, planner, task filters, notes, files, marks and settings. Existing auth/account API handlers are unchanged; account and preview share the same component. No premium/team/weather/chat claims were copied from the reference images. Chart blocks represent up to 25 minutes each; labels retain exact totals. Mobile stacks content and retains drawer navigation.

Validation: lint and isolated production build passed; preview route returned HTTP 200. Browser visual/responsive acceptance remains pending because local browser access is unavailable.


## 2026-11-30 — Individual dashboard components and logo loading

Founder selected the reference calendar, compact time tracker and circular add control. Added separate StudyCalendar, TimeTracker and AddWorkspaceControl components with distinct layouts. Calendar uses actual session dates, supports previous/next month and selected-day totals; dark tracker uses the existing Focus timer state and session-save behavior; circular add opens the existing task form. Focus Mode retains its full controls. No new widget customization or backend features are implied. Added WorkspaceLoader with animated Vespor wing and reduced-motion support for route, auth and initial data loading; removed the opening-workspace text and premature ready message.

Local preview serves HTTP 200. Visual browser verification remains pending. No commit/push/deployment.


Founder browser comments: removed redundant Workspace breadcrumb text. Local sample-data preview now uses Clerk identity for the greeting when signed in, without fetching account records; unauthenticated preview uses a neutral welcome. Lint passes.


## 2026-11-30 — Card proportions and loading skeleton

Standardized workspace gutters (24px desktop, 20px tablet), panel padding, heading scales and rounded corners. Balanced metric card heights, calendar width and tracker controls; refined planner, task, subject, note and list spacing. Latest founder reference restores a white study chart with outlined blocks. Navigation remains outside the canvas. Added a separate accessible WorkspaceSkeleton with matching metric/chart/calendar/list placeholders during initial data fetch, reduced-motion support, and no artificial loading delay. Initial auth/route loading retains the standalone Vespor logo animation without a ring.

Lint passed; preview returned HTTP 200. Auth initialization renders the logo first; dashboard skeleton is wired to the client data-loading condition. Browser access remains unavailable, so pixel-level and responsive visual acceptance is pending.


Founder update: removed the standalone logo loader and its unused component/styles. Route, auth initialization and data loading now use WorkspaceSkeleton; the standalone variant provides a full-page layout.


Founder refinements: organic MetricCard component with layered color waves, contour lines and floating icon badges; scoped lime/apricot/charcoal workspace palette. Rail can expand to show labels; the Vespor logo button itself toggles expansion with aria-expanded/aria-controls, replacing the separate expand control. Public website tokens remain unchanged.


Founder header/spacing refinements: added personalized header, Home/Add task pill, search, live local clock/date, and task-reminder popover derived from open tasks. Weather is explicitly unavailable; no fabricated data. Removed greeting subtitle, account/ready labels and footer tagline. Retained contextual save/error feedback and honest preview notice. Dashboard main/right columns now flow independently so the compact tracker follows the calendar at a consistent gap. Logo toggles sidebar with rounded Open/Close sidebar hover text. Lint and type checks passed; local preview HTTP 200.


Founder palette refinement: replaced bright lime/apricot workspace accents with restrained slate blue, charcoal, cool gray and stone tokens. Reduced decorative wave contrast and removed the greeting emoji; layout/behavior unchanged. Public site theme remains unchanged.


## 2026-11-30 — Cool glass, personal backgrounds and widget area

Founder selected cool glass. Added translucent light workspace panels with slate accents and a generated MacBook desk image at frontend/public/images/workspace/macbook-desk.png. Settings → Appearance supports JPG/PNG/WebP uploads up to 8 MB, default wallpaper and no-image mode; chosen file is decoded before saving and stored only in browser IndexedDB. Object URLs are revoked when replaced/unmounted. Images are not sent to account APIs.

The top summary region now has a widget picker (classes, tasks, focus minutes, subjects, habits completed, monthly expenses), persisted in a dedicated browser preference namespace. Add widgets opens this picker rather than a task form. Existing task creation remains in header/Tasks. Removed native title tooltips from rail items to eliminate duplication with custom hover labels.

Validation: lint, full isolated production build (including type checking) and all 216 tests passed; generated image serves HTTP 200. A concurrent standalone type-check initially hit regenerating Next type files; the subsequent full build completed successfully. Visual verification still pending due unavailable browser access.


Founder scroll/transparency refinement: lowered canvas/card opacity and background overlay/blur so wallpaper is clearer. Fixed workspace outer canvas to viewport height; only main content scrolls, with header/navigation stationary. Section navigation resets the main scroll container. Lint passed; visual browser verification remains pending.


Founder search/header refinement: extracted WorkspaceHeader into its own glass surface separated from independently scrolling main content. Search is now a button that opens an accessible native-dialog popup; Cmd/Ctrl+K opens it, Escape closes it. Searches loaded task, subject and note titles, navigates to matching filtered views, and respects unsaved-note confirmation. No external search service or account data persistence was added. Lint and standalone type checks passed. Full production build passed using the cached SWC fallback after retrying with compiler-cache access.


## 2026-11-30 — Subjects, sample semester and compact study heatmap

Added a visible Your subjects dashboard panel linking to Subjects. Founder authorized sample data only in preview: fresh semester preview namespace (older preview storage retained) contains six CS subjects, five-day timetable, eight tasks, four notes, sample grades with per-subject credits, study history, habits, expenses and a real downloadable sample text file. Account routes/data are unchanged. Compact 28-day StudyHeatmap replaces the large chart; skeleton matches the new heatmap shape. Applied warm stone glass tokens and transparent header outer panel. Prior preview snapshots remain in their old namespace.

Validation complete: lint, full production build (including type checking), and all 218 tests passed. Browser verified the compact heatmap, populated dashboard and navigation to all six sample subjects. Preview screenshot saved to /tmp/vespor-semester-preview.png; broader responsive/account-flow acceptance remains separate.


## 2026-12-01 — Subjects detail workspace

Redesigned Subjects to match the glass workspace: searchable course directory, credit/coursework totals, selected-course hero and Overview/Tasks/Notes/Grades tabs. Shows available course code/credits, attendance counts/requirement/bunk margin, weekly schedule/rooms, linked tasks and notes, published grade/GPA eligibility and assessment marks from the existing marks response. Missing metadata remains explicitly unset. Course name/code/credits can be edited via the existing subject PUT endpoint; no backend or schema changes.

Validation: lint, full isolated production build/type checks and all 218 tests passed. Browser verified subject selection and all four tabs with sample data. Server restarted on loopback localhost:3001; account data is untouched. Screenshot: /tmp/vespor-subjects-redesign.png.
