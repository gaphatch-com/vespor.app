# Rebuild 10 — Settings & Library (`/settings`, `/community`)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Contracts mapping:** this plan file is the Settings and Community/Library half of "**Plan 06 — Onboarding, Settings & Library**" in `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (§10.6). It is numbered 10 to avoid renumbering the existing corpus. Contracts is binding law.
>
> **Why this plan exists:** `06-onboarding.md` narrows its own ownership to "`src/app/(onboarding)/` and `src/components/onboarding/`" (its Global Constraints, ownership bullet), leaving the Settings and Community halves that contracts §10.6 assigned to it unowned. Library is one of the five primary destinations `nav.ts` ships in Plan 01, so without this plan it would appear in the rail and bottom bar as the only never-rebuilt surface in the app.

> **Branch point:** branches from merged Plan 01 (Foundations & Shell). Assumes Plan 01 landed: hooks return `{ data, degraded }`, `PageHeader` v2 exists, `components/shared/async-states.tsx` exists, `lib/motion.ts` exists, the radius scale is re-tokened (`rounded-xl` = 1rem), `.cr-boot` is **deleted** from `globals.css`, and `components/shared/stat-card.tsx` is deleted.

**Goal:** Rebuild the two remaining student surfaces to the new vocabulary, and close three entitlement/error bugs that currently make service failures look like facts about the student's account.

**Architecture:** Both pages are already reasonably structured — `/settings` is four `Tabs` panels over existing sub-components, `/community` is a filter bar over a list. So this is conversion, not redesign: four-state rendering, `PageHeader` v2, URL-backed tab state on Settings, and token/radius compliance. The one structural change is on Settings, where tab state moves from `defaultValue="profile"` into `?tab=`, so a link can land on Integrations — which matters because that is where the Telegram/WhatsApp linking flows live and support conversations need to point at them.

**Tech stack:** Next.js 14 App Router (client components under `(dashboard)`, `force-dynamic` — `useSearchParams` needs no Suspense wrapper there) · TanStack Query v5 in the post-Plan-01 degraded shape · shadcn/ui (`Tabs`, `Select`, `Input`, `Badge`, `Avatar`, `Button`) · Tailwind 3.4 semantic tokens · `next-themes`.

## Global constraints (binding)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- **shadcn pinned to v2.** This plan adds no new primitives.
- **No URL renames.** `/settings` and `/community` keep their URLs. **The Library rename is nav-only** (contracts §10.6) — the page may be titled Library, the route stays `/community`. New state is query params only (`?tab=`).
- **No API route, Prisma model, or migration change.** `PATCH /api/user/me` (stream), `POST /api/community` (upload), `/api/universities`, and the digest-prefs endpoints are all consumed as they are.
- **Hooks are frozen (contracts §10.8):** `src/hooks/*` is Plan 01's. Consume `{ data, degraded }`; never edit.
- **`components/shared/stream-picker.tsx` is NOT ours.** It has three consumers — Settings (this plan), `/community`'s stream filter (this plan), and onboarding's stream step (**Plan 06**). Import `STREAMS`/`StreamPicker`/`StreamValue`; do not edit the file. If it needs a change, record it in `docs/project-space/rebuild-cross-plan-notes.md`.
- **`COMMERCE` is reserved/deferred.** The existing `SELECTABLE_STREAMS` guard in `community/page.tsx:47-49` exists so a disabled stream can never become the controlled `<Select>`'s value (which would leave it with no matching option). **Preserve that guard exactly** — do not "simplify" it by mapping all of `STREAMS`.
- **Guarded-services convention:** the app builds and runs with zero keys. The `hasClerk` guard in `settings/page.tsx:40` exists because `SignOutButton` needs `ClerkProvider`, which `providers.tsx` only mounts once keys exist. **Keep it.**
- **Reduced-motion bar:** any framer usage goes through `useReducedMotion()` + `motionSafe()` from `@/lib/motion`. No new `@keyframes`. No `v2-*`/`vespor-*`/`cr-boot`/`register-*` classes.
- **DEC-027:** never white text on the v2 orange.
- **One card voice:** `.panel` (via the existing `Panel` component) or `<Card>`; never hand-rolled `border bg-card shadow`. **Radius:** cards `rounded-xl` (1rem), inner tiles/controls `rounded-lg`/`rounded-md`. `rounded-2xl`/`rounded-3xl` are review-blocking.
- **Four-state rendering:** `PageSkeleton` → `ErrorCard` (on `isError || degraded`) → `EmptyState` (with a real `action`) → content, in that order — **with the `useUser` exception below.**
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **No test suite exists** — the manual checks below are the functional bar.
- **NEVER `git add -A`** — parallel sessions share this working tree. Stage named files only.
- **Deletion law:** `grep -rn` before every delete; a consumer outside this plan's file list means do not delete — record it instead.

