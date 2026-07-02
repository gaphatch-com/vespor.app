# Scholr — Execution Plan (MVP first, then Beta V1)

> Working plan for shipping in two milestones. **MVP → July 6, 2026**, then **Beta V1 → August 3, 2026.**
> Source of scope: [`scholr_roadmaps.md`](./scholr_roadmaps.md) (Tab 1 = MVP, Tab 2 = Beta).
> Detailed specs: [`Scholr_PRD_BetaV1.md`](./Scholr_PRD_BetaV1.md) + Sprint PRDs. Keys: [`KEYS_NEEDED.md`](./KEYS_NEEDED.md).

_Last updated: 2026-07-02._

---

## 0. Strategy

Build the **MVP** (investor-ready core) first, then layer the remaining **Beta V1** features on top.
The foundation (DB schema + auth) is already written offline — the critical unblock is **service keys**.

```
NOW ──▶ get keys ──▶ finish foundation ──▶ MVP features ──▶ MVP (Jul 6)
                                                    │
                                                    └──▶ Beta features ──▶ Beta V1 (Aug 3)
```

---

## 1. ✅ What's done

### Foundation (code written, builds green)
- [x] **D1 — Scaffold:** Next.js 14 (App Router, TS, `src/`, `@/*`), Tailwind 3.4, shadcn/ui (new-york), MD3 design tokens, Manrope/Inter fonts, light/dark theming, Providers (Clerk-guarded · TanStack Query · Theme · Toaster), ESLint/Prettier.
- [x] **D2 — Database:** full **44-model** `prisma/schema.prisma`, pgvector, seed (20 universities), `rls.sql` + `storage.sql`. **Live on Supabase** (`jhzlyipurjooqclnlijk`): 44 tables + pgvector + RLS on all + storage + 20 universities.
- [x] **D3 — Auth (guarded until keys):** Clerk middleware, sign-in/sign-up pages, svix-verified webhook → Prisma user/subscription sync, `useUser()`, `/api/user/me`, auth-aware root redirect.

### MVP feature set (built & deployed)
- [x] **Onboarding + app shell** (Sidebar/TopBar/dashboard layout, Zustand, TanStack Query)
- [x] **Dashboard** (stats, streak, mastery, weekly chart, task widget)
- [x] **Subjects** (CRUD + free-tier 5-subject gate) · **Notes** (TipTap) · **Files** (Supabase Storage) · **Tasks**
- [x] **Attendance + bunk calculator** ⭐
- [x] **AI suite** (flashcards, quiz, explainer, mindmap, chat copilot) — via **NVIDIA NIM** (Llama 3.3 70B); rate-limited per tier
- [x] **Stripe billing** (checkout, portal, signature-verified webhook, `plan-gate`) — guarded until keys
- [x] **Landing page**, pricing + contact pages, settings
- [x] **Mobile** — PWA + Capacitor `mobile/` workspace with generated **iOS + Android** projects

### Repo / tooling
- [x] Pushed to GitHub (private): `devcnisham/scholr`
- [x] CI: lint + type-check + build on every push/PR (green)
- [x] README, LICENSE (proprietary), SECURITY.md, CONTRIBUTING.md, PR + issue templates
- [x] `docs/KEYS_NEEDED.md` — credential checklist
- [x] Release **Beta v0.1** (tag `v0.1.0`, pre-release)
- [x] Timeline reset across docs → MVP Jul 6 / Beta Aug 3
- [x] SMB backup share refreshed

### Verified gates
- [x] `npm run lint` clean · `npm run build` green (7 routes + middleware) · `prisma validate` ✓

---

## 2. 🔑 Keys / connections

- [x] **Supabase** ✅ connected (project `jhzlyipurjooqclnlijk` · ap-northeast-1): 44 tables + pgvector + **RLS on all 44** + storage + **20 universities** seeded
- [x] **Vercel** ✅ deployed & live → **https://frontend-ashen-nu-40.vercel.app** (Supabase env wired)
- [ ] **Clerk** pub/secret keys → sign-in + data access (**the last remaining blocker**); then `CLERK_WEBHOOK_SECRET` after webhook setup
- [ ] **NVIDIA NIM** `NVIDIA_API_KEY` → AI tools. _Note: the AI code runs on NVIDIA NIM (Llama 3.3 70B, free tier), not Anthropic._
- [ ] **Stripe** secret key + price IDs + register webhook → billing go-live (code built, guarded)
- [ ] **Razorpay / WhatsApp / Resend / Sentry / PostHog** → Beta features (see §4)

---

## 3. 🎯 MVP plan → July 6

**MVP scope (8 screens, 1 live AI):** landing · auth · onboarding · dashboard (real data) ·
subject library + detail · rich notes (TipTap) + tasks · attendance + bunk calculator ·
AI flashcards + quiz · Stripe billing · mobile responsive.

