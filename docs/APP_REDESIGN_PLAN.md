# Plan — Elevate the authenticated app (dashboard) to match the redesigned public site

> **⚠️ Design language superseded:** The design system described here ("calm elevation" on July 14) was replaced by "Warm Paper" (July 15), which was then replaced by "Ember" (July 16, current). See [HANDOFF.md](../../HANDOFF.md) for the final settled direction.

## Context

This session redesigned Vespor's **public site** into a cohesive "academic
document" language: an admit-card auth flow, a shared iOS-style **glass**
`SiteHeader`/`SiteFooter`, a working light/dark toggle, a deeper `--primary`
(`14 68% 46%`), the document motif (perforation, mono serials, notch), plus
new `/features` (live demos), `/news`, `/privacy`, `/terms`. That work is merged
to `main` (`d7da498`) and live.

The **authenticated app** (14 student pages) was unified on a design-system
foundation in a prior pass (`NotchCard`, `StatCard`, `StatProgress`,
`EmptyState`, glass sidebar/topbar), but:
- it **predates** the new public-site language (shell uses one-off
  `bg-surface/70 backdrop-blur-xl`, not the shared `.glass` utility; no notch-mark
  safe-area handling);
- design-system usage is **uneven** — `dashboard` uses the full kit, while
  `subjects`/`tasks`/`notes/[id]` are barer;
- **page headers are ad-hoc** — some `font-serif-accent italic` (dashboard),
  some `font-display font-extrabold` (subjects), no shared component.

**Goal:** bring the 14 student app pages to the same product-grade, cohesive bar
as the public site, with **calm elevation** (clean for daily use — tasteful
document-motif accents, not heavy admit-card framing on every screen). Admin
panel (3 pages) is **out of scope** this pass.

## Design direction (calm elevation)

- **Shell**: replace the sidebar/topbar's one-off translucency with the shared
  `.glass` utility (globals.css) so the app chrome matches the marketing header;
  add `.safe-top` to the topbar for the notch. Keep the existing desktop rail +
  mobile sheet behaviour.
- **Shared `PageHeader`** (new): a mono eyebrow (optional) + `font-display` title
  (with optional `font-serif-accent` accent word) + subtitle + right-aligned
  action slot. Replaces the ad-hoc per-page headers so every screen opens the
  same way.
- **Content**: `NotchCard` as the default content card; `.perforation` dividers
  and mono/`tabular-nums` labels as light accents; `EmptyState` + `Skeleton`
  loading everywhere. Reserve boldness for one signature per page (e.g. the
  attendance bunk ring) — everything else stays quiet.
- **Tokens already handle** the darker orange + light/dark; the theme toggle
  already lives in the topbar. Verify both render per page.
- **Mobile**: `overflow-x: clip` (already global) + safe areas + adequate touch
  targets; confirm the sheet sidebar + hamburger on each page.

## Reuse (do not reinvent)

`components/ui/notch-card.tsx`, `components/shared/{stat-card,stat-progress,empty-state}.tsx`,
`components/layout/{sidebar,sidebar-nav,topbar,theme-toggle,user-menu}.tsx`,
and the globals utilities `.glass`, `.safe-top`, `.perforation`,
`.font-serif-accent`, `.torn-edge-surface`, `.vespor-notch`.

## Execution — a visual, page-by-page loop (user signed in)

**Prerequisite:** the user signs in at `vespor.app/sign-in` in the connected
Chrome (admin `devc.nisham@gmail.com` → reaches `/dashboard`), so each page can
be verified with real screenshots in light + dark + mobile. Iterate against
prod: edit code → `next build` → `vercel deploy --prod` → screenshot in the
signed-in session.

**Phase A — shell + shared primitive (once):**
1. Swap sidebar/topbar translucency to `.glass` + `.safe-top` (`components/layout/sidebar.tsx`, `topbar.tsx`).
2. Add `components/layout/page-header.tsx` and adopt it on `dashboard` + `subjects` as the reference; verify light/dark/mobile.

**Phase B — page-by-page (view → elevate → verify → deploy), grouped:**
1. Core: `dashboard`, `subjects`, `notes` (+ `notes/[id]` editor), `files`, `tasks`.
2. `attendance` (bunk calculator — the flagship; keep its big ring the signature).
3. AI suite: `ai`, `ai/chat`, `ai/flashcards/[id]`, `ai/quiz/[id]`.
4. `community`, `settings`.

Per page: adopt `PageHeader`; ensure `NotchCard`/`EmptyState`/`Skeleton`
consistency; add light document-motif accents where a page is bare; confirm
light + dark + mobile.

## Verification

- **Visual (primary):** with the user signed in, screenshot every changed page in
  the real Chrome (`mcp__claude-in-chrome__*`, which runs JS — the in-app preview
  pane does NOT execute page JS, so it can't verify these auth pages). Check
  light, dark, and 375px mobile.
- **Static:** `tsc --noEmit`, `next lint`, `next build` green (56 routes) after
  each batch.
- **Deploy:** `vercel deploy --prod` per batch (GitHub auto-deploy is broken).
- **Done when:** all 14 student pages open with a consistent header + glass
  shell, read cleanly in light/dark, work at mobile width, and use the shared
  document-motif primitives consistently — without feeling heavy.

## Out of scope

Admin panel (`admin/(panel)/*`), any backend/API/data changes, and the Clerk
secret rotation (user's Clerk-dashboard action, deferred).