### The `useUser().degraded` trap — read this before writing either page

Contracts §3.5 is explicit: `use-user.ts` returns `{ data: null, degraded: true }` on 401/404/503, and **"only shell-level gates may interpret `useUser().degraded`"**, because a signed-out visitor is not an error.

Both pages in this plan call `useUser()`. **Neither may render `ErrorCard` on `useUser().degraded`** — doing so would show "Couldn't load this" to anyone whose session simply lapsed, instead of letting the shell redirect them to sign-in. Treat `user === null` as "no user yet" and render the neutral/skeleton path. Apply the four-state rule to `useFiles`, `useCommunity`, and the other data hooks on these pages; exempt `useUser` from it explicitly and leave a comment saying why, so the next person doesn't "fix" it.

## Files owned by this plan

**Modify:** `frontend/src/app/(dashboard)/settings/page.tsx` (300 lines) · `frontend/src/app/(dashboard)/community/page.tsx` (326 lines) · `frontend/src/components/settings/digest-prefs.tsx`

**Modify, subject to a grep gate (Task 2):** `frontend/src/components/shared/plan-actions.tsx`, `telegram-link.tsx`, `whatsapp-link.tsx`, `stat-progress.tsx` — Settings is believed to be their only consumer. **Grep first.** If another surface consumes one, restyle it anyway (it is not in another plan's ownership list) but note the second consumer so that plan's author can re-verify.

**Resolve (Task 4):** `frontend/src/components/library/library-item-row.tsx`, `library-item-dialog.tsx` · `frontend/src/components/community/` (empty `.gitkeep` stub)

**Explicitly NOT ours — do not open:**

- `frontend/src/app/(onboarding)/`, `frontend/src/components/onboarding/` → **Plan 06**.
- `frontend/src/components/shared/stream-picker.tsx` → shared with Plan 06, read-only here.
- `frontend/src/hooks/*` → Plan 01, read-only.
- `frontend/src/components/control/panel.tsx`, `status-lamp.tsx` → Plan 01's `components/` territory by §10.8's `components/layout/*` rule does **not** cover `components/control/`; these are unassigned. Use them as-is and do not restyle — `Panel` is the `.panel` wrapper the whole app shares, and changing it here would reach every surface.
- `frontend/src/components/shared/empty-state.tsx`, `confirm-dialog.tsx` → frozen.

## Cross-plan obligations

| Obligation | Direction |
| --- | --- |
| Settings reachable from `UserMenu` | **We consume** — Plan 01 keeps `user-menu.tsx` frozen precisely so its Settings link survives after Settings leaves primary nav. Verify the link works; if it is missing, that is a Plan 01 defect — record it, do not add nav here. |
| `?tab=` deep links into Settings | **We provide** — no current consumer, but support docs and future in-app links depend on it. |
| Library page titled "Library" while the route stays `/community` | **We provide** (contracts §10.6) |
| `STREAMS` / `StreamValue` shape unchanged | We consume (Plan 06 co-owns the file) |

---

## Task 1: Rebuild `/settings` — `PageHeader` v2, `?tab=`, four states

**Files:**

- Modify: `frontend/src/app/(dashboard)/settings/page.tsx`

**Current state:** a hand-rolled `<h1>` header block (lines 94-108) with a `StatusLamp` beside it, then a 4-tab `Tabs` with `defaultValue="profile"` (line 110) and uncontrolled state. `useUser()` gives `isLoading` (line 60); `useFiles()` is destructured for `data` only (line 61) with **no loading or error handling at all**.

**Steps:**

- [ ] **Remove `cr-boot`** from the header block's `className` (line 94). Plan 01 deletes that class.
- [ ] Replace the hand-rolled `<h1>`/`<p>` header with `PageHeader` v2: `eyebrow="Account"`, `title="Settings"`, one `accent` word, the existing subtitle, and `actions={<StatusLamp … />}` carrying the plan lamp that currently sits in the header's right side. Note the current `<h1>` is `font-bold`; `PageHeader` v2 is `font-semibold` — that is the intended house style, not a regression.
- [ ] **Move tab state into the URL.** Read `?tab=` with `useSearchParams()`, drive `<Tabs value={...} onValueChange={...}>` (controlled, not `defaultValue`), and push the new value with `router.replace()` so tab switching does not stack history entries. Validate the param against the four known tab values and fall back to `"profile"` on anything unrecognized — never pass an unknown value to a controlled `Tabs`, which would leave every panel closed.
- [ ] Tab values stay `profile` / `plan` / `preferences` / `integrations`.
- [ ] Convert `useUser()` to the degraded shape but **exempt it from the four-state rule** per the trap section above: keep the existing skeleton-on-loading treatment inside the Profile panel, treat `user === null` as "not loaded", and add a comment explaining that `useUser().degraded` is deliberately not rendered as an error here.
- [ ] **Give the Storage panel real states.** `useFiles()` currently has none, so a failed fetch silently renders `0 B / 1 GB`. Convert it: `PageSkeleton rows={1}` (or a small inline skeleton) while pending, `ErrorCard` on `isError || degraded`, and content otherwise.
- [ ] **Fix the storage-limit fallback.** Line 88 hardcodes `limit = filesData?.limit ?? 1_073_741_824` (1 GB), so when the hook degrades, a **Pro** user is told their ceiling is 1 GB — a wrong statement about what they paid for. When `filesData` is absent, render the error card instead of any number; do not substitute a default limit.
- [ ] Keep `isPro` derived as it is (`String(user?.plan).toUpperCase() === "PRO"` is safe — `String(undefined)` is `"UNDEFINED"`, which never equals `"PRO"`).
- [ ] Keep the `hasClerk` guard and both sign-out branches exactly as they are.
- [ ] Keep the `changeStream` flow verbatim — the `PATCH /api/user/me` call, the `["user", "me"]` invalidation, the guard against re-selecting the current stream, and both toasts. It is correct; do not refactor it into a hook (that would mean touching `src/hooks/`, which is Plan 01's).
- [ ] Apply the radius rule to anything touched. `Panel` supplies the card voice — do not wrap panels in additional bordered divs.
- [ ] Keep `.pressable` on the buttons that have it (it is a kept utility per contracts §5.6).

**Verification:**

- [ ] `/settings` renders all four tabs; the plan lamp sits in the header's action slot.
- [ ] `/settings?tab=integrations` lands directly on Integrations.
- [ ] `/settings?tab=nonsense` lands on Profile rather than rendering an empty shell.
- [ ] Switching tabs updates the URL and does **not** add history entries (Back leaves the page rather than cycling tabs).
- [ ] Simulating a 503 from `/api/files` shows an error card in the Storage panel — **not** `0 B / 1 GB`, and **not** a 1 GB limit for a Pro account.
- [ ] Signing out mid-session does **not** paint an error card over Settings.
- [ ] Changing the stream still toasts and persists.
- [ ] Theme buttons still switch theme and the active one is visibly selected.
- [ ] `grep -n "cr-boot\|defaultValue" frontend/src/app/\(dashboard\)/settings/page.tsx` returns nothing.

---

## Task 2: Settings sub-components

**Files:**

- Modify: `frontend/src/components/settings/digest-prefs.tsx`
- Modify (grep-gated): `frontend/src/components/shared/plan-actions.tsx`, `telegram-link.tsx`, `whatsapp-link.tsx`, `stat-progress.tsx`

**Steps:**

- [ ] `grep -rn "PlanActions\|TelegramLink\|WhatsAppLink\|StatProgress" frontend/src` and record every consumer before editing. Restyle regardless (none is in another plan's ownership list), but note any second consumer.
- [ ] Apply to each file: radius rewrite, `.panel`/`Panel` card voice, semantic tokens only, no `v2-*`/`vespor-*`/`cr-boot` classes, framer only via `@/lib/motion` with `motionSafe()`.
- [ ] `digest-prefs.tsx`: convert its hooks to the degraded shape and give it four states. It reads `useNotificationPrefs` (and possibly `useDigest`), both of which Plan 01 converted.
- [ ] **Digest honesty:** the digest cron is currently scheduled **daily** on Vercel Hobby (`30 1 * * *` = 07:00 IST), not hourly as DEC-035 specifies, because the Hobby plan refuses sub-daily crons. If this component lets a student pick an arbitrary `digestTime` hour, the UI is promising delivery the infrastructure cannot make. **Do not silently drop the picker.** Either surface a short note that briefings currently send once each morning, or leave the control and record the mismatch in `docs/project-space/rebuild-cross-plan-notes.md` for a founder decision. Do not change the cron schedule from this plan — `vercel.json` is not in any plan's ownership.
- [ ] `whatsapp-link.tsx`: keep the Pro gate. WhatsApp is Pro-only per `lib/plan-gate.ts`; the free-plan copy in `settings/page.tsx:290-294` already says so and points at Telegram as the included alternative. Preserve that framing.
- [ ] `stat-progress.tsx`: it takes a `color` prop currently receiving token strings (`hsl(var(--destructive))`). Keep that contract; do not switch it to a Tailwind class prop, which would break the computed-class rule.

**Verification:**

- [ ] `grep -rn "rounded-2xl\|rounded-3xl\|cr-boot\|v2-\|vespor-" frontend/src/components/settings frontend/src/components/shared/plan-actions.tsx frontend/src/components/shared/telegram-link.tsx frontend/src/components/shared/whatsapp-link.tsx frontend/src/components/shared/stat-progress.tsx` returns nothing.
- [ ] Telegram link/unlink still issues and accepts a one-time code.
- [ ] WhatsApp shows the Pro gate on a Free account and the link flow on Pro.
- [ ] Digest prefs save and reflect on reload.
- [ ] The storage meter still turns `destructive` above 90%.

---

## Task 3: Rebuild `/community` as Library — four states, entitlement-safe

**Files:**

- Modify: `frontend/src/app/(dashboard)/community/page.tsx`

**Current state:** `cr-boot` (line 120), `PageHeader` with v1 props (122-142), `useCommunity()` giving `isLoading` only (line 74) with **no error state**, an inline `useQuery` for universities that swallows failure (79-86), a hand-rolled skeleton (262-267), hand-rolled list rows (269-310), and a hand-rolled empty state (312-321).

**Steps:**

- [ ] **Remove `cr-boot`** (line 120).
- [ ] Migrate `PageHeader` to v2: `title="Library"` (the nav-only rename — the route stays `/community`), `eyebrow`, one `accent`, the existing subtitle, and `action` → **`actions`** carrying the current conditional Share button / Pro lamp.
- [ ] Convert `useCommunity()` to the degraded shape and add the **missing error state**: `PageSkeleton` → `ErrorCard onRetry` on `isError || degraded` → `EmptyState` → list.
- [ ] **Fix the entitlement bug.** `canUpload = data?.canUpload ?? false` (line 93) means a 503 makes a paying Pro user see "Uploading is Pro". Entitlement must never be inferred from a failed request. When the hook is pending or degraded, render **neither** the Share button nor the "Uploading is Pro" lamp — show nothing in the action slot until the real answer arrives.
- [ ] Same fix in the empty state's copy: it appends "Uploading is a Student Pro feature." based on the same `canUpload` (line 319). Only append that sentence when `canUpload` is a **known** `false`, not an unknown one.
- [ ] Replace the hand-rolled skeleton with `PageSkeleton`, and the hand-rolled empty state with `EmptyState` — `icon={BookMarked}`, existing title/description, and a real `action` (open the file picker when `canUpload`, otherwise omit `action` rather than offering a CTA the student cannot use).
- [ ] Keep the inline `useQuery(["universities"])` as-is rather than inventing a hook — `src/hooks/` is Plan 01's and adding a file there is out of scope. Its silent `[]` fallback is acceptable **because** "All universities" is always present as an option, so a failed list degrades to an unfiltered view rather than a broken one. Add a comment saying that, so it does not read as an oversight.
- [ ] **Preserve the `SELECTABLE_STREAMS` guard and the `defaultStream` logic verbatim** (lines 44-72). It encodes two real rules: a reserved stream like `COMMERCE` must never become the `<Select>`'s value, and `OTHER`/unset users default to "All streams" because their content is not concentrated in one stream. Both are easy to break by "simplifying".
- [ ] Improve the search: it currently requires pressing Enter (`onSubmit` → `setQ`). Debounce `search` into `q` at ~300ms so results update as you type, and **keep the form's `onSubmit`** so Enter still works and the mobile keyboard's Go key does the right thing. Guard the debounce against firing on mount.
- [ ] Extract the list row into a component **only if** Task 4 resolves in favor of reusing `library-item-row.tsx`. Otherwise leave the rows inline — an extraction with one call site is churn.
- [ ] Keep the upload composer flow (`pendingFile` → title → `submitUpload`) and its toasts. Keep the `e.target.value = ""` reset on the file input (that is what lets the same file be re-picked after a cancel).
- [ ] Apply the radius rule. Note the row icon uses bare `rounded` (line 275) — move it to `rounded-md`.
- [ ] Verified stream badges and the `BadgeCheck` verified marker stay; they carry real meaning.

**Verification:**

- [ ] `/community` renders as "Library" in the header while the URL stays `/community`.
- [ ] Simulating a 503 from the community endpoint shows `ErrorCard` with a working Retry — **not** an empty state, and **not** "Uploading is Pro".
- [ ] On a Pro account with a healthy endpoint, the Share button appears; on Free, the Pro lamp appears.
- [ ] While the request is in flight, the action slot shows neither.
- [ ] Typing in search updates results without pressing Enter; pressing Enter still works.
- [ ] The stream filter defaults to the user's own stream for ENGINEERING/MEDICAL, and to "All streams" for OTHER/unset.
- [ ] A `COMMERCE` profile does not break the stream `<Select>` — it falls back to "All streams".
- [ ] Upload of a file still works end to end and the list refreshes.
- [ ] `grep -n "cr-boot" frontend/src/app/\(dashboard\)/community/page.tsx` returns nothing.

---

## Task 4: Resolve the orphaned `components/library/` pair and the empty `components/community/` stub

**Files:**

- Resolve: `frontend/src/components/library/library-item-row.tsx`, `library-item-dialog.tsx`
- Resolve: `frontend/src/components/community/` (contains only `.gitkeep`)

**The finding:** `components/library/` holds `library-item-row.tsx` and `library-item-dialog.tsx`, but `community/page.tsx` **does not import either** — it hand-rolls its list rows inline (lines 269-310). Meanwhile `components/community/`, the directory contracts §10.6 names, is an empty stub. So there are two component files that may be dead and one directory that exists only as a placeholder.

**Steps:**

- [ ] `grep -rn "library-item-row\|library-item-dialog\|LibraryItemRow\|LibraryItemDialog" frontend/src`.
- [ ] **Zero consumers** → these are dead code. Choose one, and record which in `docs/project-space/rebuild-cross-plan-notes.md`:
  - **Preferred:** read them first. If `library-item-row.tsx` is a better row than the inline markup, use it in Task 3 and keep it — a rebuild should not throw away a finished component to re-hand-roll it.
  - Otherwise delete both, then `npm run build` to confirm.
- [ ] **Any consumer outside this plan's files** → do not delete; record it.
- [ ] Decide `components/community/`: if Task 3 extracts any component, put it there (matching the name contracts uses) and drop the `.gitkeep`. If nothing is extracted, leave the stub alone — an empty tracked directory is harmless, and deleting it for tidiness risks a merge conflict with Plan 06, which contracts also pointed at that path.
- [ ] Do not create both `components/library/` and `components/community/` as live directories. One home for Library components, whichever you pick, and it is written down.

**Verification:**

- [ ] Either the files are in use, or they are gone and the build is clean, or the blocker is recorded. No unrecorded deferral.
- [ ] Exactly one of `components/library/` and `components/community/` holds live components.

---

## Task 5: Final gate

**Steps:**

- [ ] `npm run lint` clean.
- [ ] `npx tsc --noEmit` from `frontend/` clean.
- [ ] `npm run build` clean.
- [ ] Walk the dev server signed in: `/settings` (all four tabs, plus `?tab=integrations`), `/community`.
- [ ] Confirm the Library destination lights in the rail and bottom bar on `/community` — `nav.ts` maps Library's `href` to `/community`, so `activePrimary("/community")` must resolve to Library.
- [ ] Confirm Settings is reachable from `UserMenu` now that it is out of the rail.
- [ ] Toggle light/dark on both pages — no raw-color regressions.
- [ ] Toggle OS reduce-motion — no animation on either page.
- [ ] Resize to mobile — the Settings tab strip stays usable (it uses `sr-only sm:not-sr-only` labels, so icons carry it on small screens; confirm each trigger still has an accessible name), and the Library filter bar wraps rather than overflowing.
- [ ] Verify no horizontal scroll on either page at 360px width.
- [ ] Record in `docs/project-space/rebuild-cross-plan-notes.md`: the `components/library/` decision, any second consumer found in Task 2's grep, the digest daily-vs-hourly mismatch, and the fact that `?tab=` deep links now exist.
- [ ] Stage **named files only** and commit.

---

## Bugs this plan fixes (worth knowing independently of the redesign — all three are live today)

1. **`/community` misreports entitlement on failure.** `canUpload = data?.canUpload ?? false` turns any 503 into "Uploading is Pro" for a paying Pro user.
2. **`/settings` misreports a Pro user's storage ceiling on failure.** `limit ?? 1_073_741_824` substitutes the Free 1 GB cap whenever the files hook degrades.
3. **`/settings` Storage panel has no loading or error state at all**, so a failed fetch renders a confident, wrong `0 B / 1 GB`.

Each is the same root cause the `degraded` contract exists to fix: a swallowed 401/404/503 being rendered as a fact about the student's account rather than as a failure to load.