**Explicitly deferred to Beta:** community library, Razorpay, WhatsApp bot, Resend emails,
PostHog/Sentry, AI explainer/tutor, lecture/OCR/PYQ, teacher/institution modes.

| Phase | Scope | Depends on | Status |
|-------|-------|-----------|--------|
| **M0 — Unblock** | Supabase migrate + seed + RLS + storage; Clerk keys; verify auth E2E | Supabase + Clerk keys | 🟡 Supabase ✅ + deployed ✅; **Clerk keys = the last blocker** |
| **M1 — Onboarding + app shell** | Onboarding → `student_profiles`; Sidebar + TopBar + dashboard layout; Zustand | M0 | ✅ built & deployed (data-writes verify once Clerk keys are on) |
| **M2 — Dashboard + subjects** | Home dashboard on real data; subject library CRUD | M1 | ✅ built & deployed. ⚠️ subject **detail `[id]` page not built** — notes/files/attendance/tasks are standalone pages instead |
| **M3 — Notes + files + tasks** | TipTap notes; Supabase Storage upload; task tracker | M2 | ✅ built |
| **M4 — Attendance + bunk calc ⭐** | Mark present/absent/late; per-subject ring; "safe to bunk?" + projection | M2 | ✅ built |
| **M5 — AI study tools ⭐** | Flashcard generator + quiz + explainer + mindmap + chat; free-tier gating (3/day) | M3, AI key | ✅ built (runs on **NVIDIA NIM**, needs `NVIDIA_API_KEY`) |
| **M6 — Billing** | Stripe subscription, webhook → `subscriptions`, free→Pro, AI gating, portal | M0, Stripe keys | ✅ code built & guarded; **pending live keys + webhook registration** |
| **M7 — Landing + QA** | Landing page; mobile pass; seed demo account; E2E test; deploy | all above | 🟡 landing ✅ + deployed ✅; demo seed ⬜, E2E QA ⬜ (blocked on Clerk), Adversarial Reviews ⬜ |
| **🚀 MVP release** | Live URL · demo video · one-pager | M7 | 🟡 app live; demo video + one-pager pending |

---

## 4. 🚀 Beta V1 plan → August 3

Everything from MVP, **plus** (Sprint 4–5 scope):

| Phase | Scope | Depends on | Status |
|-------|-------|-----------|--------|
| **B1 — Community library** | File grid by college/branch, upload + verify, downloads, university filter | MVP | ⬜ page is a "Coming soon" placeholder; no API yet |
| **B2 — Razorpay (India/UPI)** | UPI/netbanking/cards, ₹99/mo + ₹799/yr, webhook → `subscriptions` | Razorpay keys (slow approval — start now) | ⬜ not started |
| **B3 — WhatsApp bot ⭐** | Cloud API webhook, phone verify, "save note" + "ask AI", reminders, bunk-check | WhatsApp approval (slow — start now) | ⬜ not started |
| **B4 — Profile + settings** | Account, plan status, WhatsApp link, storage bar, appearance | MVP | 🟡 account/plan/appearance/sign-out ✅; WhatsApp-link + storage bar ⬜ |
| **B5 — AI explainer** | Feynman-style concept explainer | AI key | ✅ built (`/api/ai/explain`) |
| **B6 — Emails** | Resend: welcome, task digest, upgrade confirmation | Resend key | ⬜ not started (dep not installed) |
| **B7 — Monitoring + perf** | Sentry, PostHog, skeletons, error boundaries, Lighthouse ≥ 85 | Sentry/PostHog keys | ⬜ not started (deps not installed) |
| **B8 — Final QA + deploy** | Cross-browser, custom domain, staging→prod, adversarial reviews | all | ⬜ Adversarial Reviews #1–#5 still owed (only the Stripe diff reviewed) |
| **🚀 Beta V1 release** | Full product live | B1–B8 | ⬜ |

> **Phase 2+ (post-Beta, not in scope):** lecture recording + Whisper, PYQ intelligence, screenshot OCR, AI tutor/RAG, Telegram, mind maps, gamification, teacher mode, institution mode. (Tables already exist in the schema.)

---

## 5. ⏭️ Immediate next actions

1. **Hand over Clerk keys** (pub + secret) — the single blocker for verifying sign-in and all real user data end-to-end.
2. **Set `NVIDIA_API_KEY`** (AI) + **Stripe** secret key/price IDs and **register the Stripe webhook** — turns on the already-built AI + billing.
3. **Start the slow approvals now:** WhatsApp Cloud API + Razorpay (needed for B2/B3).
4. **Build the unblocked Beta code** (no external keys needed to write, guarded like Stripe): community library, Razorpay scaffold, WhatsApp bot scaffold, Resend emails, Sentry/PostHog wiring, profile extras, demo seed.
5. **Run the deferred Adversarial Reviews** (#1–#5) once Clerk keys enable E2E, before the beta deploy.

**The one thing blocking the most:** Clerk keys. The DB is live and the app is deployed; auth is the last gate to real end-to-end use.
