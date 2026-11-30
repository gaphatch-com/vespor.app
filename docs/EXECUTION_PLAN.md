# Vespor — Execution Plan (MVP first, then Beta V1)

> **Current status (2026-11-30):** See [PROJECT_STATUS.md](PROJECT_STATUS.md). This historical plan does not describe current release readiness. The local project has been reconciled with main; student web screens remain retired and native/backend expansion is paused.

> Working plan for shipping in two milestones. **MVP → July 6, 2026**, then **Beta V1 → August 1, 2026.**
> Source of scope: [`vespor_roadmaps.md`](./vespor_roadmaps.md) (Tab 1 = MVP, Tab 2 = Beta).
> Detailed specs: [`Vespor_PRD_BetaV1.md`](./Vespor_PRD_BetaV1.md) + Sprint PRDs. Keys: [`KEYS_NEEDED.md`](./KEYS_NEEDED.md).

_Last updated: 2026-07-10 — MVP shipped and live (`vespor.app`, also `scholr-in.vercel.app`); Clerk/Supabase connected since Jul 3; Vespor rebrand complete. Kept for history; current state lives in `docs/project-space/master-overview.md`._

> **Launch decisions (founder meeting, Jul 3):** India-only launch. Student "modes":
> **Engineering** (= current product, MVP Jul 6) + **Medical** (minimal persona — stream at
> onboarding, stream-specific branch chips, community stream filter, AI prompt tone — by Beta
> Aug 1). Commerce deferred post-Beta. A public **waitlist page** (`/waitlist` +
> `waitlist_entries` table) is the landing CTA until sign-up goes live
> (`NEXT_PUBLIC_WAITLIST_MODE=false` restores sign-up CTAs).

---

## 0. Strategy

Build the **MVP** (investor-ready core) first, then layer the remaining **Beta V1** features on top.
The foundation (DB schema + auth) is already written offline — the critical unblock is **service keys**.

