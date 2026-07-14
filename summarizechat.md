# Session summary — Clerk auth fix + public-site redesign (2026-07-14)

> For the next session: this file captures what happened in the
> `claude/clerk-auth-ui-redesign-3736d9` session end to end, so you can pick up
> without re-deriving context. Branch: **`claude/clerk-auth-ui-redesign-3736d9`**,
> PR: **[#144](https://github.com/gaphatch-com/vespor.app/pull/144)** (open, CI green
> except the CodeQL/GHAS check which is a plan limitation, not code).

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

## Open / next steps

1. **Merge PR #144** → `main` (keeps main == prod, lands CI fixes).
2. **Rotate the dev Clerk secret key** (was pasted in chat).
3. **Correct `docs/CLERK_PRODUCTION_SETUP.md`** — its premise (dev instance can't
   serve the custom domain) is wrong; the real issue was CSP. Production Clerk is
   still a nice-to-have for Beta (no "Development mode" badge, higher limits) but
   is NOT required for sign-in to work.
4. Optional: carry the glass header + theme toggle into the authenticated
   **dashboard** shell; the 16 dashboard/admin pages were untouched this session
   (recently redesigned in `8835a4a`, and need a signed-in session to verify).

## Verified in a real browser this session

Sign-in widget mounts + Google logo loads; theme toggle flips light↔dark;
flashcard demo flips Q↔A; mobile hamburger opens; no horizontal scroll at 375px;
glass header `backdrop-filter` present; `next build` green (52/52).
