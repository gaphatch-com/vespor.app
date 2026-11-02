# Vespor — Master Overview

**One file that explains everything: what Vespor is, what's built, what's live, what's left, how it all fits together.**

_Last updated: **August 19, 2026** — ⚡ **Aug 18–19 — codebase reorganization (PR #190) + iOS device signing.** **PR #190 (`2cf1bbe`) restructured the frontend: features own their code (DEC-053).** 25 feature folders under `frontend/src/features/*` own their components/hooks/feature-scoped logic; `lib/` split into 8 domain subfolders (auth, ai — DeepSeek client now `ai/client.ts` — attendance, time, payments, notifications, integrations, motion) plus 9 cross-cutting root files; `components/` and `hooks/` reduced to shared/cross-cutting only; `app/` untouched — pure routing. Pure restructure per `docs/superpowers/specs/2026-08-17-codebase-organization-design.md` — every move `git mv` + import rewrites, verified **zero frontend logic change** (1,729-line pairwise diff, tsc clean, per-phase + final whole-branch reviews). Docs caught up: new `docs/README.md` index + `docs/CODEBASE_MAP.md` entry point; 6 superseded docs archived to `docs/archive/`. Deployed `vespor-8j0orhxwe` → vespor.app. **iOS: iPad support (`54b3470`)** — `TARGETED_DEVICE_FAMILY "1,2"`, verified running on the iPad Pro 11-inch (M4) simulator; **device signing (`1f9b60b`)** — automatic signing with the personal team (W5Y853TQYX, nishhaamm@icloud.com) for physical iPhone installs; one-time Xcode GUI account sign-in still needed before CLI builds can fetch profiles — iPhone 15 Pro Max connected, device install pending that. Simulator runs verified on iPhone 16 Pro + iPad. `main` = `1f9b60b` == production (serving `vespor-8j0orhxwe`, PR #190). ⚡ **Aug 17 — merged and deployed: identity-free query keys, one-round-trip attendance day, AI chat on the Life hub (PRs #184/#185/#186), plus the native iOS rebuild on `feat/ios-native-rebuild`.** **React Query keys are identity-free.** All 34 hooks under `frontend/src/hooks/` dropped `user?.id` from their query keys: Clerk hydrates asynchronously, so per-key user ids keyed the first render off `undefined` and changed the key the moment Clerk resolved — every query on the page refetched, doubling every request on every cold load. Keys are now stable; cache isolation is centralized in one new component, `QueryIdentityReset` (mounted inside `ClerkProvider` via `providers.tsx`), which clears the entire QueryClient cache only when the signed-in identity actually changes (account switch / sign-out) — the first known id is deliberately not cleared, because initial sign-in is not a switch (DEC-051). New **`GET /api/attendance/day?date=yyyy-mm-dd`** returns every attendance record on one day across all subjects in one round-trip; the Today screen previously called `/api/attendance?subjectId=…` once per timetable subject, each returning that subject's ENTIRE history to find a single row. `use-attendance.ts` rewritten around the day endpoint; `today-classes.tsx` fetches the day once. Also on the branch: the duplicate CodeQL workflow removed (`3a02a9e`); `VERSION_CHECKLIST.md` gained a "Sign up with email" onboarding row (+ formatting fixes); week-of-Aug-11 plans in `docs/team/{affan,nisham,sumayya}/TASKS.md` (production Clerk key swap, CI-green verification, authenticated E2E pass with Sumayya, service-key flips). **The morning branch landed as PR #184 (`7d43479`)**, and the signed-in production walkthrough finally ran (two real accounts, Playwright + Chromium, Clerk Backend-API tickets): every query fired once on cold load, `/api/attendance/day` one round-trip, A→B account switch clean. The walkthrough caught the **first-known-id guard capturing the pre-hydration `null`** — it refired all ten dashboard queries ~1.3s after sign-in; PR #185 (`09b01c5`) makes null→user an arrival, not a switch (DEC-051). **PR #186 (`5d6385e`) put the AI chat on the Life hub** — `/life` drops the Attendance card, gains "Ask Vespor" (chat extracted into `frontend/src/components/ai/chat-panel.tsx` with a `compact` prop; logic byte-identical to `/ai/chat`). **The deploy saga became DEC-052**: the Vercel CLI uploads the working tree, not git HEAD — (1) the disk tree (native DerivedData, `.claude/worktrees`, `docs/`) blew past Vercel's 15000-file upload cap (`missing_archive`), fixed by a root `.vercelignore` pinning the upload to the four npm workspaces; (2) `npm run build` exit 1 on Vercel while local passed — a fresh install resolves newer TypeScript and rejected `segments?: unknown` in `lib/groq.ts` (untracked in git, uploaded from the tree; cast typed + committed `bcad4c9`). Three production deploys, all Ready, aliased vespor.app: `vespor-azj08u1vz` (refactor + #185), `vespor-bjv3aodsv` (groq fix), `vespor-9xizirz4n` (#186). **Native iOS rebuild** (`8b8818b` on `feat/ios-native-rebuild`, ahead of main): nine-step onboarding, AI hub (flashcards/quiz/explainer), chat, attendance, RootView auth gate, APIClient (Clerk bearer to the same Next.js API routes); onboarding-workspace bug fixed — `OnboardingFlow` presented inline made `dismiss()` a no-op after Finish, now `onFinished` closure (BUG-082); plus `4a5432e` DashboardView `ForEach` identity fix on mobile-native. `main` = `5d6385e` (PR #186) == production. — product status: live on **https://vespor.app** (primary), AI on **DeepSeek** (live model `deepseek-v4-flash`), schema + marks/digest/search/attendance + habits + nine unowned surfaces + design elevation all live on prod. ✅ **DEPLOYED 2026-08-01** — frontend rebuild completed (Plans 11–15, nine unowned surfaces rebuilt), pre-launch security review (6 HIGH/MEDIUM findings fixed: group-note retroactive unlock, study-group enumeration, incomplete middleware protection, CSV formula injection, unescaped names, admin-allowlist oracle), production DB healed (15 missing tables from v2 batch), whole-project design elevation (51 files, new MarginMeter primitive), and launch date moved to Aug 10 (DEC-050). All deployed and live. ✅ **`main` == production** as of `fb5360a` (docs: email is off for launch); git auto-deploy does not fire, every ship is `vercel deploy --prod`. **Six exploitable security findings fixed** (BUG-074…079); **production was missing 15 tables** (BUG-073, root cause: schema drift detection failure); **`CRON_SECRET` was never set** (BUG-081, digest never sent); **Resend key deliberately OFF** (DEC-049, email unavailable for launch). **`VERSION_CHECKLIST.md`** (repo root) is the launch instrument — ~74 unticked production-verification boxes plus a v1 scope call: **19 of 22 feature areas ship on Aug 10**; billing, the **WhatsApp + Telegram bots** (v1.1, DEC-041, RISK-20) and the mobile apps do not. **The bots moved to v1.1** and the public site was corrected 2026-07-28 — it had been advertising both as shipped, with Telegram as a **Free-tier perk** and both as **Pro perks**, i.e. selling the ₹99 upgrade partly on a 503 (BUG-043). ⚡ **Frontend rebuild Plans 11–15 complete** — nine unowned surfaces (`/expenses`, `/forum`, `/friends`, `/library`, `/placements`, `/resume`, `/schedule`, `/shared-notes`, `/skills`) all now distinguish error state from "no data", carrying forward the fix from the owned surfaces. All verified by lighthouse gate. ⚡ **Whole-project design elevation shipped** — 51 files touched across six UI clusters, new `MarginMeter` primitive, `/focus` instrument, marketing hero rebuilt to the bunk-calculator question with live widget. Verified by driving all 26 signed-in routes; 0 errors. Repo hygiene: two fully-merged stale branches deleted, and the **six per-area branches fast-forwarded** `810cf02` → `3f2ee38` after 182 commits of drift. **Prior 8 open PRs** — four merged, #148 closed on evidence (react without react-dom: 276 type errors), and #150/#151/#146/#145 closed as post-launch deferrals (DEC-040). **Jul 28:** **onboarding now provisions the account**, merged as `8ecb48e`. Wizard **5 → 9 steps**, `/api/onboarding/complete` creates Semester + Subjects + ClassSlots in one transaction (DEC-038); **colleges are typed, not picked** — the 65 seeded universities are gone from `seed.ts`, rows created on first use (DEC-037), which also fixed `universityName` being accepted and silently discarded; manual attendance carry-over is writable at last; planner + dashboard show classes again; two runtime fixes (first-login `P2002` race, `marginSentence()` false "no requirement"). BUG-034…040. **First browser walkthrough ever run** — Playwright + Chromium against a scratch Postgres on :5433, production untouched: 9 steps, 0 errors, 1 user / 1 typed college / 1 term / 3 subjects / 3 slots / 7 auto-materialised sessions. **Four issues open:** #157 delete the 65 seeded universities from prod (needs a call — `onDelete: SetNull` blanks `universityId`), #158 launch gate makes onboarding unreachable in prod, #159 sign-up submit path unverified (Clerk Turnstile blocks headless E2E), #160 `weekStartDay`/`country` read by nothing. **Roster settled: two full-stack developers, Nisham and Affan, no swim lanes** (DEC-039); CODEOWNERS collapsed to `* @devcnisham @Lxzeroo`. ⚠️ `TEAM.md`, `TEAM_KICKOFF.md`, `WORK_PLAN.md`, `docs/team/**` are **still stale** on the old four-person roster (RISK-19). **Jul 27:** **v1-rethink ported, merged, deployed to prod, reviewed.** PR #152 merged as `15eb836` and applied to prod: `npm run db:deploy` ran the two migrations (`20260727090000_v1_port_marks_sessions_digest` + `20260727090100_rls_refresh`), `npm run db:seed` seeded 6 grade scales. Verified on prod: 59/59 RLS, all 7 new tables protected, existing attendance rows backfilled, db:diff clean. **CAVEAT:** PR #152 merged **before reviews finished** (process gap: no branch protection at this plan tier). Code review found 4 defects, **all fixed and merged in PR #154** (`302c4a5`) — attendance bug (unordered findFirst on two slots, BUG-027), assessments (lowering maxMarks, BUG-028), digest (flat take:200, BUG-029), CSV (no transaction, BUG-030); **`main` no longer carries BUG-027**, and PR #155 (`e94101b`) followed with the cron fix + the production deploy. Three deferred items remain open: digest UTC midnight (BUG-031), >100% clamp (BUG-032, since downgraded to partly-fixed — the only write path now rejects attended > held), scale-snapshot rendering (BUG-033). Security review clean: all 17 routes auth + userId-scoped, cron fails closed, email escaped, 3 sub-threshold pre-existing notes (attendanceSetting leak, layout comment false, dead taskDigestEmail). Onboarding was walked in a browser on Jul 28 (above); **`/marks`, the CSV import, the digest cron and ⌘K are still unwalked**, and the cron still needs `curl` verification. **Jul 21 (prior):** launch-blocker work is now **entirely external** — the code side is finished and verified. Service-key readiness audited (`7b72321`): all four webhook routes verify signatures unconditionally and fail closed; both checkout routes 503 cleanly on a missing price/plan; `.env.example` resynced with the code (2 vestigial payment vars removed — checkout is redirect-based, no client SDK). New `docs/SERVICE_KEYS_RUNBOOK.md` orders the six services by **approval lead time** (start WhatsApp + Razorpay now; they take days) and notes **either payment processor alone is a working configuration**, so Razorpay KYC does not block launching on Stripe. Clerk runbook rewritten from measured prod state (`696a354`) — RISK-14. **Jul 21 (end of day):** **Prisma Migrate adopted — `db push` retired** (`57717d1`, DEC-028). Production baselined onto `0_init` + `0_init_rls` with **zero data touched** (baseline recorded, never executed). Found and fixed **BUG-026**: `rls.sql` looped a hardcoded 46-table array against a 52-model schema, so a database rebuilt from the repo came up with **0 of 52 tables protected** — it now enumerates `pg_tables` and raises if any table escapes. CI gained a drift gate (verified exit 0 / exit 2) + schema-copy check; `db:push`/`db:reset` renamed `danger:db:*` (both point at prod; reset drops everything). Shadow DB: local PG 17.10 + pgvector 0.8.0 on :5433. **The repo can now rebuild Vespor's database from nothing** — 59 tables, RLS 59/59 — which it could not do before. **Jul 20:** **"Vespor Landing v2" integrated** (founder's Claude Design project, via DesignSync MCP) — Ember-evolved warm-black #12100d + orange #e87a45 + gold, **font rebrand app-wide** (Bricolage Grotesque + Instrument Serif italic + Hanken Grotesk + JetBrains Mono). Landing rebuilt to the design (wide live bunk calculator, floating stat cards, marquee, bento, 3-tier pricing incl. display-only Squad, VESPOR watermark); whole public site unified to the v2 palette. See DEC-026. HEAD `e6264aa`. **Jul 19:** theme was EMBER (dark-orange); A black-and-white repaint + kinso-style landing were tried and **reverted the same day** ("let it be the old ember") — restored to the `theme-ember-v1` snapshot; verified live (main bg #131110, CTA/count #C54B26). See DEC-025. HEAD `7b16d90`. _(earlier Jul 19 detour, now reverted:_ **MONOCHROME (black & white only)** — Ember dark-orange → pure grayscale (saturation 0 on every token), light = white/near-black, dark = near-black/off-white, status colours as lightness-separated greys. Swept what tokens don't reach (heatmap ramp, subject-colour picker + seed, ember-glow/grid/shadow literals, theme-color meta + manifest + confetti); resistor calculator keeps real band colours on purpose. Ember preserved via git tag `theme-ember-v1` + `theme-ember.backup.css`. Live, verified **0 chromatic elements** on prod. See DEC-024. HEAD `fe544d5`. Also: hero waitlist/sign-in buttons share one mobile row (`6a6be72`). **Jul 17:** **first founder visual pass over the SIGNED-IN app** — the thing every prior handoff listed as never done. Driven by real signed-in Playwright captures (1440px + 375px). Proof it was needed: landing had `appearance-none` on **4/4** range inputs, the signed-in app on **0/2**. Fixed slider tracks (were Chromium-default near-white in the warm-dark theme), `TabsTrigger` gap (icons touched labels — 0px measured), Control-Room caps that survived the craft+Ember sweeps (`STUDENT PRO`/`YEAR 3`/`SERIAL // `/`RETURNING`), dashboard ring-vs-% labelling, and a dev-only CSP `'unsafe-eval'` (**ClerkJS never mounted ⇒ sign-in was impossible on localhost**). Clean: 0px overflow at 375px on all 15 authed pages. HEAD `6b11011`, deployed `dpl_4ZpckrQkTg8yPuNuhavt3nsXPPVC`. Bugs BUG-014…017. ⚠️ **`.vercel/project.json` is stale** (says `scholr`; real prod project is `vespor` under `nishams-projects-12e66ec9`). **`db:seed:demo` fixed** (`9502340`) — it predated the iOS-parity models, so heatmap/`/timetable`/subject-detail rendered empty on a "seeded" account; now covers `StudentProfile`, `StudySession` (105 days), `user.streak`, `Module`/`Lesson`, `Formula`, `ClassSlot` + Flashcard SRS, verified signed-in and idempotent. **Jul 17 (earlier):** final polish batch + countdown refinement shipped (mobile countdown fix 21px overflow, kinso-style Join CTA with live counter 9,269 + hideable sidebar + hideable sidebar, landing hero simplified + centered countdown, compact countdown variant placed on hero + waitlist card, Join counter pulses + polls every 10s). Deployed `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E`, full mobile (375px) + desktop (1440px) verified via Playwright — 0px horizontal overflow both. HEAD `c3019f2`. **Jul 16:** design system settled ("Ember" — dark-orange premium, Space Grotesk + DM Sans, `.ember-glow` signature, kinso.ai-register landing) + site follow-ups shipped (live waitlist counter endpoint, floating header, Typeform-style waitlist page, `/landing` extracted + shared). Vercel auto-deploy still broken — workaround: `vercel deploy --prod`. See `HANDOFF.md`, `CHANGELOG.md`, `WORKLOG.md`._
_Deeper detail lives in `docs/` — this file is the map. The living trackers (features, tasks, bugs, changelog, worklog) sit beside it in [`docs/project-space/`](./README.md). Update this file when big things change._

---

## 1. TL;DR — where the app is RIGHT NOW

- **The app is live**: **https://vespor.app** (primary; `vespor-in.vercel.app` as fallback). ⚠️ **Auto-deploy broken since Jul 14** — Vercel's GitHub App lost connection during org migration (`devcnisham` → `gaphatch-com`). Workaround: manual `vercel deploy --prod`. **Currently serving `vespor-8j0orhxwe-nishams-projects-12e66ec9.vercel.app`, deployed 2026-08-18 (PR #190 codebase reorganization), HEAD at deploy time `2cf1bbe`; `main` == `1f9b60b` (two native-only iOS commits since) == production, zero open PRs.** **User must reconnect GitHub App** for auto-deploy to resume.
- **Design system: "Ember" (dark-orange premium, Jul 16)** — warm near-black #121009 surface + burnt-orange hsl(14 68% 46%) primary (recovered from original theme); Space Grotesk (display) + DM Sans (body); one `.ember-glow` signature bloom in 3 places (landing hero, final CTA, dashboard verdict); kinso.ai-register landing with uppercase micro-eyebrows, live bunk-calculator dark app-window, integrations strip, FAQ. Supersedes "Warm Paper" (cream+serif), "Control Room" (teal+neon), and Linear-register passes (founder rejected all as "AI-generated defaults"). Deployed `dpl_7K5vWiqMd6p8SbBKAQtrP3NNdbo1`. **Site follow-ups (Jul 16):** public `GET /api/waitlist` live-count endpoint + `WaitlistCount` polling component (30s) on hero + eyebrow; waitlist page rebuilt kinso-style (Typeform single-question, stream+college fields optional); floating glass island header; `/landing` extracted to shared `marketing-page.tsx` (now live); page transitions enter-only (150ms); FAQ wired; sidebar double-"Vespor" fixed. All deployed. Logo redesigned as ticket-stub tile with punch-notch + pen-stroke V (replaces placeholder). Auth pages themed with CSS-variable-backed Clerk appearance + admit-card wrappers + AuroraBackground + FloatingParticles. Favicon regenerated from icon.svg. Commits `fdd348e` + `39c1e6c`.
- **Auth = dev Clerk instance** for the MVP — **works fine on vespor.app** (~100-user cap, "development" badge). The earlier "blank sign-in" was a **broken CSP**, not the dev instance (fixed 2026-07-14). **Production Clerk deferred to Beta** (for scale + removing the badge). The `vespor.ed.co` custom domain plan was dropped — `vespor.app` is the only production domain.
- **Every MVP and Beta feature is built.** Auth (Clerk) and database (Supabase) are **connected and working**; AI runs on **DeepSeek** (live model `deepseek-v4-flash`; `deepseek-chat` was deprecated 2026-07-24 — BUG-041; was Groq — **needs `DEEPSEEK_API_KEY` set in Vercel or AI is guarded/down**). Sign-up is behind a **waitlist** on the landing page until launch.
- **On Jul 3 the "student streams" feature shipped end-to-end** (4 PRs merged): students pick Engineering / Medical / Other at onboarding, and the whole app (community library, AI tools) tailors itself to their stream. This is the core of the Engineering + Medical "modes" strategy.
- **GitHub org migration complete (Jul 14):** org `gaphatch-com` created; repo transferred from `devcnisham/vespor` → `gaphatch-com/vespor.app`; 4 collaborators invited (pending); 6 long-lived branches + 3 GitHub Projects created for team workflow.
- **What's actually left before Beta**: connect the money services (Stripe, Razorpay), Resend + Sentry/PostHog keys, reconnect the Vercel GitHub App, production Clerk instance, cross-browser/perf QA, lawyer-review the legal pages, record the demo video, and flip **both** launch switches (the `ADMIN_EMAILS` gate #158 *and* `NEXT_PUBLIC_WAITLIST_MODE` — RISK-18). The **Telegram + WhatsApp bots are no longer on this list** — they moved to v1.1 (DEC-041). Walk `VERSION_CHECKLIST.md` on production before calling it done. MVP itself already shipped (Jul 6, 10/10 E2E).
- **Dates: MVP July 6, 2026 (shipped) · Beta V1 October 15, 2026** (postponed from Aug 1 → Aug 10 → Oct 15; DEC-050, DEC-054).

---

## 2. What Vespor is

An **"academic second brain"** web app for college students, **India-first**:

- Subjects, rich notes (TipTap editor), file storage, task tracker
- **Attendance tracker + bunk calculator** ⭐ ("can I safely skip this class?")
- **AI study tools** ⭐ — flashcards, quizzes, concept explainer, mind maps, chat copilot
- **Community library** — students share notes/papers, filtered by university and stream
- **Telegram bot** ⭐ (free + Pro) & **WhatsApp bot** (Pro-only) — save notes, ask AI, check bunk status from chat. Built and guarded, awaiting a bot token / Meta approval. ⚠️ **Both are v1.1, not v1** (DEC-041) — they return 503 and the public site no longer advertises them as shipped.
- **Pricing**: Free tier + **Student Pro ₹99/mo** (unlimited AI, 10 GB storage, community upload)

**Launch strategy (founder decision, Jul 3):** India only. Two student **modes** at Beta — **Engineering** (MVP focus) and **Medical** (NMC 75% attendance rule means the bunk calculator carries over). Commerce deferred post-Beta. Positioning: _"academic second brain for Indian engineering students."_

**Who's behind it:** built by studio **Gaphatch** (venture studio of **Tuenx Technologies Pvt. Ltd.**), founder-led. See §10 Team.

---

## 3. Live URLs & environments

| Thing              | URL / value                             | Notes                                                                                                         |
| ------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Production app** | **https://vespor.app**           | Primary URL (custom domain, DNS live, SSL issued). Fallback: https://vespor-in.vercel.app. Vercel project `vespor`. ⚠️ **Auto-deploy broken as of Jul 14** — GitHub App lost connection during org migration. Workaround: `vercel deploy --prod`. User must reconnect GitHub App in Vercel settings. |
| ↳ auto alias       | https://vespor-phi-opal.vercel.app      | Vercel's auto-generated URL — same build, still serves                                                        |
| Future Clerk prod domain | `vespor.ed.co`                          | Added to Vercel; needs DNS + production Clerk setup. **Deferred to Beta.**                                      |
| ~~Old deployment~~ | ~~frontend-ashen-nu-40.vercel.app~~     | **Deleted Jul 4** — the redundant `frontend` Vercel project is gone; that URL now 404s. `vespor` is the only project. |
| GitHub repo        | `gaphatch-com/vespor.app` (private)     | Org created Jul 14; transferred from `devcnisham/vespor` → `gaphatch-com/vespor.app`. CI runs lint + typecheck + build + gitleaks + `npm audit` on every push/PR. CodeQL wired but can't run — private-repo plan has no GitHub Advanced Security (RISK-10); no branch protection on `main` (same plan tier). 3 GitHub Projects created (Bug/Feature/Sprint tracking). |
| Local dev          | http://localhost:3000 (`npm run dev`)   | Builds only from `/Users/nishhaamm/projects/vespor` (local SSD — **never** the `/Volumes/...` SMB share)      |
| Founder dashboard  | `/admin` on the prod URL                | Clerk email allowlist (`ADMIN_EMAILS`) — sign in with a listed account; shows waitlist, usage, sales pipeline |
| Waitlist page      | `/waitlist`                             | Landing CTA while `NEXT_PUBLIC_WAITLIST_MODE=true`; set `false` to restore sign-up                            |

---

## 4. Tech stack (locked)

| Layer      | Choice                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | **Next.js 14** (App Router, TypeScript, `src/` dir, `@/*` alias)                                                                                    |
| UI         | Tailwind 3.4 + **shadcn/ui** (new-york) + MD3 design tokens (`bg-primary` #3525cd etc.) · Manrope (display) + Inter (body)                          |
| State/data | Zustand (app store) + TanStack Query (server state) · TipTap (notes editor) · sonner (toasts)                                                       |
| Auth       | **Clerk v6** (pinned — v7 needs Next 15)                                                                                                            |
| Database   | **Supabase** Postgres + pgvector + Storage, via **Prisma** ORM                                                                                      |
| AI         | **DeepSeek** (live model `deepseek-v4-flash` via `DEEPSEEK_MODEL`; the in-code fallback is also `deepseek-v4-flash` since BUG-041) via `lib/ai/client.ts` (PR #190 moved it from `lib/ai.ts`, itself renamed from `lib/anthropic.ts`) — provider-swappable (was Groq; Groq was swapped from NVIDIA NIM). Needs `DEEPSEEK_API_KEY` |
| Payments   | Stripe (global) + Razorpay (India/UPI) — both built, awaiting keys                                                                                  |
| Email      | Resend (welcome/upgrade/digest + cron) — built, awaiting key                                                                                        |
| Messaging  | **Telegram bot** (universal — free + Pro) + **WhatsApp** (Pro-only) — both built & guarded, awaiting bot token / Meta approval                       |
| Hosting    | **Vercel** (frontend)                                                                                                                               |
| Monitoring | Sentry + PostHog — wired, awaiting DSNs/keys                                                                                                        |
| Mobile     | PWA · **native SwiftUI iOS** (`ios-native/` — rebuilt app, all six phases merged PR #187; `mobile-native/` is the legacy core-surface app) · **native Kotlin/Compose Android** (`android-native/`) — all share the web backend. iOS gained iPad support (`54b3470`) + automatic device signing (`1f9b60b`) Aug 18–19 |

---

## 5. Repo structure (npm workspaces monorepo)

```
vespor/
├── frontend/          ★ the actual app (Next.js) — 95% of the work lives here
│   ├── src/app/
│   │   ├── (auth)/          sign-in, sign-up (Clerk)
│   │   ├── (onboarding)/    onboarding wizard (5 steps: mode → stream → college → branch → year)
│   │   ├── (dashboard)/     the app shell: dashboard, subjects, notes, files, tasks,
│   │   │                    attendance, ai (tools), community, settings
│   │   ├── admin/           founder dashboard: (panel)/ overview + waitlist + sales (Clerk-gated)
│   │   ├── api/             ~30 route handlers:
│   │   │                    user/me · onboarding/complete · subjects · notes · files · tasks
│   │   │                    attendance · ai/{chat,explain,mindmap,flashcards,quiz,usage}
│   │   │                    community (+ download) · billing/{stripe,razorpay} · webhooks
│   │   │                    whatsapp · waitlist · admin/waitlist/export · cron
│   │   ├── waitlist/ · pricing/ · contact/  public pages
│   │   └── globals.css      design tokens (light + dark)
│   │   └── middleware.ts    Clerk route protection (/dashboard, /onboarding)
│   ├── src/components/   ui/ (shadcn) · layout/ (providers, Sidebar, TopBar) · shared/
│   │                     (stream-picker, plan-actions, whatsapp-link…) · onboarding/ · admin/
│   ├── src/hooks/        use-user, use-subjects, use-notes, use-files, use-community…
│   ├── src/lib/          prisma · api-auth (getOrCreateCurrentUser, getCurrentStream) ·
│   │                     anthropic (AI client) · stream-persona · ai-rate-limit · plan-gate ·
│   │                     admin-auth · bunk-calculator · stripe · razorpay · whatsapp ·
│   │                     email · supabase(-server) · analytics · utils
│   ├── src/store/        Zustand app store
│   └── prisma/           schema copy (auto-synced — see below)
├── database/          ★ canonical Prisma schema + seeds + RLS/storage SQL
│   └── prisma/schema.prisma   ← edit HERE, then `npm run sync:schema` copies to frontend/
├── backend/           Express scaffold (mostly unused — the app runs on Next.js API routes)
├── ai/                AI experiments workspace (thin)
├── ios-native/        native SwiftUI iOS app (rebuilt, full feature surface; Clerk iOS SDK; shares web backend; iPad + device signing)
├── mobile-native/     native SwiftUI iOS app — legacy core-surface build (superseded by ios-native/)
├── android-native/    native Kotlin/Compose Android app (core surface; Clerk Android SDK; shares web backend)
├── cloud/             infra bits
├── docs/              all planning docs (see §11 doc map)
├── CLAUDE.md          instructions for Claude Code sessions
└── START_HERE.md      original orientation doc
```

**Key rule:** the DB schema is edited in `database/prisma/schema.prisma`, then `npm run sync:schema` copies it to `frontend/prisma/` for deploys.

### Everyday commands

```bash
npm run dev          # dev server → localhost:3000
npm run build        # production build (⚠️ kills a running dev server — restart dev after)
npm run lint         # eslint
npm run db:push      # push schema changes to Supabase (only when schema changed)
npm run db:studio    # browse the DB
npm run db:seed:demo # demo data
```

---

## 6. Database (Supabase)

- **Project**: `jhzlyipurjooqclnlijk` (ap-northeast-1) — dashboard: https://supabase.com/dashboard/project/jhzlyipurjooqclnlijk
- **59 models** + pgvector + **RLS enabled on all** + Storage bucket `vespor-files` + 6 system grade scales (2026-07-27; was 46 tables before the v1-rethink port added marks, sessions and digest tables). ⚠️ **Universities are no longer seeded** (DEC-037, 2026-07-28) — students type their college and rows are created on first use. The 65 previously seeded rows remain in production and were deliberately not deleted: `onDelete: SetNull` would blank `universityId` on existing profiles and community files.
- Core models: `User` (plan FREE/PRO) → `StudentProfile` (university, branch, year, **stream**) · `Subject` → `Note`/`File`/`Task`/`AttendanceRecord` · `CommunityFile` (stream-stamped) · `Subscription` · `WhatsappAccount` · `WaitlistEntry` · `AiUsage` · plus tables reserved for post-Beta features (lectures, PYQ, OCR, gamification, teacher/institution modes)
- **`StudentStream` enum**: `ENGINEERING | MEDICAL | COMMERCE (reserved) | OTHER` — `null` profile stream = "never asked", treated as OTHER everywhere
- Schema is fully pushed as of Jul 3 (streams columns + waitlist table live). **`db:push` is only needed again when the schema changes** — it is not a routine task.
- ⚠️ One pending migration note from the WhatsApp bot: `verifyCode`/`codeExpiresAt` fields — covered by the Jul 3 full-schema push; verify when WhatsApp keys land.

---

## 7. Services, accounts & keys

**Secrets are never committed.** Local values live in `frontend/.env.local` (gitignored); production values live in Vercel → project `vespor` → Environment Variables. Template: `.env.example`. Checklist doc: `docs/KEYS_NEEDED.md`.

| Service                | Purpose                             | Status                                                                                                                          | Env vars (names)                                                                                                                     |
| ---------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Supabase**           | DB + storage                        | ✅ **connected** (local + Vercel)                                                                                               | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`               |
| **Clerk**              | Auth                                | ✅ **connected — dev instance** `sincere-lab-40` (pk_test/sk_test) for the MVP. ⬜ **Production instance deferred to Beta** (needs `vespor.ed.co` domain + DNS + `pk_live`/`sk_live` + `CLERK_WEBHOOK_SECRET`) | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, sign-in/up URL vars |
| **Vercel**             | Hosting                             | ✅ project `vespor`, framework Next.js, root `frontend`, Git auto-deploy from `main`                                            | —                                                                                                                                    |
| **DeepSeek**            | AI (`deepseek-v4-flash`)                | ⬜ code on DeepSeek (OpenAI-compatible; was Groq) — needs a `DEEPSEEK_API_KEY` from platform.deepseek.com set local + Vercel      | `DEEPSEEK_API_KEY`                                                                                                                   |
| **Admin dashboard**    | Founder-only `/admin`               | ✅ working — Clerk email allowlist: sign in with a Clerk account whose verified email is in `ADMIN_EMAILS`. No shared password. | `ADMIN_EMAILS` (comma-separated)                                                                                                     |
| **Anthropic**          | (optional AI provider swap)         | key present locally, unused by code                                                                                             | `ANTHROPIC_API_KEY`                                                                                                                  |
| **Stripe**             | Global billing                      | ⬜ code built & guarded — needs keys + price IDs + webhook registration                                                         | `STRIPE_SECRET_KEY`, price IDs, `STRIPE_WEBHOOK_SECRET`                                                                              |
| **Razorpay**           | India/UPI billing (₹99/mo, ₹799/yr) | ⬜ code built & guarded — needs account approval (slow — start early) + keys + webhook                                          | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, webhook secret                                                                             |
| **Telegram Bot API**   | Telegram bot ⭐ (free + Pro)        | ⬜ code built & guarded; ✅ `telegram_accounts` table pushed (Jul 14) — just needs a bot token from @BotFather + webhook secret. Optional self-host via `TELEGRAM_API_BASE_URL` | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_USERNAME`                                                             |
| **WhatsApp Cloud API** | WhatsApp bot (Pro-only)             | ⬜ code built & guarded — needs Meta approval (slow) + keys                                                                     | `WHATSAPP_*` set                                                                                                                     |
| **Resend**             | Emails (welcome/upgrade/digest)     | ⬜ code built & guarded — needs key + domain                                                                                    | `RESEND_API_KEY`                                                                                                                     |
| **Sentry / PostHog**   | Errors / analytics                  | ⬜ wired & guarded — needs DSN/keys                                                                                             | `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`                                                                                              |
| **Cron**               | Task digest email cron              | ⬜ needs `CRON_SECRET` + `vercel.json` cron entry                                                                               | `CRON_SECRET`                                                                                                                        |

> Every provider is written to **no-op or guard gracefully** until its keys exist — that's why the app builds and runs with services missing.

---

## 8. What's DONE ✅ (all built, deployed, and on `main`)

### Foundation

- Next.js scaffold, design system (MD3 tokens, dark/light), fonts, providers, ESLint/Prettier, CI (lint+typecheck+build+gitleaks), monorepo workspaces, README/LICENSE/SECURITY/CONTRIBUTING, release tag `v0.1.0`
- 44-table schema live on Supabase with RLS; Clerk auth wired end-to-end (middleware, webhook → user sync, `useUser`)

### MVP features (all built)

- Onboarding wizard (now 5 steps incl. stream) · app shell (Sidebar/TopBar) · dashboard (stats, streak, weekly chart)
- Subjects CRUD (+ free-tier 5-subject gate) · Notes (TipTap) · Files (Supabase Storage) · Tasks
- **Attendance + bunk calculator** ⭐
- **AI suite** (flashcards, quiz, explainer, mindmap, chat) with per-tier rate limits (3/day free)
- Stripe billing code (guarded) · landing/pricing/contact/settings · native iOS (SwiftUI) + Android (Compose) apps

### Beta features (all built)

- **Community library** (browse/search/university filter, Pro-gated upload, downloads)
- Razorpay + WhatsApp bot + Resend emails + Sentry/PostHog — all coded, all guarded awaiting keys
- Subject detail page, demo seed, session security review (clean)

### Shipped this week (Jul 3–10)

- **Jul 3:** Waitlist page + landing CTA swap (#30) · **Founder/admin dashboard** (#32) · Vercel project fixed as canonical (#33) · **Student streams — the whole feature, merged & live** (#34 schema → #38 onboarding+settings → #36 community stamping/filter → #37 stream-aware AI personas), runtime-verified end-to-end · Clerk keys + DB connected (the long-standing "last blocker" is **gone**)
- **Jul 4:** **Admin auth → Clerk email allowlist** (#39), dropping the shared password · security review (clean) + code review high (1 finding → fixed, #40) · **AI provider migration NVIDIA → Groq** (#41–#43) after NVIDIA's free tier returned 401s then hung · deprecated `frontend` Vercel project deleted · doc sweep (Beta date Aug 3→Aug 1, canonical URL, 32 files) · this `project-space/` tracking hub set up
- **Jul 6 (MVP day):** primary URL moved to **vespor-in.vercel.app** · full E2E on prod — 10/10 · production Clerk scoped to Beta (decision) · iOS build re-verified in the Simulator
- **Jul 9:** Capacitor WebView `mobile/` removed — native SwiftUI iOS + Kotlin/Compose Android are the mobile path. Native iOS app performance-optimized (URLCache, memory cache, batch endpoints, DB composite indexes).
- **Jul 10:** Vespor rebrand — all 7 phases complete, repo-wide sweep from Scholr to Vespor; vespor.app domain added to Vercel, DNS live, SSL issued.

---

## 9. What's REMAINING ⬜ (the actual to-do list)

### Before MVP (July 6) — launch-critical

1. ~~Full E2E QA pass~~ ✅ **done** (Jul 6) — 10/10 on prod incl. AI
2. ~~Adversarial review~~ ✅ **done** — `/security-review` clean + `/code-review high` (1 finding fixed #40)
3. ~~Admin auth hardening~~ ✅ **done** — Clerk email allowlist (`ADMIN_EMAILS`)
4. ⬜ Demo video + one-pager · decide waitlist-vs-open sign-up (`NEXT_PUBLIC_WAITLIST_MODE`)
   → MVP can **ship now** on the dev Clerk instance at `vespor-in.vercel.app`.

### Before Beta (October 15)

5. **Production Clerk instance** — Clerk prod instance, `pk_live`/`sk_live`, `CLERK_WEBHOOK_SECRET`. (The `vespor.ed.co` custom domain plan was dropped 2026-07-14 — `vespor.app` is the only production domain, no DNS work needed here.)
6. **Stripe** keys + webhook → billing live · **Razorpay** approval + keys (start now — slow)
7. **WhatsApp** Meta approval + keys (start now — slow) → bot live
8. **Resend** key + domain → emails + `CRON_SECRET` cron
9. **Sentry + PostHog** keys → monitoring live · Lighthouse ≥ 85 perf pass
10. Cross-browser QA, medical-mode content polish
11. Pick the beachhead college/city (open founder decision). _(Deleting the deprecated Vercel `frontend` project is done — see Jul 4 in §8.)_

### Post-Beta (Phase 2 — schema already supports these)

Lecture recording + Whisper, PYQ intelligence, screenshot OCR, AI tutor/RAG, Commerce mode, Telegram, gamification, teacher/institution modes.

---

## 10. Team

Founder-led, studio-backed (**Gaphatch** venture studio / **Tuenx Technologies** holding co). Cadence: sprints in Jira project **SCHOLV1**.

> **Vespor is built by two full-stack developers (confirmed 2026-07-28):** Nisham and Affan. They build **together**, across the whole codebase — there are no swim lanes and no per-area owners. Between them they also cover the QA, design and ops work the older four-person docs hand to other people. Plan around two people's time.

| Person              | Role                                                                              |
| ------------------- | --------------------------------------------------------------------------------- |
| **Mohammad Nisham** | Founder & CEO · full-stack developer — vision, strategy, product, fundraising, plus the full stack |
| **Affan**           | Full-stack developer — frontend, backend, database, mobile; works across the whole codebase alongside Nisham |
| **Claude Code**     | AI pair engineer — feature builds, verification, reviews, ops                      |
| ~~Sumayya Hilal~~   | _Formerly listed (operations & quality). Not active — `workupdate.md` still addresses her as the ops-sheet audience; that framing is historical._ |

Full bios and working model: `docs/TEAM.md`, `docs/TEAM_OVERVIEW.md`, `docs/Gaphatch.md` — written for the older four-person roster, so **stale on the roster itself** even where the working model still holds. The per-person folders under `docs/team/` are the same: `nisham/` and `affan/` are current, `sumayya/` and `dev/` are historical.

---

## 11. Document catalog — every doc, by category

All docs live in `docs/` unless noted (this file now lives in `docs/project-space/`). **Scope authority is always the PRD** (`Vespor_PRD_BetaV1.md` + the Sprint PRDs); where any narrative doc disagrees with the PRD, the PRD wins. Quickest reads to get oriented: `TEAM_KICKOFF.md` (the why/what) and this file (the where/how).

> Note: on Jul 4 the docs were swept to the current truth — **Beta = Aug 1** and **vespor-phi-opal.vercel.app** (see §1) — and the deprecated `frontend` Vercel project was deleted (its `frontend-ashen-nu-40` URL now 404s). `vespor` is the sole deployment.

### A. Orientation & index

| Doc | Summary |
|---|---|
| `README.md` | The docs index — a "read by role" table (investor / team / scope) linking every other doc. Start point for the folder. |
| `project-space/` | **The living tracking hub** (founder cockpit) — this `master-overview.md` plus `ROADMAP.md`, `FEATURES.md`, `TASKS.md`, `BUGS.md`, `CHANGELOG.md`, `WORKLOG.md`, `DECISIONS.md`, `RISKS.md`, `LAUNCH_CHECKLIST.md`, `WIREFRAMES.md`, `FEEDBACK.md`, `GLOSSARY.md`, and `areas/{frontend,backend,database,ai,mobile}.md`. Index at `project-space/README.md`. |
| `project-space/master-overview.md` | **This file** — single-source map of status, stack, services/keys, roadmap, team, and this catalog. |
| `vespororg.md` | Standalone project overview — what Vespor is, how it works, how it's built, in one self-contained reference (good for outsiders). |
| `TEAM_KICKOFF.md` | ~10-min orientation for a new teammate: the problem, the product, how we work, and your part. Read sections 1–4 + 6 if nothing else. |
| `ONBOARDING.md` | Step-by-step new-teammate setup (~30–45 min): accept repo invite → install → run the project → find your folder → first PR. |

### B. Product & problem (the "why")

| Doc | Summary |
|---|---|
| `WHY_SCHOLR.md` | The origin story / problem narrative — students have a "chaos problem," why nobody fixed it, and the founding insight. |
| `PRODUCT_BRIEF.md` | Research-style product+market summary: what Vespor is, the gap it fills, and the three things it bundles that no competitor does. |
| `ABOUT.md` | Source content for the public "About" page (website-facing) — vision, mission, problem, target users, feature breakdown, differentiators, pricing. Added 2026-07-09. |
| `DESIGN_BRIEF.md` | Paste-into-Claude (or any AI design tool) design prompt — exact brand tokens (light/dark), typography, full page/screen checklist across marketing site, web app, iOS, Android. Added 2026-07-09. |
| `vespor_roadmaps.md` | The two-tab roadmap: Tab 1 = 9-day MVP investor sprint (Jul 6), Tab 2 = Beta. The origin scope for `EXECUTION_PLAN.md`. |

### C. Scope & specs — **source of truth**

| Doc | Summary |
|---|---|
| `Vespor_PRD_BetaV1.md` | **The master PRD.** Full Beta V1 requirements — the single authority on scope. "If it's not in the PRD, it's not in Beta V1." |
| `Vespor_Sprint1_PRD.md` | Sprint 1 spec — Foundation + Auth + Onboarding. |
| `Vespor_Sprint2_PRD.md` | Sprint 2 spec — Dashboard + Subjects + Notes + Files. |
| `Vespor_Sprint3_PRD.md` | Sprint 3 spec — Attendance + AI Study Tools. |
| `Vespor_Sprint4_PRD.md` | Sprint 4 spec — Community + Billing + WhatsApp Bot. |
| `Vespor_Sprint5_PRD.md` | Sprint 5 spec — Polish + Landing Page + Submit. |

### D. Build & execution

| Doc | Summary |
|---|---|
| `BUILD_PLAN.md` | How we build it: execution model, roles, agents/skills, critical path, per-sprint task checklist, and the click-by-click **service setup guide** (§5). |
| `EXECUTION_PLAN.md` | The live milestone tracker (M0–M7 for MVP, B1–B8 for Beta) — what's done, what's blocked, immediate next actions. Pairs with this file. |
| `WORK_PLAN.md` | Maps the specs to *people* — how work is divided (swim lanes), who owns what, how the team runs together. |
| `STARTER_TASKS.md` | Ready-to-paste board tasks (GitHub Issues / Jira `SCHOLV1` / Trello) with `@owner` + "done when" criteria, grouped by milestone. |
| `CODEBASE_MAP.md` | The monorepo tour — the frontend/backend/database/ai workspaces, who owns each, and the root commands. |
| `WALKTHROUGH.md` | A 2-minute guided demo tour backed by the demo seed (`db:seed:demo`) — for investor screens and demos. |

### E. Infra, setup & platform

| Doc | Summary |
|---|---|
| `KEYS_NEEDED.md` | The credential checklist — every service key, where to get it, tiered by when it's needed. |
| `REMAINING_SETUP.md` | Outstanding CI/deploy/Vercel follow-ups; records the Jul 3 fix making `vespor-phi-opal` canonical and lists env vars still missing on Vercel. |
| `DEVOPS.md` | The CI/CD + security posture — what runs on every push (lint, type-check, Prisma validate, build, `npm audit`, CodeQL) and the deploy pipeline. |
| `PLATFORMS.md` | Cross-platform strategy — web/PWA first, native SwiftUI iOS + Kotlin/Compose Android apps, desktop (Tauri) in Phase 2. |

### F. Business, market & fundraising

| Doc | Summary |
|---|---|
| `INVESTOR_OVERVIEW.md` | The investor pitch — one-liner, problem, solution, market, model, team, stage. Entry doc for investors. |
| `MARKET_ANALYSIS.md` | Market sizing + competitive positioning (India & global). Numbers are directional/approx — verify before fundraising use. |
| `GO_TO_MARKET.md` | The acquisition strategy — bottom-up, campus-clustered growth: win a few colleges completely, prove the loops, repeat. First 500 → 5k → 50k. |
| `FINANCIALS.md` | Unit economics + 12-month directional model. Confronts the "can unlimited AI survive ₹99?" margin question. All numbers illustrative. |
| `VALIDATION.md` | 🔒 **Internal only** — the early (~5-interview) validation signal + process. A credible signal, *not* proven PMF; keep out of investor materials until reinforced with live data. |
| `Gaphatch.md` | Profile of the venture studio behind Vespor (validation-first, ~70% effort pre-build) and its relationship to Tuenx Technologies. |

### G. Team

| Doc | Summary |
|---|---|
| `TEAM.md` | Who's building Vespor and why-us (founder–market fit): founder bio, the 3 developers + ops lead, and how the team works. |
| `TEAM_OVERVIEW.md` | Get-up-to-speed doc for anyone joining the build — the product in a paragraph, stack, milestones, golden rule (PRD is truth). |
| `team/` (folder) | Per-person playbooks: `nisham/`, `affan/`, `ayham/`, `sarosh/`, `sumayya/` — each with README (playbook), TASKS, CHEATSHEET, NOTES. Plus shared `team/dev/` (daily routine, git/PR workflow, PR template, code-review checklist, definition of done) and Sumayya's full ops toolkit (bug log, test checklist, trackers, email templates). |

### H. Lifecycle docs (`lifecycle/` — narrative "why→what→how→after")

Five phase folders, indexed by `lifecycle/README.md`. The narrative layer on top of the PRD (which still owns scope):

| Phase folder | Contents |
|---|---|
| `01-before-building/` | Problem statement, vision & goals, personas & journeys, requirements spec, architecture design. |
| `02-after-building/` | The system as-built: architecture, data model, API reference, security & privacy, testing/QA plan. |
| `03-before-launch/` | Launch-readiness checklist, GTM launch plan, release/deployment plan, legal compliance. |
| `04-during-launch/` | Launch-day runbook, launch comms plan, incident-response & rollback. |
| `05-after-launch/` | Metrics & KPIs, feedback & support, post-launch retro, post-launch roadmap. |

### I. Legal (`legal/`)

| Doc | Summary |
|---|---|
| `legal/PRIVACY_POLICY.md` | ⚠️ **DRAFT** privacy policy template — needs lawyer review (India DPDP Act 2023, GDPR if abroad). Fill placeholders before publishing. |
| `legal/TERMS_OF_SERVICE.md` | ⚠️ **DRAFT** terms of service template — needs lawyer review (payment/refund, liability, IP, governing law). Fill placeholders before publishing. |

### Root-level (outside `docs/`)

| File | Summary |
|---|---|
| `CLAUDE.md` | Instructions for Claude Code sessions — build location, stack, conventions, quality gates, current status. |
| `AGENTS.md` | Instructions for AI coding agents generally (mirrors `CLAUDE.md`). |
| `HANDOFF.md` | Forward-looking "pick it up from here" note — where the product is right now, what's in flight, next actions, gotchas. Not history — see `workupdate.md` for that. |
| `workupdate.md` | **The complete work ledger** — every commit in the project's history, categorized by area, with date/day/time/who/what/where/why. Built for Sumayya to transcribe into the ops Google Sheet (see `docs/team/sumayya/`); update it every time anything is added, changed, or removed. |
| `START_HERE.md` | Original repo-root orientation pointer. |
| `README.md`, `SECURITY.md`, `CONTRIBUTING.md` | Repo readme, security policy, contribution guide. |

---

## 12. Operational gotchas (learned the hard way — read before touching things)

1. **Never run `npm run build` while the dev server is running** — they share `frontend/.next` and the dev server corrupts (unstyled pages, "Cannot find module './NNN.js'"). Fix: kill dev, `rm -rf frontend/.next`, `npm run dev`.
2. **Build only from the local SSD** (`~/projects/vespor`) — the `/Volumes/os-projects/...` SMB copy corrupts `node_modules`.
3. **`db:push` ≠ routine** — only when `database/prisma/schema.prisma` changes; then `npm run sync:schema` too.
4. **Vercel CLI must run from the repo root** (that's where `.vercel/project.json` links the project) — from `frontend/` the commands silently fail.
5. **Testing sign-in in automation:** Clerk's sign-up UI has a CAPTCHA. Use a sign-in token instead (`POST https://api.clerk.com/v1/sign_in_tokens` with the secret key → open `/sign-in?__clerk_ticket=<token>`). Tokens are single-use.
6. **Env changes on Vercel need a redeploy** to take effect (`vercel redeploy <prod-url>` or any push to `main`).
7. **Stacked PRs + squash merge:** GitHub may close (not retarget) downstream PRs when a base branch is deleted — retarget downstream PRs to `main` _before_ merging/deleting their base.
