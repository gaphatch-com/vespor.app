# Vespor — Execution Plan (MVP first, then Beta V1)

> **Current delivery (2026-12-03)** — [Project status](PROJECT_STATUS.md) · [Active Jira board](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234) · [Lifecycle backlog](https://gaphatch.atlassian.net/jira/software/projects/VAS/boards/234/backlog) · [Beta V1 release](https://gaphatch.atlassian.net/projects/VAS/versions/10039). The dated milestones below are historical.

Sprint 1 release review is tracked in [VAS-25](https://gaphatch.atlassian.net/browse/VAS-25). [PR #237](https://github.com/gaphatch-com/vespor.app/pull/237) includes the [VAS-63](https://gaphatch.atlassian.net/browse/VAS-63) attendance reload fix. The Daily Workspace stays development-only for the current release.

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
- [x] **Security audit** (2026-12-02): Semgrep (0 findings), CodeQL (1 FP), npm audit (0 vulns), all fixes applied
- [x] **Lighthouse audit** (2026-12-02): Performance 55, Accessibility 96, Best Practices 77, SEO 91 — production build with caching will improve Perf/BP significantly
- [x] **Load test** (2026-12-02): k6 against vespor.app — p95=12.3s (cold starts + auth redirects), 0.14% failure rate — warm cache + edge will improve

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
5. Cross-browser QA + **Lighthouse ≥ 85 perf pass** (current dev: 55, prod with caching will improve); medical-mode content polish; pick beachhead college/city.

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


## 2026-11-30 — Daily Workspace local implementation

Added `/workspace` with Today, Plan, Subjects, Tasks, Notes, private Files, manual Marks, Focus, Life Track and Settings views. The UI uses the current mint tokens and bundled fonts. Existing APIs are reused; no services, migrations or production deployment were changed. A labelled browser-only preview is available when Clerk is deliberately disabled locally; account data requires authenticated API calls.

A separate localhost:3001 server enables `NEXT_PUBLIC_WEB_BETA=true` only in development: landing CTA → Clerk sign-up/sign-in → `/workspace`. Registration remains retired in production. The auth layout keeps two sides, the existing Vespor wing wordmark, brand colors, an abstract wing illustration and uncluttered forms. Browser/app icons now share the wing mark, generated from design tokens by `scripts/gen-web-icons.mjs`.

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
