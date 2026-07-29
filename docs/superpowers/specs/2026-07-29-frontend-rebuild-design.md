# Vespor Frontend Rebuild — Design Spec

**Date:** 2026-07-29 · **Status:** Approved by founder (conversation, 2026-07-29)
**Scope:** Complete UI/UX rebuild of the web product — authenticated app, onboarding, and marketing site. All business logic, APIs, Prisma schema, and native apps untouched.
**Launch posture:** Full rebuild; Beta V1 date (Aug 1) slips if quality demands it (founder decision).

---

## 0. Decisions locked in brainstorming

| Question | Decision |
|---|---|
| Scope vs Aug 1 launch | Full rebuild, launch slips if needed |
| Brand | Keep Ember orange + fonts (Bricolage Grotesque, Hanken Grotesk, Instrument Serif, JetBrains Mono); evolve around them |
| Surfaces | Everything including marketing |
| Aesthetic | **Warm editorial** — paper-warm surfaces, serif accent words, bolder display type, orange as warmth not alarm |
| Platform | Web SaaS only; native iOS/Android untouched |
| IA | **Approach A: "Today-first" hub** — 5 primary destinations replacing 17 nav items |

## 1. Why a rebuild (grounded findings)

A 9-agent codebase map (2026-07-29) found, among ~40 frictions:

- The flagship daily action — marking attendance — is markable on exactly 1 of the 5 surfaces that display attendance risk; on mobile it is hamburger → scroll 17-item sheet → tap.
- Three "today" surfaces disagree: `/dashboard` agenda shows next-5-tasks-at-any-horizon, `/planner` ranks due-today/overdue, `/digest` uses a 2-day server horizon. Today's classes render 4 different ways.
- Zero inline mutations on `/dashboard` and `/planner` — no task checkbox, no per-class mark button; clearing one item costs 4–6 interactions.
- One subject's data is scattered across 7+ pages with different edit homes; no single subject home. Subject detail → `/attendance` loses context (always defaults to first subject).
- Mobile bottom nav exposes 5 of 17 destinations; the hardcoded capsule is not derived from `nav.ts`.
- Onboarding: 9 linear steps, all state in `useState` (refresh at step 8 loses everything), no completed-flag, abandoners land on an empty dashboard with no way back; timetable step ≈100+ interactions for a normal week.
- Every data hook swallows 401/404/503 into empty data → failures render as designed empty states ("false empties"); no error state exists on any daily-loop page.
- Five parallel motion vocabularies (`v2-*`, `vespor-*`, `cr-boot`, `register-*`, framer) and two shadow voices (`.panel` vs shadcn Card).
- Marketing: two divergent shells (669-line inline MarketingPage vs SiteHeader/SiteFooter), no mobile menu on the homepage, content contradictions (phantom "Squad ₹69/mo" tier, Telegram/WhatsApp flip-flop, privacy policy names Groq, "65+ colleges" claim outlives DEC-037), waitlist-mode CTA swap honored on only 2 of 12 pages.
- Dead metrics rendered as real: `masteryScore` has no write path yet drives 4 UIs; `User.streak` has zero write paths so the "Day streak" tile is permanently 0.

## 2. Information architecture

### 2.1 Five destinations

| Destination | Canonical URL | Absorbs | Notes |
|---|---|---|---|
| **Today** | `/dashboard` (URL kept — Clerk `AFTER_SIGN_IN` env) | dashboard + planner + digest, merged | The daily screen; §3 |
| **Study** | `/study` (new hub page) | `/notes`, `/files`, `/ai`, `/ai/chat`, `/review`, `/focus`, `/toolbox` | Hub = overview cards + recents; sub-pages keep their URLs |
| **Subjects** | `/subjects` | per-subject attendance/marks/notes/files/modules via detail tabs | §4 |
| **Life** | `/life` (new hub page) | `/tasks`, `/timetable`, `/attendance` (all-subjects), `/marks` | Hub = overview; sub-pages keep their URLs |
| **Library** | `/community` | community | Rename in nav only |

