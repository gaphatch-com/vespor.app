# Session summary — Clerk auth fix + public-site redesign (2026-07-14)

> For the next session: this file captures the `clerk-auth-ui-redesign` session
> end to end, so you can pick up without re-deriving context. All work is
> **merged to `main`** (HEAD `92015f6`) and **live on prod** — `main` == prod.
> PR [#144](https://github.com/gaphatch-com/vespor.app/pull/144) was squash-merged
> early; later commits + the app-redesign work were fast-forwarded onto `main`
> directly. CI on `main` is green except the CodeQL/GHAS check (plan limitation,
> not code).
>
> **Two phases:** (1) public-site redesign + the blank-sign-in fix (done); (2) the
> authenticated **app (dashboard) redesign — STARTED, not finished** (see the
> "App redesign" section below for exactly where it stands).

## TL;DR

The user reported "sign-in is blank on vespor.app." After a wrong first
diagnosis (dev-Clerk-instance-on-prod-domain), the **actual root cause was a
broken Content-Security-Policy** blocking ClerkJS. Fixed that + a second CSP gap
(logos), then did a broad public-site redesign, added pages, fixed mobile, and
fixed the iOS status-bar color. **Everything is deployed to production** (branch
deployed directly via `vercel deploy --prod`; `main` is still behind — merge PR
#144 to sync).

## The main bug and its real fix (important — earlier notes were wrong)

- **Symptom:** `/sign-in` on vespor.app rendered the card chrome but no Clerk
  widget (blank).
- **Wrong first diagnosis:** "a Clerk *development* instance can't serve a
  production custom domain." This was based on a `dev_browser_unauthenticated`
  401 (a red herring — it was a raw fetch without the dev-browser cookie) and
  `window.Clerk` being undefined (an artifact of the preview pane not running
  page JS — see below). `docs/CLERK_PRODUCTION_SETUP.md` was written under this
  wrong premise and is now **outdated/incorrect** (dev instance is fine).
- **Actual root cause:** `frontend/next.config.mjs` served a static CSP with
  `script-src ... 'strict-dynamic' 'nonce-'`. Under `'strict-dynamic'` browsers
  **ignore** `'unsafe-inline'`, `'self'`, and the host allowlist, and the empty
  static `'nonce-'` matched no script → **real browsers blocked ClerkJS (and all
  hydration)**. `curl` doesn't enforce CSP, which masked it. Introduced in
  commit `ee23dd8` ("fix(security): ... CSP header"); only reached prod when we
  deployed this branch.
- **Fix:** removed `'strict-dynamic' 'nonce-'` → `script-src 'self'
  'unsafe-inline'` + host allowlist (the file's own stated intent). Then added
  `https://img.clerk.com` to `img-src` (Clerk social-provider logos were
  CSP-blocked → broken Google logo). Both verified live in a real browser: Clerk
  form mounts, Google logo loads.

## Key environment gotcha (remember this)

**The in-app preview pane (`mcp__Claude_Browser__*`) does NOT execute the page's
own JavaScript** — it renders SSR HTML + CSS and runs only injected JS. So
hydration/theme/Clerk/interactivity look "broken" there even when the app is
fine. Verify interactivity with **`mcp__claude-in-chrome__*`** (real Chrome,
runs JS) or `next build`. This misled the CSP diagnosis for a while. (Memory
note saved: `claude-browser-pane-no-page-js`.)

## What shipped (all on PR #144, all deployed to prod)

**Auth flow**
- Redesigned sign-in/sign-up as a college **admit-card / hall ticket**
  (`components/auth/admit-card.tsx`): coral counterfoil edge, security-paper
  guilloché, mono serial, issue stamp, perforation. Works light + dark (tokens).
- `components/auth/clerk-gate.tsx`: `<ClerkLoading>/<ClerkLoaded>` + timeout →
  honest "Sign-in didn't load / Refresh" fallback instead of a silent blank.
- Flattened Clerk v5 `cardBox` + `card` + footer in `lib/clerk-appearance.ts`
  (they rendered a card-within-a-card overflowing the frame) and hid the
  `lastAuthenticationStrategyBadge` ("last used" chip that overflowed).

**Redesign / pages**
- `/pricing` → student-ID-card tiers (cohesive with admit-card family).
- `/contact` → correspondence/enquiry-slip form.
- Landing hero → attendance-register ruling texture; fixed invisible demo `78%`
  (white-on-white — card now `text-foreground`); added a launch **countdown**
  section (shared `components/shared/launch-countdown.tsx`, reused by
  `/launching-soon`).
- **New `/features`** page with **live demos**: the attendance/bunk slider
  (reused `HeroBunkWidget`) + a new tappable AI-**flashcard** flip demo
  (`components/landing/flashcard-demo.tsx`).
- **New `/news`** page (notice-board: latest news + upcoming events).
- **New `/privacy`** and **`/terms`** pages (substantive, app-accurate content).
- Shared **`SiteHeader`** (iOS-style frosted **glass** `backdrop-filter:
  blur(14px) saturate(180%)` @ ~70% opacity + mobile hamburger menu) and
  **`SiteFooter`** (Product/Company/Legal columns) — all public pages refactored
  onto them.

**Theme**
- Removed `forcedTheme="dark"` from `providers.tsx` (it locked the toggle);
  `defaultTheme="light"`. The existing `ThemeToggle` now works (verified) and is
  in the header.
- Deepened `--primary` from `14 63% 57%` → `14 68% 46%` (darker burnt orange).
- `ThemeColorMeta` (`components/layout/theme-color-meta.tsx`) syncs
  `<meta name="theme-color">` to the active theme so the iOS status-bar area
  matches the header (was hard-coded black `#0a0a0a`; now light by default).

**Mobile**
- `html { overflow-x: clip }` kills sideways scroll (aurora blobs overflowed);
  doesn't break sticky. `.safe-top`/`.safe-bottom` notch helpers.

**CI (were red on every main commit — now fixed)**
- Build: added `export const dynamic = "force-dynamic"` to `(dashboard)/layout.tsx`
  — dashboard pages call `useUser()` and were statically prerendered, crashing
  `next build` when CI builds without Clerk env. (admin/(panel) already had it.)
- Secret scan: `gitleaks-action` needs a paid org license (unset) → switched
  `.github/workflows/secret-scan.yml` to the **free gitleaks CLI** + added
  `.gitleaks.toml` allowlisting **publishable** keys (`pk_*`, public by design;
  the only "findings" were the Clerk pk in native mobile configs). Secret keys
  still caught. Verified locally.

## Current state / deploy

- **Deployed to prod** repeatedly via `vercel deploy --prod` (Vercel project
  `scholr`, aliased to `vespor.app`). GitHub auto-deploy is still broken — every
  deploy is manual.
- **`main` is behind** — PR #144 (branch) is what's live. Merge PR #144 to sync
  `main` (and to get the CI fixes onto `main`, unbreaking its build).
- Local `frontend/.env.local` is a gitignored scaffold with the **real dev
  Clerk keys** (pk + sk) the user pasted in chat — **rotate that sk_test secret**
  (exposed in chat; never committed).

## App (dashboard) redesign — STARTED, resume here

Goal (user-approved plan at `~/.claude/plans/tender-cooking-papert.md`): bring the
**14 student app pages** to the public-site bar with **calm elevation** — consistent
shell + headers + the document motif as tasteful accents (NOT heavy admit-card
framing). Admin panel out of scope. User picked "subtle register accents."

**Design direction (confirmed):** app = "your study desk" (your own working papers,
vs the public site's presented documents). Signature = the `NotchCard` notch on a
faint register ruling. Coral used once/twice per screen; status via amber/green;
Manrope + `tabular-nums` for numbers; mono eyebrows/serials; serif reserved for the
dashboard welcome only.

**Done (committed, on `main`, deployed):**
- **Phase A — shell + primitive:** sidebar + topbar now use the shared `.glass`
  utility + `.safe-top` (matches the public `SiteHeader`). New
  `components/layout/page-header.tsx` (mono eyebrow + title + subtitle + action).
- **Phase B (partial) — `PageHeader` adopted on 9 pages:** dashboard, subjects,
  notes, files, tasks, attendance, community, settings, ai. Eyebrows are
  subject-world labels (Library, Notebook, Locker, Planner, Register, Commons,
  Account, Study tools, Overview). Mono/`tabular-nums` on note + file meta.

**NOT done yet (resume here):**
- Detail/editor pages still on ad-hoc headers: `subjects/[id]`, `notes/[id]`
  (editor), `ai/chat`, `ai/flashcards/[id]`, `ai/quiz/[id]`.
- Deeper "subtle register accents": reference tags on cards (e.g. a subject card
  reading `CS-201 · 42 notes · 78%`), faint ruled dividers between sections.
- **No visual verification yet.** The user is **not signed in** in the connected
  Chrome, so none of the app pages have been screenshotted — Phase A + B were
  build-verified only. Next session: have the user sign in at vespor.app (admin
  `devc.nisham@gmail.com` → reaches `/dashboard`), then screenshot each page in
  light + dark + 375px mobile via `mcp__claude-in-chrome__*` and refine.

## Open / next steps

1. **Finish the app redesign** — see the "App (dashboard) redesign" section above
   (detail/editor pages + card reference tags + visual verification once signed in).
2. **Rotate the dev Clerk secret key** (was pasted in chat) — user is deferring this
   until the site work wraps. It's a Clerk-dashboard action (roll `sk_test`), then
   update `CLERK_SECRET_KEY` in Vercel (Production) + local `.env.local`.
3. **Correct `docs/CLERK_PRODUCTION_SETUP.md`** — a correction banner was added, but
   the body still states the wrong premise (dev instance can't serve the custom
   domain). The real issue was CSP; production Clerk is a Beta nice-to-have, not the
   fix. Rewrite the body when convenient.
4. ~~Merge PR #144~~ **DONE** — merged/fast-forwarded to `main`; `main` == prod.

## Verified in a real browser this session

Sign-in widget mounts + Google logo loads; theme toggle flips light↔dark;
flashcard demo flips Q↔A; mobile hamburger opens; no horizontal scroll at 375px;
glass header `backdrop-filter` present; `next build` green (52/52).