```
NOW ──▶ get keys ──▶ finish foundation ──▶ MVP features ──▶ MVP (Jul 6)
                                                    │
                                                    └──▶ Beta features ──▶ Beta V1 (Aug 1)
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
- [x] **AI suite** (flashcards, quiz, explainer, mindmap, chat copilot) — via **DeepSeek** (Llama 3.3 70B); rate-limited per tier
- [x] **Stripe billing** (checkout, portal, signature-verified webhook, `plan-gate`) — guarded until keys
- [x] **Landing page**, pricing + contact pages, settings
- [x] **Mobile** — native SwiftUI iOS app (`mobile-native/`) + native Kotlin/Compose Android app (`android-native/`)

### Beta feature set (built & guarded — merged, pending keys)
- [x] **Community library** — `/api/community` + page, university/search filters, Pro-gated upload, download counter
- [x] **Razorpay** (India/UPI) — subscription checkout + HMAC-verified webhook
- [x] **WhatsApp bot** ⭐ — link (OTP)/help/save/ask/bunk, signature-verified webhook (needs DB migration for `verifyCode` fields)
- [x] **Profile extras** — WhatsApp link UI + storage bar in Settings
- [x] **Emails** (Resend) — welcome/upgrade/task-digest + cron, guarded
- [x] **Monitoring** — Sentry + PostHog wired, guarded
- [x] **Subject detail `[id]` page** + **demo seed** (`db:seed:demo`) + `docs/WALKTHROUGH.md`
- [x] Session **security review** (clean; OTP hardened to CSPRNG)

### Repo / tooling
- [x] Pushed to GitHub (private): `devcnisham/scholr`
- [x] CI: lint + type-check + build on every push/PR (green)
- [x] README, LICENSE (proprietary), SECURITY.md, CONTRIBUTING.md, PR + issue templates
- [x] `docs/KEYS_NEEDED.md` — credential checklist
- [x] Release **Beta v0.1** (tag `v0.1.0`, pre-release)
- [x] Timeline reset across docs → MVP Jul 6 / Beta Aug 1
- [x] SMB backup share refreshed

### Verified gates
- [x] `npm run lint` clean · `npm run build` green (7 routes + middleware) · `prisma validate` ✓

---

## 2. 🔑 Keys / connections

- [x] **Supabase** ✅ connected (project `jhzlyipurjooqclnlijk` · ap-northeast-1): 44 tables + pgvector + **RLS on all 44** + storage + **20 universities** seeded
- [x] **Vercel** ✅ deployed & live → **https://scholr-in.vercel.app** (primary; `scholr-phi-opal.vercel.app` also serves; Supabase env wired)
- [x] **Clerk** ✅ connected (dev instance, Jul 3) → sign-in + data access verified E2E on prod. Production Clerk instance + `CLERK_WEBHOOK_SECRET` deferred to Beta (uses `vespor.app`, no separate custom domain needed — that plan was dropped 2026-07-14)
- [x] **DeepSeek** ✅ `DEEPSEEK_API_KEY` set → AI tools live on prod (swapped from NVIDIA, whose free tier hung — #43)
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
| **M0 — Unblock** | Supabase migrate + seed + RLS + storage; Clerk keys; verify auth E2E | Supabase + Clerk keys | ✅ done — Supabase + Clerk both connected (Jul 3), auth E2E verified on prod |
| **M1 — Onboarding + app shell** | Onboarding → `student_profiles`; Sidebar + TopBar + dashboard layout; Zustand | M0 | ✅ built, deployed & verified (data-writes confirmed E2E) |
| **M2 — Dashboard + subjects** | Home dashboard on real data; subject library CRUD + detail page | M1 | ✅ built & deployed, including the subject **detail `[id]` page** (notes/tasks/files/attendance) |
| **M3 — Notes + files + tasks** | TipTap notes; Supabase Storage upload; task tracker | M2 | ✅ built |
| **M4 — Attendance + bunk calc ⭐** | Mark present/absent/late; per-subject ring; "safe to bunk?" + projection | M2 | ✅ built |
| **M5 — AI study tools ⭐** | Flashcard generator + quiz + explainer + mindmap + chat; free-tier gating (3/day) | M3, AI key | ✅ built & live on **DeepSeek** (`DEEPSEEK_API_KEY` set) |
| **M6 — Billing** | Stripe subscription, webhook → `subscriptions`, free→Pro, AI gating, portal | M0, Stripe keys | ✅ code built & guarded; **pending live keys + webhook registration** (Beta) |
| **M7 — Landing + QA** | Landing page; mobile pass; seed demo account; E2E test; deploy | all above | ✅ landing live; demo seed ✅ (`db:seed:demo`); **E2E QA ✅ 10/10 on prod (Jul 6)**; ad-hoc adversarial reviews done Jul 4 (clean) |
| **🚀 MVP release** | Live URL · demo video · one-pager | M7 | ✅ **shipped Jul 6** on `scholr-in.vercel.app`; demo video + one-pager still open (go-to-market, not a blocker) |

---

## 4. 🚀 Beta V1 plan → August 1

Everything from MVP, **plus** (Sprint 4–5 scope):

| Phase | Scope | Depends on | Status |
|-------|-------|-----------|--------|
| **B1 — Community library** | File grid by college/branch, upload + verify, downloads, university filter | MVP | ✅ built (`/api/community` + page, upload Pro-gated); verify UI deferred |
| **B2 — Razorpay (India/UPI)** | UPI/netbanking/cards, ₹99/mo + ₹799/yr, webhook → `subscriptions` | Razorpay keys (slow approval) | ✅ code built & guarded; pending keys + webhook registration |
| **B3 — WhatsApp bot ⭐** | Cloud API webhook, phone verify, "save note" + "ask AI", reminders, bunk-check | WhatsApp approval (slow) | ✅ built & guarded (link/help/save/ask/bunk). ⚠️ needs DB migration (`verifyCode` fields) + keys |
| **B4 — Profile + settings** | Account, plan status, WhatsApp link, storage bar, appearance | MVP | ✅ built (WhatsApp link + storage bar added) |
| **B5 — AI explainer** | Feynman-style concept explainer | AI key | ✅ built (`/api/ai/explain`) |
| **B6 — Emails** | Resend: welcome, task digest, upgrade confirmation | Resend key | ✅ built & guarded (welcome/upgrade/digest + cron); pending key + domain |
| **B7 — Monitoring + perf** | Sentry, PostHog, skeletons, error boundaries, Lighthouse ≥ 85 | Sentry/PostHog keys | ✅ Sentry + PostHog wired & guarded; perf/Lighthouse pass still open |
| **B8 — Final QA + deploy** | Cross-browser, custom domain, staging→prod, adversarial reviews | all | 🟡 MVP-scope E2E QA ✅ done (10/10, Jul 6) + security/code review clean (Jul 4); custom domain ✅ done (`vespor.app`, Jul 10); cross-browser QA + production Clerk still owed for Beta |
| **🚀 Beta V1 release** | Full product live | B1–B8 | 🟡 MVP already live; Beta blocked on Razorpay/WhatsApp/Resend/Sentry/PostHog keys + production Clerk |

> **Phase 2+ (post-Beta, not in scope):** lecture recording + Whisper, PYQ intelligence, screenshot OCR, AI tutor/RAG, Telegram, mind maps, gamification, teacher mode, institution mode. (Tables already exist in the schema.)

---

## 5. ⏭️ Immediate next actions

**MVP is shipped and live** (`vespor.app`, Jul 6, 10/10 E2E). What remains is Beta:

1. **Production Clerk instance** — prod instance, `pk_live`/`sk_live`, `CLERK_WEBHOOK_SECRET`. (The `scholr.ed.co` custom domain plan was dropped 2026-07-14 — `vespor.app` is the only production domain.)
2. **Run the DB migration** — the WhatsApp bot added `verifyCode` / `codeExpiresAt` to `WhatsappAccount`; run `npm run db:migrate` before that feature works live.
3. **Set the remaining keys:** Stripe secret + price IDs + register webhook; Razorpay + WhatsApp approvals + keys + webhooks; Resend key + domain; Sentry/PostHog DSNs; `CRON_SECRET` + `vercel.json` cron.
4. **Demo video + one-pager**, decide waitlist-vs-open sign-up for launch day.
5. Cross-browser QA + Lighthouse ≥ 85 perf pass; medical-mode content polish; pick beachhead college/city.

Full live tracking (day-to-day) is in `docs/project-space/` — `TASKS.md`, `WORKLOG.md`, `BUGS.md`.

**Note (2026-07-10):** this document was written pre-MVP and is kept for history; the closing line here used to say "Clerk keys are the one thing blocking the most," which stopped being true Jul 3 and directly contradicted §1–§4 above (MVP shipped Jul 6, Clerk connected since Jul 3). Removed. Current state always lives in `docs/project-space/master-overview.md`.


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
