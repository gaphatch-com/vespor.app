# Changelog

What shipped, newest first. One line per merge to `main`. Dates are merge dates.

_Format: `YYYY-MM-DD` · `type(scope): summary` · PR/commit._
_Last updated: 2026-07-21._

---

## 2026-07-21

- `fix(security)`: **Harden the metrics bridge + fix the repo-wide rate-limit key.** Adversarial review of `d5f3c72` found `getClientIp()` trusted the client-settable first entry of `x-forwarded-for` — rotating the header minted a fresh bucket per request, so the per-IP limit on **all 39 routes** bounded nothing (BUG-020). Fixed by preferring the platform-written `x-vercel-forwarded-for`/`x-real-ip`. Failed bridge auths now also burn a global IP-independent budget (BUG-021); `BRIDGE_API_KEY` requires ≥32 chars and fails closed; `safeEqual` no longer leaks key length (SHA-256 both sides before `timingSafeEqual`) (BUG-022); the MCP client refuses plain-http base URLs, won't follow redirects, and has a 30s timeout (BUG-023); all bridge responses + every 429 are `no-store, private`, and CodeQL output is gitignored (BUG-024). Same pass fixed revenue counters that counted FREE-plan rows (BUG-025), a wrong `serviceConfigured()` gate, a swallowed 502 error, and the `$transaction` 5s default timeout. Gates: lint · tsc · build (72 pages) · prettier clean. `9d576b4`.
- `feat(ui)`: **Bottom bars aligned across web, iOS, and Android on the v2 palette.** Web `bottom-nav.tsx` needed no change (already token-driven); iOS `MainTabView` had no bar theming at all (the root `.tint` masked it — bar background and unselected items still came from UIKit system chrome) and got a `UITabBarAppearance`; Android's Material3 `NavigationBar` was blending a `tonalElevation = 3.dp` surface-tint scrim over `containerColor`, pinned to `0.dp`. Merged from `feat/web-v2-palette`. `7bba874`, `671df99`, `71acc5a`.
- `fix(mobile)`: **Near-black ink on the v2 orange, matching web dark mode.** iOS used white on `#E87A45` (2.88:1 — fails WCAG AA); web dark had already moved to near-black. Restores cross-platform parity and fixes a real contrast failure. See DEC-027. `1f3e9a9`.
- `fix(admin)`: **`loadSalesStats()` counters scoped to PRO.** `trialing`/`pastDue`/`churned` filtered on status alone while `activePro` required `plan === "PRO"`, so a FREE-plan subscription row showed as pipeline revenue in the admin panel — the BUG-025 defect that survived in the loaders the bridge fix deliberately didn't reuse. Shipped inside `c84e71a` (see that commit's git note: it was swept in from a parallel session by a `git add -A`, and its message doesn't mention it).

---

## 2026-07-20

- `feat(bridge)`: **Metrics API + MCP server for an external portfolio dashboard.** New read-only, aggregate-only `GET /api/bridge/metrics` (revenue MRR/ARR, users, waitlist, product usage — no PII), authenticated with `Authorization: Bearer $BRIDGE_API_KEY` and no CORS headers (server-to-server only). Plus `bridge-mcp/`, an MCP server wrapping it as three tools for Claude and for `apps.gaphatch.com`. Security-hardened the next day — see BUG-020…025. `d5f3c72`.
- `fix(admin)` + `feat(mobile)`: admin caps/false-banner fix; native iOS + Android apps rebranded to v2. `590c607`.
- `feat(site)`: **Match the updated "Vespor Landing" file + unify public site to v2.** Bunk calculator rebuilt as the design's wide 2-column card (new `BunkCalculatorWide`, same live `calculateBunk` + `Gauge`); pricing shows all 3 tiers (Free / Student Pro / Squad ₹69 — Squad is marketing display, no billing). Public pages (pricing/features/about/news/contact/waitlist/legal) wrapped in `.v2-landing` so the shared header/footer adopt the warm-black + orange v2 palette; dropped the now-dead ThemeToggle from SiteHeader. `e6264aa`.
- `feat(landing)`: **Integrate "Vespor Landing v2" + font rebrand.** Imported the founder's Claude Design project via the DesignSync MCP. New fonts app-wide (Bricolage Grotesque + Instrument Serif italic accents + Hanken Grotesk + JetBrains Mono). Landing rebuilt to the design (`.v2-landing` scoped palette #12100d / #e87a45 / gold #e8c945): editorial hero w/ serif-italic accents, floating stat cards, marquee, how-it-works, bento features, testimonials, +/- FAQ, orange final-CTA panel, VESPOR watermark. Preserved the live waitlist counter (DEC-022) as a compact mono line. New mount-safe CountdownMono + WaitlistCount. See DEC-026. `f7b8c88`.

---

## 2026-07-19

