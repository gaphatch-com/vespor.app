# Area — Frontend

Next.js 14 App Router (`frontend/src/app`), shadcn/ui + Tailwind 3.4, Zustand + TanStack Query, TipTap.

_Last updated: 2026-07-14._

---

## Built (current state)

- **Route groups:** `(auth)` sign-in/up · `(onboarding)` wizard · `(dashboard)` app shell (dashboard, subjects, notes, files, tasks, attendance, ai, community, settings) · `admin/(panel)` founder dashboard.
- **App shell:** `components/layout/` — providers (Clerk-guarded · Query · Theme · Toaster), Sidebar, TopBar.
- **Onboarding wizard** (`components/onboarding/onboarding-wizard.tsx`): now **5 steps** (mode → stream → college → branch → year).
- **Shared components:** `components/shared/stream-picker.tsx`, `plan-actions`, `whatsapp-link`; `components/admin/admin-sidebar.tsx`.
- **Hooks:** `use-user`, `use-subjects`, `use-notes`, `use-files`, `use-community`, etc.
- Landing / pricing / contact / waitlist pages; MD3 design tokens (`globals.css`), Manrope + Inter fonts.

## Changed this cycle (Jul 3–4)

- Onboarding: added the **stream step** (step 2 of 5) with stream-aware branch chips (#38).
- Settings: added a **Stream card** wired to `PATCH /api/user/me` (#38).
- Community page: **stream filter dropdown** (defaults to the user's own stream) + per-row **stream badge** (#36); fixed the COMMERCE `<select>` fallback (#40, BUG-002).
- Admin: `(panel)/layout.tsx` now Clerk-gated (signed-out → sign-in; non-admin → "Not authorized"); sidebar sign-out via Clerk `<SignOutButton>` (#39).
- `use-user` / `use-community`: `stream` added to types + query keys.

## Changed Jul 14 — waitlist redesign final phase + college picker

- **Waitlist page animation orchestration** (`0477000`): full animation layer (staggered page load, split-flap departure-board digit reveal, tear/drop transition at issue moment, micro-interactions on stream picker + inputs). Ambient counter-notice ticker + window glow. All animations gated by `prefers-reduced-motion`.
- **Searchable college dropdown** (`4734916`): replaced free-text college field with `ComboBox` picker backed by `/api/universities` (same pattern as onboarding). Shows top matches on focus, filters as you type, falls back to free text if offline.
- **Logo & LogoMark redesign** (`9232281`): ticket-stub tile design with punch-notch + pen-stroke V, replaces placeholder "V" across dashboard, sidebar, navbar, topbar, email headers (~11 files).
- **Clerk auth pages themeing** (`f99d646`): new CSS-variable-backed Clerk appearance config in `lib/clerk-appearance.ts`, auto-adapts to light/dark theme. Sign-in/sign-up wrappers styled as admit cards.
- **Auth layout fixes** (`e07ff19`, `35838d3`): Clerk `<SignIn>` card overflow fixed (widened to `max-w-md`, card appearance as CSS object for Clerk CSS-in-JS specificity), aurora background revealed, `FloatingParticles` component (12 ink/paper specks drifting upward), card hover glow (primary→secondary→tertiary gradient), reduced-motion support.
- **Favicon regeneration** (`c0e504d`): old/corrupted `favicon.ico` replaced with fresh render from `icon.svg` via sharp (16×16 + 32×32), added `icon.svg` to `src/app/` for modern SVG favicons, explicit `icons` metadata in layout.

## Changed Jul 9 — perf pass (`6d8ef9a`)

- New **`useAttendanceSummary()`** hook (`hooks/use-attendance.ts`) — calls the new batch `GET /api/attendance/summary` endpoint instead of one request per subject.
- `useSubjects`: `staleTime` reduced to 30s (matches the API's new `Cache-Control` header) + added a 5-min `gcTime` so switching tabs keeps data in memory instead of refetching.

## To-do

- ⬜ Production Clerk polish (once prod instance keys land).
- ⬜ Full authenticated E2E re-run on prod (AI now works).
- ⬜ Lighthouse ≥ 85 perf pass; cross-browser QA (Beta).
- 🔵 Later: Commerce stream UI (currently disabled/reserved).

## Watch-outs

- `SignOutButton` / Clerk components need `ClerkProvider` (mounted only when `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` exists) — keep guards (see BUG-012).
