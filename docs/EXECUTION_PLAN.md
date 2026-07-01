# Scholr — Execution Plan (MVP first, then Beta V1)

> Working plan for shipping in two milestones. **MVP → July 6, 2026**, then **Beta V1 → August 3, 2026.**
> Source of scope: [`scholr_roadmaps.md`](./scholr_roadmaps.md) (Tab 1 = MVP, Tab 2 = Beta).
> Detailed specs: [`Scholr_PRD_BetaV1.md`](./Scholr_PRD_BetaV1.md) + Sprint PRDs. Keys: [`KEYS_NEEDED.md`](./KEYS_NEEDED.md).

_Last updated: 2026-06-28._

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
- [x] **D2 — Database schema (offline):** full **44-model** `prisma/schema.prisma` (5 core + 27 student + 8 teacher + 4 institution), pgvector embeddings, Prisma client singleton, seed (20 universities), `rls.sql` + `storage.sql`, `db:*` scripts via `.env.local`. `prisma validate` ✓.
- [x] **D3 — Auth (offline):** Clerk middleware (protects `/dashboard`, `/onboarding`), sign-in/sign-up pages + auth layout, svix-verified Clerk webhook → Prisma user/subscription sync, `useUser()` hook, `/api/user/me`, auth-aware root redirect. All guarded so build stays green without keys.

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

## 2. 🔑 Keys / connections (mostly done ✅)

- [x] **Supabase** ✅ connected (project `jhzlyipurjooqclnlijk` · ap-northeast-1): 44 tables + pgvector + **RLS on all 44** + storage + **20 universities** seeded
- [x] **Vercel** ✅ deployed & live → **https://frontend-ashen-nu-40.vercel.app** (Supabase env wired)
- [ ] **Clerk** pub/secret keys → sign-in + data access (**the last M0 step**); then `CLERK_WEBHOOK_SECRET` after webhook setup
- [ ] **Anthropic** `ANTHROPIC_API_KEY` → MVP M5 (AI tools)
- [ ] **Stripe** test keys + price IDs → MVP M6 (billing)

---

## 3. 🎯 MVP plan → July 6

**MVP scope (8 screens, 1 live AI):** landing · auth · onboarding · dashboard (real data) ·
subject library + detail · rich notes (TipTap) + tasks · attendance + bunk calculator ·
AI flashcards + quiz · Stripe billing · mobile responsive.

**Explicitly deferred to Beta:** community library, Razorpay, WhatsApp bot, Resend emails,
PostHog/Sentry, AI explainer/tutor, lecture/OCR/PYQ, teacher/institution modes.

| Phase | Scope | Depends on | Status |
|-------|-------|-----------|--------|
| **M0 — Unblock** | Supabase migrate + seed + RLS + storage; Clerk keys; verify auth E2E | Supabase + Clerk keys | 🟡 Supabase ✅ + deployed ✅; **Clerk keys = last step** |
| **M1 — Onboarding + app shell** | 4-step onboarding (mode→university→branch→year) → `student_profiles`; Sidebar + TopBar + dashboard layout; Zustand store wiring | M0 | 🟡 UI built offline (Sidebar, TopBar w/ theme toggle + user menu, dashboard shell, onboarding wizard, `/api/universities` + `/api/onboarding/complete` guarded). Data-writes verify on M0 keys |
| **M2 — Dashboard + subjects** | Home dashboard (streak, mastery cards, activity chart, task widget) on real data; subject library CRUD + detail page (tabs: notes/files/attendance/tasks) | M1 | 🟡 dashboard + subject library (CRUD) built & deployed; full data verifies once Clerk auth is on |
| **M3 — Notes + files + tasks** | TipTap notes (auto-save, pin, tags, search); Supabase Storage upload (PDF/img/doc, 1GB/10GB); task tracker (due/priority/subject) | M2 | ☐ |
| **M4 — Attendance + bunk calc ⭐** | Mark present/absent/late; per-subject ring; "safe to bunk?" + threshold + projection (the demo hook) | M2 | ☐ |
| **M5 — AI study tools ⭐** | Claude flashcard generator + quiz builder; deck mgmt; flip UI; scoring; free-tier gating (3/day) | M3, Anthropic key | ☐ |
| **M6 — Billing** | Stripe subscription, webhook → `subscriptions`, free→Pro upgrade, AI gating, customer portal | M0, Stripe keys | ☐ |
| **M7 — Landing + QA** | Investor-quality landing page; mobile pass (375px); seed demo account; E2E test; deploy to prod | all above | ☐ |
| **🚀 MVP release** | Live URL · demo video · one-pager | M7 | ☐ |

---

## 4. 🚀 Beta V1 plan → August 3

Everything from MVP, **plus** (Sprint 4–5 scope):

| Phase | Scope | Depends on | Status |
|-------|-------|-----------|--------|
| **B1 — Community library** | File grid by college/branch, upload + verify, downloads, university filter | MVP | ☐ |
| **B2 — Razorpay (India/UPI)** | UPI/netbanking/cards, ₹99/mo + ₹799/yr, webhook → `subscriptions` | Razorpay keys (slow approval — start now) | ☐ |
| **B3 — WhatsApp bot ⭐** | Cloud API webhook, phone verify, "save note" + "ask AI" → Claude, reminders, bunk-check | WhatsApp approval (slow — start now) | ☐ |
| **B4 — Profile + settings** | Account, plan status, WhatsApp link, storage bar, appearance | MVP | ☐ |
| **B5 — AI explainer** | Feynman-style concept explainer (rounds out the AI suite) | Anthropic key | ☐ |
| **B6 — Emails** | Resend: welcome, task digest, upgrade confirmation | Resend key | ☐ |
| **B7 — Monitoring + perf** | Sentry, PostHog, loading skeletons, error boundaries, Lighthouse ≥ 85 | Sentry/PostHog keys | ☐ |
| **B8 — Final QA + deploy** | Cross-browser, custom domain, staging→prod, adversarial review | all | ☐ |
| **🚀 Beta V1 release** | Full product live | B1–B8 | ☐ |

> **Phase 2+ (post-Beta, not in scope):** lecture recording + Whisper, PYQ intelligence, screenshot OCR, AI tutor/RAG, Telegram, mind maps, gamification, teacher mode, institution mode. (Tables already exist in the schema.)

---

## 5. ⏭️ Immediate next actions

1. **Create the Supabase project** + send Tier-1 keys (Supabase 5 + Clerk 2) — unblocks M0.
2. **Start the slow approvals now** (don't wait): WhatsApp Cloud API + Razorpay applications (needed for Beta B2/B3).
3. Grab **Stripe** test keys + **Anthropic** key when convenient (needed mid-MVP for M5/M6).
4. Once M0 keys land → I run the migration, verify auth, and start **M1 (onboarding + app shell)**.

**The one thing blocking the most:** Supabase + Clerk keys. Everything after the foundation needs the DB live.