- `revert(theme)`: **Back to Ember.** The B&W repaint + kinso landing were reverted the same day (founder: "let it be the old ember") — all touched files restored to the `theme-ember-v1` snapshot. Ember dark-orange is live again (verified on prod: `main` bg `rgb(19,17,16)`, CTA/count `rgb(197,75,38)`). Mobile hero-button one-row fix preserved; `theme-ember.backup.css` removed. See DEC-025. `7b16d90`.
- `feat(landing)`: (reverted) peach waitlist count — kinso accent, scoped so the mono waitlist page stayed unaffected. `0573440`.
- `feat(landing)`: (reverted) kinso-style landing — light off-white + peach→blue pastel wash, scoped via `.kinso-landing` so the rest of the app stayed mono. `44f3b58`.
- `feat(theme)`: (reverted) **Monochrome repaint — black & white only.** Replaces the Ember dark-orange identity with a pure grayscale theme (saturation 0 on every token). Light = white paper / near-black ink / black action; dark = near-black / off-white / white action. Swept everything the token architecture doesn't reach: the study-heatmap intensity ramp (hardcoded arbitrary orange values → grey ramp), the subject-colour picker + demo-seed colours (→ mid-grey ramp), the ember-glow / spotlight / grid / mesh / shadow effect literals, and the theme-color meta + manifest + focus confetti. Logo repaints itself (reads `--primary`); the toolbox resistor calculator keeps its real band colours on purpose. Ember preserved + restorable via git tag `theme-ember-v1` and `frontend/src/app/theme-ember.backup.css`. Verified signed-in + signed-out, light + dark; **live on vespor.app with 0 chromatic elements**. Gates: lint + tsc (frontend + database) + build exit 0 (72 pages). `fe544d5`.
- `fix(landing)`: hero "Join the waitlist" + "I already have an account" now share one row on mobile (were stacked); equal width below sm, labels wrap instead of truncate. Shared `marketing-page.tsx` (covers `/` and `/landing`). Verified live at 375px + 320px, 0px overflow. `6a6be72`.

---

## 2026-07-17 (Ember signed-in pass — first founder visual pass on the authenticated app)