- **No URL renames.** Every existing route keeps working. Clerk env URLs (`/sign-in`, `/sign-up`, `/dashboard`, `/onboarding`) untouched. `(dashboard)` route group stays prefix-less and `force-dynamic`.
- `/planner` and `/digest` become redirects to `/dashboard` (their content merges there). `DigestPrefs` UI moves to Settings (already there) and the email/text/push renders in `lib/digest-render.ts` are unaffected.
- Settings leaves primary nav — reachable via user menu + ⌘K.
- Habits get a reachable route: `/life?view=habits` (currently the 4th view-toggle of `/tasks` with no route).
- `nav.ts` remains the single nav source and now drives **both** the desktop rail and the mobile bottom bar (kills the hardcoded capsule).

### 2.2 Shell

- **Desktop:** fixed left rail, 5 items, icons + labels always visible (no collapse mode — 5 items don't need one; `sidebarCollapsed` zustand state and ⌘B retire). Topbar: glass, section label, Search (⌘K), theme toggle, user menu.
- **Mobile:** bottom bar with the same 5 destinations derived from `nav.ts`; center slot is Today. AI chat reachable from Study hub + a persistent affordance on Today. `<main>` keeps `pb-24`; `.safe-top`/`.safe-bottom` and `html { overflow-x: clip }` preserved.
- **⌘K becomes action-capable:** existing nav + server search stays (hand-rolled implementation kept, no cmdk); adds action commands — "Mark today's classes" (jumps to Today timeline), "New task" (opens TaskDialog), "New note" (creates + opens editor), "Start focus session", "Add subject" (opens dialog). Fixes the Briefing/digest name mismatch by removing digest as a destination.
- Exactly one `ConfirmDialogHost` stays mounted in the shell (promise-based `confirm()` depends on it).

## 3. The Today screen (`/dashboard`)

Single scrollable timeline. Order:

1. **Verdict hero** — attendance Gauge + `marginSentence()` (kept; it's the product's soul).
2. **Today's classes** — each row: subject color, time, room, and **inline Present / Absent / Cancelled buttons** (`POST /api/attendance` with `slotId`; API already supports it; `status: null` un-marks). Marked rows show state and allow correction. Sessions materialize lazily via `GET /api/attendance/summary` — rendering the page creates the rows, as today.
3. **Tasks** — due today + overdue, ranked (planner's due-today/overdue logic wins; dashboard's any-horizon agenda was the bug), **inline checkbox completes** (existing task mutation hooks). Row links to the item, not the list page.
4. **Catch-up strip** — unmarked recent sessions (existing CatchUp component, kept).
5. **Briefing digest** — review-queue count, risk changes, streak-free stats. Every row links to its target.

Mutations invalidate the whole `['attendance', userId]` query tree (summary/verdict/catch-up all derive from it).

Removed from Today: StudyHeatmap moves to Study hub; "Day streak" tile deleted (no write path — no fake metrics); mislabeled quick actions replaced by real ones (⌘K actions §2.2).

## 4. Subject as hub (`/subjects/[id]`)

Tabs: **Overview · Attendance · Marks · Notes · Files · Modules**

- **Overview:** identity, color, credits — editable here (today only editable via dialog on the list page); headline stats.
- **Attendance:** subject-scoped mark buttons, BunkCalculator what-if slider, TickStrip, threshold, carried attendance — all existing mechanics, scoped.
- **Marks:** that subject's marks tree with `MarkInput` blur-save; grade entry.
- **Notes / Files:** filtered lists + create-in-context.
- **Modules:** existing modules/lessons CRUD + KaTeX formulas, kept.

Global views stay: `/attendance` (all subjects) and `/marks` (all subjects + CGPA) under Life. There: risk rows become clickable links to the subject's tab; subject chip rows are replaced with a scalable selector (search/select at >8 subjects); **`?subject=` query param** added to `/attendance` and `/marks` so cross-links land scoped (fixes always-defaults-to-first-subject).

`/timetable` gains per-class mark buttons for today's column + a today highlight (no longer a dead end). Slot editor defaults to the tapped cell's day/time instead of always MON 09:00.

## 5. Design system — "Warm Editorial" (v3)

### 5.1 Tokens

- HSL CSS vars in `globals.css` remain the single source. Ember primary kept: dark `--primary: 20 78% 59%` (#E87A45), light `20 72% 45%`; `--primary-foreground` flip preserved. **DEC-027 stands: never white text on the v2 orange** (2.88:1).
- Dark default kept (`next-themes`, class attribute, system-follow off). Light = warm paper (#FAF8F5 base kept). `ThemeColorMeta` values updated if surface values shift.
- Semantic classes pages depend on survive: `bg-surface`, `bg-tertiary`, `bg-safe/caution/critical` (+foregrounds), `bg-warning`, `--tick-*`. `--chart-1..6` get mapped into `tailwind.config` (today CSS-only).
- **Subject colors:** the 6 hardcoded hex in `subject-dialog.tsx` (#C4501F #D98324 #3E8E68 #7C5CC4 #C93D6B #3B77C2) become 6 token **pairs** (light + dark variants) as CSS vars; stored value becomes a token key with a migration shim mapping legacy hex → nearest token (display-side only, no DB change).
- `.v2-landing` scoped block survives for the admin panel only; marketing migrates onto the main token system (§7).

### 5.2 Type & texture

- Display headings larger and tighter; exactly one Instrument Serif italic accent word per page title (existing pattern, amplified). JetBrains Mono eyebrows; Bricolage tabular numerals for all stats.
- **One card voice:** `.panel` wins (already on 50 files). shadcn `Card` is re-tokened to render identically; `rounded-xl` statics become radius-token-driven so `--radius` is real.
- AuroraBackground remains the one ambient element. The prior audit's decoration ban stands: no scanlines, glows, grids, particles.

### 5.3 Motion — one spec

- framer-motion (v12, already installed) for presence/layout: page enter, list add/remove/reorder, sheets, dialogs. CSS for micro: hover, press, tick fills, checkbox.
- Durations 150 / 250 / 400 ms; single easing curve (spec'd in one `lib/motion.ts`). All five legacy vocabularies (`v2-*`, `vespor-*`, `cr-boot`, `register-*`, ad-hoc framer) replaced.
- Reduced-motion is a hard bar: every animation path respects `prefers-reduced-motion` (CSS blocks + `useReducedMotion()`), as today.

### 5.4 Primitives

- Add via `npx shadcn@2` (pin stands): `popover`, `switch`, `slider`, `calendar` + date-picker composition. Date-picker enables **past-date attendance marking** (today: today-only buttons + 14-day CatchUp).
- Keep: sonner (drop `richColors` — toasts join the token system), lucide (sole icon set), recharts where charts exist, TipTap editor, canvas-confetti (focus completion only, fired **after** the POST resolves).
- Delete dead weight: `.tilt-hover`, `.text-gradient`, FloatingParticles, bunk-instrument, activity-chart, tilt-card, stat-card, verdict-badge, auth-not-configured, 8 neutralized legacy classes, Panel ticks/scan + StatusLamp pulse props.

## 6. States — kill false empties

- Hooks keep swallowing 401/404/503 (pre-key/CI builds depend on it) but **return a `degraded: true` flag** alongside empty data.
- Every surface renders four states: skeleton (loading) → error card ("Couldn't load — Retry" when `degraded`) → true empty (designed, with a real CTA) → content.
- AI surfaces render the 429 `upgradeRequired` payload as an upgrade CTA (today: silently dropped). Community free-user upload gate gets an upgrade link instead of a dead end.
- Focus timer state persists to `localStorage` (refresh-proof); success toast/confetti fire only after the session POST resolves.
- Quiz/flashcard decks get user-visible names at creation if the existing create API accepts a title; otherwise the client derives a display name from the source note/subject (no API change either way).

## 7. Onboarding rebuild

Same 9 data steps, same transactional `POST /api/onboarding/complete` contract (`.strict()`, idempotent). New body:

- **Step rail** with labels + free jump-back to any completed step (fixes 6-Back-6-Continue).
- **State persists to `localStorage`** keyed by clerkId — refresh-proof; cleared on completion.
- **Timetable step = paint grid:** pick a subject, tap day×hour cells to place classes (~100 interactions → ~25). Slot `room` and `batch` fields exposed (API accepts them; UI never asked).
- Real "Skip for now" affordances on optional steps (grade scale, term, timetable).
- Zod 400 detail surfaced in the failure toast (today discarded); the 503 false-"Saved" toast fixed; term default dates computed in **local** time (fixes IST off-by-one before 05:30).
- **Abandon recovery:** `/dashboard` detects zero subjects + no semester → full-screen "Finish setting up" invite into `/onboarding` (no backend flag needed; the only current entry is the Clerk after-sign-up env).
- College step: if `/api/universities` already supports a search param, use debounced server-side filtering; otherwise keep client-side filtering but defer the table fetch until the step mounts and virtualize the list (no API change either way).

## 8. Marketing rebuild

- **One shell:** SiteHeader/SiteFooter on every public page including `/` (kills the 669-line inline duplicate; adds the missing mobile menu). `/landing` stays as the no-redirect preview alias of the same page component.
- Home rebuilt warm-editorial. **The honest bunk demo stays** — it calls production `calculateBunk` with the real Gauge; it is the site's best asset.
- Content corrections shipped with the rebuild: phantom "Squad ₹69/mo" tier removed; bot naming unified to WhatsApp (per PRD); privacy policy Groq → DeepSeek; "65+ colleges" claim dropped (DEC-037); launch date defined once in a shared constant (today duplicated in two countdown components); legal constants stay centralized in `legal-layout.tsx`.
- **CTA helper:** one `getPrimaryCta()` honoring `NEXT_PUBLIC_WAITLIST_MODE`, used by every public page (today honored by 2 of 12; `/about` + `/pricing` hardcode `/sign-up`, funneling users into the `/launching-soon` dead end).
- Waitlist form keeps `?ref` → `source` attribution, honeypot, and `WAITLIST_BASE` inflation (DEC-022); optionally submits the `stream`/`college` fields the API already accepts.
- **Middleware whitelist fix:** add `/features` and `/news` (today, signed-in non-admins are 307'd off these public pages).

## 9. Explicitly out of scope

- Native iOS/Android apps (palette untouched, so no repaint needed).
- Admin panel (`/admin/*` keeps `.v2-landing` skin; read-only; no invented admin writes).
- Any new/changed API route, Prisma model, or migration. (Explainer/mindmap persistence, streak write-path, richer settings PATCH: post-beta backlog.)
- Billing UI beyond what exists; Telegram/WhatsApp linking flows kept as-is inside Settings.
- Dead-metric UIs (`WeaknessRadar`, `masteryScore` "Behind" badges, internal/external dead `/marks` branch, streak tile) are **removed**, not redesigned — no fake data.

## 10. Compat guarantees (hard constraints honored)

1. No URL renames; Clerk env routing untouched; `(dashboard)` prefix-less + `force-dynamic`.
2. Guarded-services convention survives — app builds and runs with zero keys (`ClerkProvider`/middleware conditional on `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`).
3. Hook 401/404/503 swallow preserved (plus `degraded` flag); query keys keep embedding Clerk user.id; attendance mutations invalidate the full `['attendance', userId]` tree.
4. Lazy session materialization untouched (`GET /api/attendance/summary`, BACKFILL_DAYS=14, no cron); `POST /api/attendance` semantics unchanged (no-slotId = earliest unmarked; `status: null` un-marks; CANCELLED voids).
5. Single `ConfirmDialogHost`; `pb-24` main padding; `.safe-top`/`.safe-bottom`; `html { overflow-x: clip }`; PWA manifest + prod-only `/sw.js`; `ThemeColorMeta` sync.
6. `WAITLIST_BASE` counter inflation + `source` attribution kept; launch whitelist changes limited to adding `/features` + `/news`.
7. Reduced-motion honored on every animation path; DEC-027 contrast rule; shadcn pinned to v2; Prettier conventions (no semicolons, double quotes).
8. Clerk appearance stays single-sourced in `lib/clerk-appearance.ts`; ClerkGate 7s fallback kept.
9. `npm run lint` + `tsc --noEmit` + `npm run build` clean = the correctness bar (no test suite exists).

## 11. Success criteria

- Mark today's attendance: ≤1 tap from app open (Today screen, inline).
- Complete a due task: 1 tap from Today.
- Any primary destination: 1 tap on mobile (bottom bar).
- One subject's full picture: 1 destination (subject hub).
- Zero false-empty renders under service failure; zero fake metrics on screen.
- One motion vocabulary, one card voice, one marketing shell.
- Onboarding refresh-proof; timetable entry ≤30 interactions for a 25-class week.
- Build/lint/type-check clean; every page passes reduced-motion + keyboard nav + AA contrast.