- `fix(seed)`: **`db:seed:demo` now covers the iOS-parity models.** It predated them, so a "seeded" demo account still rendered the dashboard heatmap, `/timetable` and the subject-detail modules + cheat sheet **empty** — demo screenshots quietly lied about built features. Now seeds `StudentProfile` (ENGINEERING/CS/year 3, IIT-linked), `StudySession` across 105 days (matches the API's `HEATMAP_DAYS`), `user.streak` (a plain column the dashboard reads directly — showed 0 next to a full heatmap until set), `Module`/`Lesson` (completion ∝ mastery), `Formula` (real LaTeX for the KaTeX sheet), `ClassSlot` (Mon–Fri), and Flashcard SRS state (20 of 30 due). Wipe list extended to stay idempotent — `StudySession.subjectId` is `SetNull`, so it survives the subject delete and must be cleared by `userId` or runs accumulate. Verified signed-in (heatmap "9243 min in 15 weeks", streak 12, 10 timetable slots, modules 3/3, KaTeX rendering) and idempotent across two runs. Gotcha documented: `/api/flashcards/review` counts `dueDate: null` as **due**, so unseeded cards were a flat pile of new cards, not an empty queue. `9502340`.

- `fix(app)`: **Ember signed-in pass.** First visual pass over the authenticated surfaces, driven by real signed-in Playwright captures at 1440px + 375px (Clerk sign-in token → session, demo data seeded). The gap the pass existed to find showed up mechanically: landing had `appearance-none` on **4/4** range inputs, the signed-in app on **0/2**. Fixes: slider tracks now `appearance-none` + `bg-border` (were rendering Chromium's near-white default in the warm-dark theme); `TabsTrigger` gained `gap-1.5` (icons touched labels — measured 0px on all 4 settings triggers; fixes settings + toolbox centrally, matches upstream shadcn); Control-Room caps that survived the craft/Ember sweeps sentence-cased (`STUDENT PRO`/`FREE PLAN`/`· YEAR 3`, admit card `SERIAL // {serial}` + `RETURNING`/`NEW ENROLMENT`); dashboard Subjects list metrics labelled (ring = mastery, right % = attendance — previously two unlabelled metrics side by side); `admit-card.tsx` docblock corrected (it described the superseded Control Room language and called dead no-op utilities live styling). Also dev-only CSP `'unsafe-eval'` — ClerkJS never mounted on localhost so sign-in was impossible locally; prod CSP verified unchanged. Gates: lint + tsc + build exit 0 (72 pages) + prisma validate. Deployed `dpl_4ZpckrQkTg8yPuNuhavt3nsXPPVC`, verified live. `6b11011`.

---

## 2026-07-17 (final polish batch — mobile + counter + hero, countdown refinement)

- `fix(mobile)`: **Launch-countdown digit tiles resized for 375px viewport** (had 21px horizontal overflow). `e43a183`.
- `feat(landing)`: **Kinso-style Join CTA component + hideable sidebar.** New `components/landing/join-cta.tsx` ("Join / 9,269 / others on the waitlist" — comma-formatted, counts up, 30s refresh); desktop sidebar now toggleable via PanelLeft topbar button, preference persisted via Zustand with `skipHydration`. New client `components/layout/app-shell.tsx` for dashboard sidebar state + layout delegation. `3b6ea18`.
- `redesign(landing)`: **Hero simplified — Join stack moved directly under CTA buttons.** Removed "Launching soon · Early access · N already in line" microcopy; final CTA back to headline + Join now. Deployed `dpl_4uTfhD4BNHUU9YsSd2W7P8aqheeN`, verified prod screenshot (0px mobile overflow). `f38afc9`.
- `feat(landing)`: **Compact LaunchCountdown variant placed on landing hero + waitlist join card; JoinCta counter pulses (opacity+scale loop, reduced-motion gated); polling every 10s (was 30s).** Live counter refresh on landing + waitlist eyebrow. Deployed `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E`. `9b71d84`.
- `fix(landing)`: **Landing hero countdown tiles centered** (was left-aligned). Mobile (375px) + desktop (1440px) full verified via Playwright; 0px horizontal overflow. `c3019f2`.

## 2026-07-16 (polish + follow-ups)

- `design(brand)`: **"Ember" design system settled and deployed.** Founder recovered the original dark-orange identity (warm near-black #121009 + burnt-orange hsl(14 68% 46%)) and rebuilt public site in kinso.ai register with space grotesk + DM Sans, one `.ember-glow` signature bloom (landing hero, landing final CTA, dashboard verdict), uppercase micro-eyebrows on landing, live bunk-calculator framed as dark app-window. Sweep fixed 3 teal fallbacks + 1 contrast bug. Deployed `dpl_7K5vWiqMd6p8SbBKAQtrP3NNdbo1`. `fdd348e`.
- `feat(waitlist)`: **Live waitlist queue counter + floating header + Typeform-style page.** Public `GET /api/waitlist` endpoint (30s polling); shared `WaitlistCount` component on landing hero + eyebrow. Waitlist page rebuilt kinso-style (single-question form, stream+college picker fields optional in API); `/landing` extracted to shared `marketing-page.tsx` component. `39c1e6c`.
- `fix(mobile)`: **Countdown digit tiles resized for 375px viewport** (had 21px overflow); waitlist counter base set to 9268 (`WAITLIST_BASE` applied to GET count + POST position). Mobile-verified via Playwright. (`e43a183`, deployed)

---

## 2026-07-14 (cont'd, VI — reconciliation, header unify, Telegram self-host, db:push)

- `merge`: **Reconciled "The Register" session onto the parallel redesign already on `main`.** The push found `main` 23 commits ahead (another session's glass shell + `PageHeader` calm-elevation + CSP sign-in fixes + `/features`·`/news`). Rebased instead of force-pushing; resolved 21 conflicts **additively** — kept remote's fixes + public pages, layered on the verdict-hero dashboard, grouped register sidebar, ledger CSS, DeepSeek + Telegram/WhatsApp bots, `/refund`·`/about`, iOS DataStore. Commit `95446c1`.
- `refactor(ui)`: **Unified on one `PageHeader`** — the dashboard dropped my near-identical `RegisterHeader` (deleted) so every app page opens the same way. `70aa6f8`.
- `feat(telegram)`: **Bot API base configurable** via `TELEGRAM_API_BASE_URL` (default `api.telegram.org`) to allow self-hosting a `tdlib/telegram-bot-api` server. `e127deb`.
- `chore(db)`: **`db:push` applied** — `telegram_accounts` table created on Supabase ("in sync", verified); enum + default synced. The Telegram bot's DB is now provisioned (still needs a bot token to go live).
- `fix(link)`: iOS + Android API base `scholr-in.vercel.app` → **`vespor.app`**.
- `chore(ts)`: **Hardened `database/tsconfig.json`** — explicit Node `lib`/`types` (no leaked DOM globals), `resolveJsonModule`, `forceConsistentCasingInFileNames` (matches `backend`); `tsc` clean.
- Deployed to prod throughout (`dpl_35Nb…`, `…oxuhy…`, `…ciu0…`, READY, aliased to vespor.app).

## 2026-07-14 (cont'd, V — PM: sign-in fix + public redesign + app-redesign start)

- `fix(csp)`: **Root-caused + fixed the blank sign-in on vespor.app.** It was a broken CSP in `next.config.mjs` (`script-src ... 'strict-dynamic' 'nonce-'`, an empty static nonce) that blocked ALL client JS (ClerkJS + hydration) in real browsers — **not** the dev Clerk instance, which works fine on the custom domain. Removed `'strict-dynamic' 'nonce-'` → `'self' 'unsafe-inline'` + host allowlist; added `img.clerk.com` to `img-src` (provider logos were CSP-blocked). Verified live in a real browser. Commits `5e33fe1`, `f311e41`.
- `redesign`: **Public site redesigned into a cohesive "academic document" language** — admit-card sign-in/up + honest Clerk-load fallback (`admit-card.tsx`, `clerk-gate.tsx`); flattened Clerk v5 `cardBox`/`card`; student-ID pricing; correspondence-slip contact; landing register-ruling hero + fixed invisible demo `78%`; **new `/features`** (live attendance + AI-flashcard demos), **`/news`**, **`/privacy`**, **`/terms`**; shared glass **`SiteHeader`** (+ mobile hamburger) + **`SiteFooter`**. Working **light/dark toggle** (removed `forcedTheme`); deepened `--primary` → `14 68% 46%`; `ThemeColorMeta` syncs the iOS status-bar; `overflow-x: clip` mobile fix.
- `fix(ci)`: **Unbroke CI on `main`** (red since the AM dashboard redesign) — `(dashboard)/layout.tsx` → `force-dynamic` (fixes `next build` without Clerk env); secret-scan switched to the free gitleaks CLI + `.gitleaks.toml` (allowlists public `pk_*` keys).
- `redesign(app)`: **Started the app/dashboard redesign** (calm elevation, student pages only) — shared `.glass` shell + new `PageHeader` on 9/14 pages with mono "register" eyebrows. In progress; plan in `docs/APP_REDESIGN_PLAN.md`.
- Merged/fast-forwarded everything to `main` (HEAD `cd1c6f4`) and deployed to prod (`main` == prod). Full writeup: `summarizechat.md`.
## 2026-07-14 (cont'd, V)

- `feat(bot)`: **Added a Telegram bot as the universal messaging channel; WhatsApp is now Pro-only.** New `lib/telegram.ts` + `lib/telegram-bot.ts` (same save/ask/bunk command router, keyed on Telegram `chatId`, `/start <code>` deep-link linking), `api/webhooks/telegram` (secret-token auth via `X-Telegram-Bot-Api-Secret-Token`, `update_id` dedup), `api/telegram/link` (one-time code + `t.me` deep link), `TelegramAccount` model, `telegram-link` UI + `use-telegram` hook — **available on every plan**. WhatsApp is retained as a **Pro-gated** channel: `WhatsappAccount` model kept, `/api/whatsapp/link` POST now 403s for free users, settings shows it behind a Pro gate. Entitlements: `PLAN_LIMITS.telegramBot = true` (both tiers), `whatsappBot = true` for PRO only. `BotPlatform` enum now `{ TELEGRAM, WHATSAPP }`. Product copy: primary bot is Telegram (free), WhatsApp listed as a Pro perk; the "WhatsApp groups/graveyards" *problem* mentions were intentionally kept. Env: `TELEGRAM_BOT_TOKEN`/`WEBHOOK_SECRET`/`BOT_USERNAME` + existing `WHATSAPP_*`. ⏳ needs `db:push` to create `telegram_accounts` when the bot token lands (guarded until then).
- `feat(ai)`: **AI provider swapped Groq → DeepSeek** (`lib/anthropic.ts` — OpenAI-compatible; `ENDPOINT`/`MODEL=deepseek-chat`/`DEEPSEEK_API_KEY`). Resolves BUG-009 (Groq free-tier reliability). Env `.env.example` + privacy processor list updated.
- `redesign(app)`: **Full authenticated web-app redesign — "The Register."** Reframed the app as a student's living academic register, extending the public-page document identity (notch / perforation / coral rule) inward. New `globals.css` ledger motifs (`.ledger-row`, `.ledger-paper`, `.register-rule`, `.register-stamp` verdict, `.register-tab` binding, `.register-tick-in`) + shared `components/register/{register-header,ledger-row,verdict}.tsx`. Sidebar rebuilt as a grouped register index (Study / Intelligence / Campus / Account, running mono index, coral binding-tab on the active row + coral rail edge); top-bar and admin top-bar gained a mono `Register / <section>` breadcrumb; admin sidebar matched. **Signature:** the dashboard now opens with the **bunk-verdict hero** (`useAttendanceSummary` → overall %, SAFE/ATTEND stamp, "skip N more" copy) + ledger tally strip + ruled agenda + subject roll-call + quick actions, replacing the four generic stat rings. `RegisterHeader` (mono eyebrow + coral rule) applied to all 16 pages: dashboard, subjects (list+detail), notes (list+editor), files, tasks, attendance, AI tools/chat/flashcards/quiz, community, settings, admin overview/waitlist/sales. `tsc` ✅, `next lint` ✅, `npm run build` ✅ (all routes; `/dashboard` 5.49 kB).
- `feat(web)`: **Public legal + About pages** — new `/privacy`, `/terms`, `/refund` (Cancellation & Refund), and `/about` routes on a shared `LegalLayout` in the academic-document identity, from `docs/legal/*` + `docs/ABOUT.md`. Wired into every public footer + added to the middleware launch-whitelist. Unblocks Razorpay/Stripe onboarding (both require public policy URLs). ⚠️ legal pages still need lawyer review before public launch.
- `chore(integrations)`: **Blocked-service prep** — added `frontend/vercel.json` (daily `task-digest` cron the route already documented); fixed `lib/whatsapp.ts` reading `WHATSAPP_TOKEN` when every doc + `.env.example` use `WHATSAPP_ACCESS_TOKEN` (latent bot-config bug at key-drop); added the active `DEEPSEEK_API_KEY` to `.env.example`.
- `refactor(ios)`: **Wired `DataStore` into the native SwiftUI app** — replaced the 5 per-view ViewModels + `SessionStore` with the single shared `DataStore` (owned by `MainTabView`, injected via `.environment`, `prefetchAll()` on sign-in → instant tab-switches + optimistic mutations + SWR caching). Added `LoadState` projections; attendance tab derives each bunk verdict locally from prefetched data (dropped the per-tab `/api/attendance/summary` call). Deleted `SubjectsViewModel`/`TasksViewModel`/`AttendanceViewModel`. `xcodebuild` BUILD SUCCEEDED on the iOS 26 Simulator SDK.

## 2026-07-14 (cont'd, IV)

- `redesign(dashboard)`: **Unified all 16 authenticated app pages + admin panel on the shared design system** — applied the `NotchCard` / `StatCard` / `EmptyState` / `ConfirmDialog` / `StatProgress` design-system foundation (committed earlier) across Dashboard, Subjects (list+detail), Notes (list+editor), Files, Tasks, Attendance, AI Chat/Flashcards/Quiz/Tools, Settings (split into 4-tab `Tabs` layout), Community, and Admin panel (added new `AdminTopBar` + `AdminSidebar` from `admin-nav.ts` + shadcn `Table` + `Select` replacements). Deleted superseded `stat-ring.tsx` and `attendance-ring.tsx` (zero remaining callers). Fixed missing `.vespor-notch` CSS utility in `globals.css` (mask-based corner-notch with size/corner variants). Ran mandatory pre-deploy review gate: `security-reviewer` zero findings (admin allowlist untouched, no XSS, window.confirm→useConfirm() guard behavior preserved), `code-reviewer` found 2 low findings (Prettier wrap + missing ConfirmDialogHost in admin layout), both fixed. Verified: `npm run lint` ✅, `tsc --noEmit` ✅, `npm run build` succeeds (~70 routes). Commit `8835a4a` (27 files changed, 991 insertions, 843 deletions; 2 files deleted). Deployed `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP` to prod via `vercel deploy --prod`, status `READY`, verified live at https://vespor.app.

## 2026-07-14 (cont'd, III)

- `redesign(brand)`: **App icon/favicon swapped to new terracotta V logo** — rebuilt as a vector (`#C97254`) matching a user-supplied reference mark, reusing the existing rounded-square + notch mask technique with a bold symmetric white "V". Regenerated `favicon.ico` (16×16 + 32×32). Fixes the browser tab showing the old indigo mark rendering dark/indistinct at small size (mistaken for the Vercel logo). In-app primary theme color untouched. Commit `2256255`.

## 2026-07-14 (cont'd, II)

- `feat(db)`: **Universities registry expanded from 20 to 65** — deeper Karnataka coverage (RVCE, PES, BMSCE, MSRIT, NITK Surathkal, IIIT Bangalore, VTU, Bangalore University, Christ, Jain, Mangalore University, Yenepoya, MITE) plus broader national spread (states with zero entries now covered: Kerala, Gujarat, Punjab, Odisha, Assam, Jharkhand, Uttarakhand, Andhra Pradesh, Goa, Chhattisgarh, J&K) and missing IITs/NITs (Kharagpur, Roorkee, Guwahati, BHU Varanasi, Hyderabad, Patna, Warangal, Rourkela, Calicut, MNIT Jaipur, MANIT Bhopal). Seeded via `npm run db:seed`, confirmed all 65 universities resolving through `/api/universities`. Commit `0b0da9c`.
- `feat(waitlist)`: **Searchable college dropdown backed by universities API** — replaced free-text "College" field with a `ComboBox` picker over `/api/universities` (same pattern as onboarding). Shows top matches on focus, filters as you type, falls back to free text if college not in list or registry offline. Commit `4734916`.
- `redesign(waitlist)`: **Waitlist page orchestrated into a full animation layer** — builds on the queue-token concept with staggered page-load sequence, split-flap departure-board digit reveal (replacing slot-machine roll), tear/drop transition at issue moment with punched-chad scatter, and micro-interactions on stream picker + input fields. Own ambient texture (scrolling counter-notice ticker + window glow) distinct from auth pages' ink-particle motif. All animation gated by `prefers-reduced-motion`. Token number remains real `waitlistEntry` count. Commit `0477000`.

## 2026-07-14 (cont'd)

- `redesign(waitlist)`: **Waitlist page rebuilt as queue-token counter ticket** — new signature element: a punched ticket-booklet spine (`PunchHoles` component) along the form card's left edge. On submit, "prints" a real token number (the actual row count from `prisma.waitlistEntry.count()` at signup time) with a brief digit-roll reveal animation (respects `prefers-reduced-motion`). API response now includes genuine `token` count in POST response. Verified: `eslint` + `tsc --noEmit` clean; tested full submit flow against real Supabase DB via curl. Commit `cb39b39`. Deployed `dpl_28PeoJJKdycNTfJdr8zkra18EAbw` to prod, verified live at https://vespor.app/waitlist.

## 2026-07-14

- `fix(design)`: **Primary color changed to warm coral orange** — light mode primary `247 72% 47%` (blue) → `14 63% 57%` (coral #C97254). Both light/dark now share warm orange palette. Commit `3239df5`. Deployed `dpl_EZDVcQcEfBfhCfod1zjENz3RiLKU`.
- `fix(security)`: **Comprehensive security audit + 13 fixes** — 4-dimension review (IDOR, secrets, webhooks/CSRF, AI limits). Fixed: TanStack Query cross-user cache leak (HIGH), attendance GET threshold IDOR, subjectId ownership (4 routes), rate-limit key collision, AI chat Zod validation, WhatsApp timingSafeEqual, TOCTOU AI daily limit (5 routes), TOCTOU PATCH/DELETE (7 routes), CSP header, hardcoded admin email. Launch-gating: `/launching-soon` page + middleware redirect. Commits `ee23dd8` through `ab2334b`. Deployed `dpl_7zwQaWn883sUbSUpEC7KAnzrUK7C`.
- `fix(brand)`: **Favicon regenerated from actual icon.svg** — old/corrupted `favicon.ico` replaced with fresh 16×16 + 32×32 ICO rendered via sharp from `public/icons/icon.svg`. Added `icon.svg` to `src/app/` for modern-browser SVG favicons. Added explicit `icons` metadata to `layout.tsx` (favicon.ico + icon.svg + apple icon). Commit `c0e504d`. Deployed `dpl_F4tmo2ViZnepNTckGgBtCmU4HFm4` to prod.
- `fix(auth)`: **Clerk card overflow + interactive background** — Clerk `<SignIn>` card was overflowing the `max-w-sm` (384px) wrapper by 49px. Widened to `max-w-md` + switched `card` appearance to CSS object (beats Clerk v6 CSS-in-JS specificity) + added `overflow-hidden` + removed `bg-surface` from auth layout to reveal AuroraBackground + new `FloatingParticles` component (12 ink/paper specks drifting upward) + card hover glow (primary→secondary→tertiary gradient) + `@keyframes vespor-particle` with reduced-motion support. Commits `e07ff19`, `35838d3`. Deployed `dpl_65zPU4NWVikQkoW2j9mSFoQtUGhK`, verified on all 4 pages.
- `feat(brand)`: **Logo & LogoMark component** — replaces placeholder rotated-square "V" across ~11 files (dashboard, sidebar, navbar, topbar, email headers, etc.) with a new "ticket-stub" tile design featuring a punch-notch and hand-drawn pen-stroke V. Fixed stale pre-rebrand "S" icon in `icon.svg` and `admin-sidebar.tsx`. Regenerated multi-resolution favicon (previously non-existent). Commit `9232281`.
- `redesign(auth)`: **Clerk sign-in/sign-up pages themed** — new `frontend/src/lib/clerk-appearance.ts` exports CSS-variable-backed Clerk appearance config (auto-adapts to light/dark theme). New admit-card-style page wrappers for `frontend/src/app/(auth)/sign-in/[[...sign-in]]/page.tsx` and `sign-up/[[...sign-up]]/page.tsx`. Commit `f99d646`.
- `feat(landing)`: **landing page redesigned** — Indian-academic aesthetic (notebook cover hero, torn-paper edge, rust margin rule, subject-code timetable tiles, student-ID pricing cards, margin-note testimonials, real interactive bunk-calculator widget in hero). Added CSS utilities for torn-edge, ruled-lines, perforation. Commit `27840ac`.
- `feat(waitlist)`: **waitlist page redesigned** — enrollment-form aesthetic (checkbox stream-picker, perforated dividers, Student ID card success state). Commit `42d5787`.
- `chore(org)`: **GitHub org migration: `devcnisham` → `gaphatch-com/vespor.app`** — org created, 4 collaborators invited (pending), repo transferred + renamed, local git remote updated, `.github/CODEOWNERS` + `.github/workflows/auto-assign.yml` added, 6 long-lived branches created, 3 GitHub Projects created (Bug/Feature/Sprint), all issues/features/tasks from `docs/project-space/` migrated into GitHub Issues/Projects. ⚠️ Vercel GitHub App lost connection — auto-deploy stopped at `810cf02` (Jul 11); workaround: `vercel deploy --prod` from repo root; permanent fix: user reconnects GitHub App in Vercel settings. All 4 redesign commits deployed via manual `vercel deploy --prod`; final deployment `dpl_7yw8gCCw3fEskDgDVipzKs3cPVmt` READY and live at https://vespor.app.

## 2026-07-11

- `docs(handoff)`: bump HEAD ref + update paths to vespor — commit `43b49a0`.
- `chore(docs)`: update build-location paths — scholr → vespor in CLAUDE.md, AGENTS.md, CONTRIBUTING.md — commit `10b199f`.
- `docs`: full sync — trackers, HANDOFF, and remaining scholr→vespor references (21 files) — commit `d6510ec`.

## 2026-07-10

- `chore(hooks)`: add Stop hook — remind to update docs/project-space + HANDOFF before session end — commit `02675fb`.
- `docs(project-space)`: full tracker sync — rebrand complete, vespor.app live — commit `41057d3`.
- `docs(trackers)`: log vespor.app domain + DNS setup across trackers — commit `8c332a5`.
- `infra(domain)`: **vespor.app domain live** — added to Vercel project, DNS A/CNAME records configured at Namecheap, SSL issued, site serving at https://vespor.app. NEXT_PUBLIC_APP_URL updated in Vercel env vars. Primary URL updated across CLAUDE.md, README.md, docs/BUILD_PLAN.md, docs/EXECUTION_PLAN.md. Commit `d001a71`.
- `chore(repo)`: update canonical URL to vespor.app across docs + Vercel env vars. Commit `aaf5098`.
- `docs(rebrand)`: finalize HANDOFF.md + trackers — all 7 Vespor rebrand phases complete. Commit `0325e67`.
- `feat(rebrand)`: **Vespor Phase 7/7** — final sweep. Repo-wide grep found ~50 missed Scholr references (AI system prompt, LICENSE, CONTRIBUTING, SECURITY, START_HERE, 5 package READMEs, SQL comment headers, ~44 docs content pass). Lint build prisma validate all green. Security-reviewer on legal docs clean. All 7 rebrand phases complete. Commit `f9068b6`.
- `feat(rebrand)`: **Vespor Phase 6/7** — mobile bundle ID rename (iOS + Android). iOS: Scholr/→Vespor/, bundle com.scholr.native→com.vespor.native, XcodeGen project regenerated, build verified. Android: package com/scholr/android/→com/vespor/android/, build verified. Commit `da01ffe`.
- `chore(frontend)`: added a standalone `/landing` route (`frontend/src/app/landing/page.tsx`) — a copy of the marketing homepage, kept as a separate page at explicit request.
- `ci(deps)`: merged all 4 open `github_actions`-label Dependabot PRs — `actions/setup-node` 4→6 (#1), `github/codeql-action` 3→4 (#2), `gitleaks/gitleaks-action` 2→3 (#3), `actions/checkout` 4→7 (#4). All had a stale failing CodeQL check plus (on #2/#3) a stale gitleaks 403 and `npm audit` exit-1 — both already fixed on `main` (`bbbd730`, `0a9397d`); updating each branch picked up the fix and turned them green. #4 needed one real merge-conflict resolution in `ci.yml` (kept `checkout@v7` + the already-merged `setup-node@v6`) after #1–#3 landed first. CodeQL stayed red on all 4 — confirmed as a private-repo plan limitation (no GitHub Advanced Security), not a code issue; logged as **BUG-017** / **RISK-10**. No branch protection on `main` either (same plan tier), so it didn't block any merge.
- `fix(android-native)`: cleared a Kotlin compiler warning in `core/ApiClient.kt` (`resp.body?.string().orEmpty()` → `resp.body.string()`, an unnecessary safe-call on OkHttp's non-null `Response.body`) — surfaced by a *clean* rebuild after being masked by cached `UP-TO-DATE` Gradle results in every prior check. Both native apps re-verified building clean post-security-pass; every mobile request body cross-checked against the new `.strict()` Zod schemas with zero field-name mismatches.
- `security`: **rate limiting + schema validation on all 39 API routes** (an OWASP-aligned hardening pass). New `frontend/src/lib/rate-limit.ts` (in-memory fixed-window limiter, 9 named tiers); every route now calls it — IP-keyed for the 8 public/unauthenticated routes, user-id-keyed for the other 31. `zod` added; every JSON-body route now validates through a `.strict()` schema (rejects unknown fields, explicit length/range caps); upload routes got explicit field-length caps + a hard per-upload byte ceiling. Key-handling audit: no hardcoded secrets found; fixed a stale `ADMIN_SECRET`→`ADMIN_EMAILS` leftover in `frontend/.env.example`. `tsc --noEmit`/lint/build all clean; `grep -L` confirms zero routes without rate limiting. Commit `26645b0`.
- `fix(auth)`: **BUG-015 — production build had been failing for 2+ days, unnoticed.** The Jul 9 perf commit (`6d8ef9a`) typed the new auth cache as `{ id, plan: string }`; every caller expects the strict `Plan` enum (Stripe checkout also needs `email`/`name`). Confirmed via the Vercel API that every deploy since `6d8ef9a` failed (`state: ERROR`) — `vespor-in.vercel.app` silently kept serving the Jul 8 build. Widened the cache to `{ id, plan: Plan, email, name }`; also closes a latent runtime bug (Stripe checkout could have sent `email: undefined` on a cache hit). Commit `0e06aea`, pushed.
- `fix(attendance)`: **BUG-016** — fixed a dead-query bug in `GET /api/attendance/summary` (added the day before): a `Promise.all` branch fetching `attendanceSetting` with `subjectId: { in: [] }` always returned nothing and was immediately superseded by a second, sequential, un-parallelized query for the real data — defeating the batch endpoint's whole "3 parallel queries" point and tripping `no-unused-vars` in lint. Reworked to fetch subjects first, then records + the real settings query together. `npm run lint` + `npm run build` verified clean. Commit `785359e`.
- `fix(mobile-native)`: reverted a stray uncommitted edit to the Settings "About" version-string fallback (`"0.1.0"` → `"V0.1.0"`) that was inconsistent with `project.yml`'s `MARKETING_VERSION` and the `v0.1.0` release-tag convention.
- `docs`: full sweep — root `HANDOFF.md` rewritten (was still describing `mobile-native/` as uncommitted), `mobile-native/HANDOFF.md` status/next-steps corrected, `TASKS.md`/`FEATURES.md`/`areas/frontend.md`/`areas/backend.md`/`areas/database.md` brought current with the Jul 9 native-apps/perf/docs work, `docs/README.md` + `master-overview.md` catalog gained `ABOUT.md`/`DESIGN_BRIEF.md`, a stale contradictory closing line in `EXECUTION_PLAN.md` removed, root `CLAUDE.md`/`AGENTS.md`/`README.md` status sections updated. New `workupdate.md` — full commit-by-commit project history ledger.
- `docs(handoff)`: updated root `HANDOFF.md` for mid-session state — added the 20 subagents, team restructure (Sarosh/Ayham removal), security findings (RISK-11, BUG-018, BUG-019), API hardening pass, and the 3 uncommitted webhook fix files. Commit `735bdd9`. Refreshed again at end-of-session — BUG-018/019 now fixed, transaction-based dedup + fail-closed hardening, 1 unstaged file remaining. Commit `8429d9d`.
- `fix(webhooks)`: **BUG-019 fixed** (WhatsApp replay protection — `isDuplicateMessage()` in-memory Map+TTL cache) plus a **first, later-superseded BUG-018 attempt** (Razorpay period-end regression guard + the `ProcessedWebhookEvent` persistent dedup model). ⚠️ Review later found the period-end guard did **not** close the Razorpay replay exploit; BUG-018 was **not** actually fixed here. 5 files, commit `1c2035e`.
- `fix(webhooks)`: **second BUG-018 attempt (also superseded)** — replaced the period-end guard with transaction-based dedup on `ProcessedWebhookEvent` (insert + subscription upsert + user update in one `$transaction`; replay hits P2002, aborts before granting Pro) and added the model to `rls.sql`. ⚠️ Still failed **open** when `x-razorpay-event-id` was absent (insert gated on `if (eventId)`), a residual bypass since the HMAC signs the body only. Commit `4f907d7`.
- `fix(webhooks)`: **BUG-018 fixed (final).** Replaced the broken guards with **fail-closed** event-id idempotency — reject (400) a missing `x-razorpay-event-id`, then insert the `ProcessedWebhookEvent` marker as the first statement of the `$transaction`, so a replay hits the unique constraint (P2002), aborts before any mutation, and no-ops; a genuine downgrade has a distinct event id and is never blocked. Cross-instance (persisted, not in-memory). Reviewed clean by `security-reviewer` ("fixed" verdict) after two prior attempts (`1c2035e`, `4f907d7`) were found insufficient. Supersedes/corrects both. Commit `a9b9593`.
- `docs(handoff)`: final end-of-session HANDOFF.md refresh — tree clean, BUG-018 3-attempt history documented in FAILED ATTEMPTS, 125 entries, NEXT STEP narrowed to Razorpay KYC + WhatsApp verification. Commit `b9cbbf1`.

## 2026-07-09

- `docs`: `docs/ABOUT.md` (public "About" page source content — vision, mission, problem, differentiators, pricing) + `docs/DESIGN_BRIEF.md` (paste-into-Claude design-tool prompt: exact brand tokens light/dark, typography, full page/screen checklist across marketing site + web + iOS + Android) — `66f30a2`
- `feat(mobile-native)`: `Support/DataStore.swift` — centralized SwiftUI data store (SWR caching, optimistic mutations, request dedup, parallel prefetch) added but **not yet wired into any view** — `66f30a2`
- `chore(mobile)`: **removed the Capacitor `mobile/` app** (iOS + Android WebView shells) now that native replacements exist for both platforms; dropped the `mobile` workspace from root `package.json`; swept Capacitor references across `CLAUDE.md`/`README.md`/`BUILD_PLAN.md`/`PLATFORMS.md`/`EXECUTION_PLAN.md`/`project-space/` — `8e983e7`
- `perf`: **cross-platform caching + query pass** — `Cache-Control` headers on every GET route, a 5-min in-memory auth cache (skips ~95% of DB user lookups), new batch endpoint `GET /api/attendance/summary` (was N+1 per-subject calls), 4 composite DB indexes on hot query patterns, iOS `URLCache` (10MB) + in-memory response cache, frontend `useAttendanceSummary()` hook — `6d8ef9a`
- `feat(android-native)`: **new native Kotlin + Jetpack Compose Android app** — Android counterpart to the SwiftUI iOS app, at core-surface parity (Dashboard, Subjects, Attendance + bunk calculator ⭐, Tasks, Notes, Settings). Official Clerk Android SDK (`clerk-android-ui:1.0.32`) → Bearer JWT to the same `vespor-in.vercel.app` backend (shared auth + RLS, no backend change). Verified: `assembleDebug` green, installs + launches on an API-35 emulator, Clerk prebuilt `AuthView` presents against the dev instance. Toolchain: compileSdk 36 / AGP 8.10.1 / Kotlin 2.4.0 / Gradle 8.11.1 (all forced by the Clerk SDK). See `android-native/HANDOFF.md`.
- `perf(mobile-native)`: Clerk publishable key set (was empty) + request timeouts + a 45s in-memory JWT cache + a 3s splash timeout + instant tab switches on cached data — `11027ea`

## 2026-07-08

- `feat(mobile-native)`: **new native SwiftUI iOS app**, committed — core surface (Dashboard, Subjects, Attendance + bunk calculator, Tasks, Notes, Settings), native Clerk iOS SDK auth, ad-hoc code signing fix for the Keychain/401 blocker — `a8b066e`
- `docs`: full sync across `CLAUDE.md`/`BUILD_PLAN.md`/`EXECUTION_PLAN.md`/`PLATFORMS.md`/root `README.md` + `project-space/` — purge stale "Clerk keys = the blocker" framing, log the 3 missing mobile/BUG-014 commits, fix stale dates — `664c10e`
- ✅ **Post-deploy verification**: live site (both Vercel mirrors, 4 routes) + mobile app (fresh iOS Simulator build via `cap sync` + `cap run`) both re-checked healthy; BUG-014 fix confirmed still holding

## 2026-07-06 (MVP day)

- `docs(bugs)`: log **BUG-014** — iOS blank (Clerk handshake kicked to Safari), fixed — `0900086`
- `fix(mobile)`: allow Clerk/OAuth domains in the Capacitor WebView (`server.allowNavigation`) so the iOS app doesn't go blank — fixes **BUG-014** — `1b2c5d8`
- `chore(mobile)`: point Capacitor `server.url` at **vespor-in.vercel.app**; iOS build re-verified in the Simulator — `66b41d2`
- `infra`: primary URL → **vespor-in.vercel.app** (`vespor.vercel.app`/`vespor-app` were taken); `NEXT_PUBLIC_APP_URL` updated + redeployed
- `infra`: added `vespor.ed.co` to Vercel for the future production domain (DNS + prod Clerk deferred to Beta)
- ✅ **Full E2E on prod — 10/10** (auth, onboarding, subjects/notes/tasks, attendance, AI/Groq 5.4s, community, settings)
- `decision`: MVP ships on the **dev Clerk instance**; production Clerk moved to Beta

## 2026-07-04

- `feat(ai)`: switch AI provider **NVIDIA → Groq** (`llama-3.3-70b-versatile`, OpenAI-compatible drop-in) — **#43**
- `fix(ai)`: abort stuck provider calls at 45s (`AbortSignal.timeout`) instead of hanging to the ~300s function limit — **#42**
- `chore(ai)`: log upstream provider errors (status + body) to diagnose 502s — **#41**
- `fix(community)`: stream filter falls back to "All" for non-selectable streams (COMMERCE `<select>` fix) — **#40**
- `docs`: mark the old `frontend` Vercel project as deleted — `7f77d92`
- `fix(mobile)`: point Capacitor `server.url` at the canonical URL; last Aug 3 → Aug 1 — `aede80e`
- `docs`: sweep Beta date Aug 3 → Aug 1 and old Vercel URL → canonical (32 files) — `f2678e1`
- `docs(master-overview)`: full categorized catalog of every `docs/` file — `473446b`
- `docs`: move `master-overview.md` into `docs/` (later into `docs/project-space/`) — `c9ea430`
- `feat(admin)`: gate `/admin` with a Clerk email allowlist, drop the shared password — **#39**
- `docs`: `master-overview.md` — single-file project map — `df12a6b`

## 2026-07-03

- `feat(streams)`: stream-aware AI personas (all 5 AI routes) — PR 4/4 — **#37**
- `feat(streams)`: community stream stamping + filter + badge — PR 3/4 — **#36**
- `feat(streams)`: onboarding stream step + settings selector — PR 2/4 — **#38**
- `feat(streams)`: `StudentStream` enum + profile/community columns + plumbing — PR 1/4 — **#34**
- `docs`: `vespor-phi-opal.vercel.app` is canonical; Vercel fixes via API — **#33**
- `feat(admin)`: founder dashboard — waitlist, usage, sales pipeline — **#32**
- `feat(waitlist)`: pre-launch waitlist page + landing CTA swap — **#30**

## 2026-07-02

- `fix(ci)`: guard `SignOutButton` on `/settings`; audit check report-only — **#29**
- `docs`: track remaining CI/deploy follow-ups — **#28**
- `chore`: document `CRON_SECRET` in env templates — **#27**
- `ci`: grant gitleaks `pull-requests: read` — **#26**
- `fix(security)`: verify subject ownership on file upload — **#25**
- `fix(security)`: CSPRNG for WhatsApp OTP + re-sync plan docs — **#24**
- `feat(demo)`: demo-seed script + walkthrough (D33) — **#23**

---

_Earlier history: `git log` (61 commits from `4b6ab14` "D1: Next.js 14 scaffold"). This changelog starts detailed coverage at the pre-launch cycle (#23+)._
