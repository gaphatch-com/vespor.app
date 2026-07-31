# Rebuild 09 — Subjects List, Card & Dialog (the subject-color token migration)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Contracts mapping:** this plan file is the "**Plan 03 — Subjects**" of `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (§10.3), **minus the `/subjects/[id]` hub**, which `2026-07-29-rebuild-04-subjects-life.md` already owns. It is numbered 09 to avoid renumbering the existing corpus. Contracts is binding law.
>
> **Why this plan exists:** `04-subjects-life.md` explicitly disclaims this slice — "**Not this plan's:** `app/(dashboard)/subjects/page.tsx` (list) and `components/subjects/subject-dialog.tsx` / `subject-card.tsx` — the sibling subjects-list plan converts the dialog to token keys" (`04`, ownership notes). That sibling plan was never written. This is it. Without it, the six hardcoded subject hex never become tokens, and `subject-card.tsx` keeps rendering `subject.color` raw in an inline style — both review-blocking under contracts §5.3.

> **Branch point:** branches from merged Plan 01 (Foundations & Shell). Assumes Plan 01 landed: hooks return `{ data, degraded }`, `PageHeader` v2 exists, `components/shared/async-states.tsx` exists, `lib/subject-colors.ts` exists, `openNewSubject()` exists, the radius scale is re-tokened (`rounded-xl` = 1rem), and `.cr-boot` has been **deleted** from `globals.css`.

**Goal:** Complete the subject-color token migration at its source — the dialog that writes the value and the card that renders it — and rebuild `/subjects` to the four-state contract, closing a real data-integrity bug along the way: the list currently has **no error state**, so a failed fetch shows "Add your first subject" to a student who has twelve.

**Architecture:** Three files, one dependency chain. `subject-dialog.tsx` is the only place in the app that *writes* `Subject.color`, so it converts first — from the six-hex `COLORS` array to `SUBJECT_COLOR_KEYS`. `subject-card.tsx` is the only place in this plan's scope that *reads* it, so it converts second, and in doing so drops its `MasteryRing` import — making the ring deletable once Plan 02's usages are gone. `/subjects/page.tsx` then becomes a thin four-state shell. No API change and no DB migration: the subjects API validates `color` as `z.string().trim().max(30)`, so a token key like `"subject-3"` is storable as-is, and `subjectColorKey()` maps whatever legacy hex is already in the database at display time.

**Tech stack:** Next.js 14 App Router (client components under `(dashboard)`, `force-dynamic`) · TanStack Query v5 in the post-Plan-01 degraded shape · shadcn/ui (`Dialog`, `Button`, `Input`) · Tailwind 3.4 semantic tokens · `lib/subject-colors.ts` (Plan 01).

## Global constraints (binding)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- **shadcn pinned to v2.** This plan adds no new primitives.
- **No URL renames.** `/subjects` keeps its URL. No new routes.
- **No API route, Prisma model, or migration change.** Verified: `color` is `z.string().trim().max(30)` in `app/api/subjects/route.ts:46` and `[id]/route.ts:14`, so `"subject-1"` (9 chars) passes. **No DB rows are rewritten** — legacy hex stays in the database and maps display-side forever.
- **Hooks are frozen (contracts §10.8):** `src/hooks/use-subjects.ts` is Plan 01's. Consume `{ data, degraded }`; never edit it.
- **`lib/subject-colors.ts` is Plan 01's** — read-only. If it lacks something this plan needs, record the gap in `docs/project-space/rebuild-cross-plan-notes.md`; do not edit it.
- **Never render `subject.color` raw.** Every read goes through `subjectColorKey` / `subjectColorVar` / `SUBJECT_BG` / `SUBJECT_TEXT`. Tailwind's scanner cannot see computed class names, so **never** build `` `bg-${key}` `` — use the static class maps.
- **DEC-027:** never white text on the v2 orange. Subject chips are tint-background + same-color text (`hsl(var(--subject-N) / 0.15)` + `hsl(var(--subject-N))`), never white-on-color.
- **One card voice:** `.panel` or `<Card>`; never hand-rolled `border bg-card shadow`. **Radius:** cards `rounded-xl` (1rem), inner tiles/controls `rounded-lg`/`rounded-md`. `rounded-2xl`/`rounded-3xl` are review-blocking.
- **Flat hover is the convention.** `globals.css` states it explicitly on `.tilt-hover`: "Flat hover: a border-color shift only — no lift, no shadow, no tilt." Plan 01 deletes that class; rebuilt code must honor the rule it encoded.
- **Four-state rendering:** `PageSkeleton` → `ErrorCard` (on `isError || degraded`) → `EmptyState` (with a real `action`) → content, in that order. `empty-state.tsx` and `confirm-dialog.tsx` are frozen — import, never edit.
- **Reduced-motion bar:** any framer usage goes through `useReducedMotion()` + `motionSafe()` from `@/lib/motion`. No new `@keyframes`. No `v2-*`/`vespor-*`/`cr-boot`/`register-*` classes.
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **No test suite exists** — the manual checks below are the functional bar.
- **NEVER `git add -A`** — parallel sessions share this working tree. Stage named files only.
- **Deletion law:** `grep -rn` before every delete; a consumer outside this plan's file list means **do not delete** — record it instead.

## Files owned by this plan

**Modify:** `frontend/src/app/(dashboard)/subjects/page.tsx` (113 lines) · `frontend/src/components/subjects/subject-card.tsx` (72 lines) · `frontend/src/components/subjects/subject-dialog.tsx` (170 lines)

**Delete (grep-gated, Task 4):** `frontend/src/components/shared/mastery-ring.tsx`

**Explicitly NOT ours — do not open:**

- `frontend/src/app/(dashboard)/subjects/[id]/` and `frontend/src/components/subjects/marks-section.tsx`, `modules-section.tsx`, `cheat-sheet-section.tsx`, `resource-links-section.tsx` → **Plan 04** (`04-subjects-life.md`). The ownership line inside `components/subjects/` runs between the card/dialog (ours) and the hub's tab sections (theirs).
- `frontend/src/hooks/*`, `frontend/src/lib/subject-colors.ts` → Plan 01, read-only.
- `frontend/src/components/shared/empty-state.tsx`, `confirm-dialog.tsx` → frozen.

## Cross-plan obligations

| Obligation | Direction |
| --- | --- |
| `SubjectDialog` keeps `{open, onOpenChange, subject}` | **We preserve** — Plan 01's `GlobalActionsHost` mounts it with exactly these props (verified present at `subject-dialog.tsx:30-38`). Adding optional props is fine; renaming or removing these three breaks ⌘K "Add subject". |
| `openNewSubject()` as empty-state CTA | We consume (Plan 01 provides) |
| New writes store token keys; `subjectColorKey` maps legacy hex | **We provide** — Plan 04's Overview tab writes keys independently, and `subjectColorKey` reconciles whatever either surface stored. Neither plan needs the other to land first. |
| `mastery-ring.tsx` deletion after Plan 02's usages are gone | **We execute** (contracts §10.3), gated on Plan 02 |

---

## Task 1: `subject-dialog.tsx` — write token keys, not hex

**Files:**

- Modify: `frontend/src/components/subjects/subject-dialog.tsx`

**Current state:** a module-level `COLORS` array of six hex (lines 21-28), `useState` seeded `COLORS[0]` (line 46), reset from `subject?.color ?? COLORS[0]` (line 53), submitted raw as `color` (line 67), and rendered as swatch buttons with `style={{ backgroundColor: c }}` plus a raw-hex focus ring (lines 134-151).

**Steps:**

- [ ] Delete the `COLORS` array. Import `SUBJECT_COLOR_KEYS`, `SUBJECT_BG`, `subjectColorKey`, and `subjectColorVar` from `@/lib/subject-colors`.
- [ ] Seed state with `SUBJECT_COLOR_KEYS[0]` and type it `SubjectColorKey`, not `string` — the compiler should reject an arbitrary color from here on.
- [ ] Reset on open with **`subjectColorKey(subject?.color)`**, not `subject?.color ?? …`. This is the load-bearing line: an existing subject saved with `#3E8E68` must open with the green swatch pre-selected, and `subjectColorKey` is what makes that work. Seeding raw would leave no swatch selected and silently reset the student's color on save.
- [ ] Submit the key: `color` in the input payload is now `"subject-1"`…`"subject-6"`. Confirm the value is ≤30 chars (it is 9) so the existing Zod `.max(30)` accepts it with no API edit.
- [ ] Render swatches from `SUBJECT_COLOR_KEYS.map(...)`, using the **static class map** `SUBJECT_BG[key]` for the fill. Do not use `style={{ backgroundColor }}` and do not build a template-literal class — Tailwind cannot see either.
- [ ] Replace the raw-hex selection ring with tokens: `ring-2 ring-offset-2 ring-offset-card` plus a token ring color. Since ring color must vary per swatch, either add a `SUBJECT_RING` static map **locally in this file** (do not edit `lib/subject-colors.ts`, which is Plan 01's) or apply the ring via `style={{ boxShadow: \`0 0 0 2px hsl(var(--card)), 0 0 0 4px ${subjectColorVar(key)}\` }}` — `subjectColorVar` returns `hsl(var(--subject-N))`, so this stays inside the token system even though it is an inline style. Prefer the local static map.
- [ ] **Fix the accessible label.** It currently reads `aria-label={\`Choose color ${c}\`}` — announcing "Choose color #3E8E68" to a screen reader is useless. Give each key a human name: ember, amber, green, violet, rose, blue. Add a local `SUBJECT_COLOR_LABEL: Record<SubjectColorKey, string>` map for this.
- [ ] Mark the selected swatch with `aria-pressed` (these are `<button type="button">`, not radios) so selection is exposed, not just drawn.
- [ ] Keep `{open, onOpenChange, subject}` exactly as they are — Plan 01 mounts this dialog.
- [ ] Keep the `creditHours` field's behavior unchanged. **Do not add a warning about GPA:** `creditsSnapshot` is frozen at grade entry, so editing a subject's credits cannot rewrite a past GPA. There is nothing to warn about, and implying otherwise would be wrong.
- [ ] Apply the radius rule to any control classes touched.

**Verification:**

- [ ] Creating a subject stores `"subject-3"` (check the network payload, or Prisma Studio) — **not** a hex.
- [ ] Opening an **existing** subject that was saved with `#3E8E68` pre-selects the green swatch. Then saving it **without touching the color** persists `"subject-3"` — the migration happens naturally on next edit, with no backfill.
- [ ] Opening a subject with `color: null` pre-selects the first swatch and saves `"subject-1"`.
- [ ] All six swatches render with their real colors in both light and dark (the token pairs differ per mode).
- [ ] Screen reader announces "Choose green", not a hex string, and reports which swatch is pressed.
- [ ] Keyboard: swatches are tabbable and selectable with Space/Enter, with a visible focus ring distinct from the selection ring.

---

## Task 2: `subject-card.tsx` — token color, drop `MasteryRing`, flat hover

**Files:**

- Modify: `frontend/src/components/subjects/subject-card.tsx`

**Current state:** `const color = subject.color ?? "hsl(var(--primary))"` (line 18) feeds both `style={{ borderLeftColor: color }}` (line 24) and `<MasteryRing percent={mastery} color={color} size={40} />` (line 38). Hover is `hover:-translate-y-px hover:border-primary/30` (line 23).

**Steps:**

- [ ] Replace line 18 with `const color = subjectColorVar(subject.color)` from `@/lib/subject-colors`. This single change fixes the raw-color read **and** the `?? "hsl(var(--primary))"` fallback — `subjectColorKey` already defaults to `subject-1`, so the local fallback is dead and must go.
- [ ] Keep the left border as the subject's color signature: `style={{ borderLeftColor: color }}` now receives `hsl(var(--subject-N))`, which is inside the token system and theme-reactive. This is a legitimate inline style — a per-instance token reference Tailwind cannot express statically.
- [ ] **Remove the `MasteryRing` import and usage.** Contracts §10.3 marks that component for deletion, and this is its last consumer in this plan's scope.
- [ ] Replace the mastery signal with a compact, token-colored meter rather than deleting the information: a thin 2-3px bar (or a small numeric readout with `.readout`) filled to `subject.masteryScore` in the subject's color, with an accessible label (`role="meter"` semantics are poorly supported — use `role="progressbar"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax` and an `aria-label` naming the subject). **Never color-only** — the number or a text label must be present.
- [ ] Round with `Math.round(subject.masteryScore)` as today. If `masteryScore` can be `null`/`undefined` for a new subject, render no meter rather than a 0% one — a brand-new subject has no mastery, and showing 0% reads as failure. Check the `Subject` type in `use-subjects.ts` to confirm which it is before deciding.
- [ ] **Fix the hover to flat:** drop `hover:-translate-y-px`, keep a border-color shift only (`hover:border-primary/30` is already there and is exactly the sanctioned treatment). This aligns the card with the convention `globals.css` documents on `.tilt-hover`.
- [ ] Keep `transition-colors` (not `transition-all`) so only the color animates — `transition-all` on a card animates layout properties too and is a jank source.
- [ ] Keep the reveal-on-hover action buttons, but verify the keyboard path: `group-focus-within:opacity-100` must survive, and the buttons must be reachable by Tab with a visible focus ring. Note `sm:opacity-0` means they are **always visible below 640px** — correct, since touch has no hover. Leave that behavior.
- [ ] Card radius stays `rounded-xl` (now 1rem — the canonical card size).
- [ ] Keep the `Link` to `/subjects/${subject.id}` — Plan 04 builds that hub; the link is already correct.

**Verification:**

- [ ] A subject saved with a legacy hex renders the correct left-border color (proves `subjectColorVar` maps legacy values).
- [ ] A subject saved with a token key renders the same color.
- [ ] The color shifts appropriately between light and dark (the token pairs differ; a raw hex would not have).
- [ ] `grep -n "MasteryRing\|subject.color" frontend/src/components/subjects/subject-card.tsx` returns nothing.
- [ ] Hovering a card shifts only its border — no lift, no shadow, no movement.
- [ ] Tab reaches Edit and Delete on every card with a visible focus ring.
- [ ] Screen reader reports the mastery meter with the subject's name and a number.

---

## Task 3: `/subjects` — four states, PageHeader v2, error path

**Files:**

- Modify: `frontend/src/app/(dashboard)/subjects/page.tsx`

**Steps:**

- [ ] **Remove `cr-boot`** from the root `className` (line 55). Plan 01 deletes that class from `globals.css`; leaving it is dead code and review-blocking.
- [ ] Convert to the degraded shape: `const { data: subjects, isPending, isError, degraded, refetch } = useSubjects()`. Note `isLoading` → **`isPending`** (TanStack v5) and that `degraded` is new.
- [ ] **Add the missing error state.** On `isError || degraded`, render `<ErrorCard onRetry={() => void refetch()} />`. This is the real bug being fixed: today a 503 from `/api/subjects` falls through to the "Add your first subject" empty state, telling a student with twelve subjects that they have none — and worse, inviting them to re-create one. Every other correctness rule in this plan is cosmetic next to this.
- [ ] Enforce the four-state order: `isPending` → `isError || degraded` → empty → content. The current nesting is loading → content-length → empty; insert the error branch between the first two.
- [ ] Replace the hand-rolled skeleton (lines 71-76) with `PageSkeleton`. Do **not** rebuild a 6-card grid skeleton — contracts §4 is explicit that skeleton shapes are generic on purpose, because skeletons that mimic exact layouts rot as the layout changes.
- [ ] Replace the hand-rolled empty state (lines 89-103) with `EmptyState` — `icon={BookOpen}`, same title and description, `action` calling `openCreate()` (this page mounts `SubjectDialog`, so prefer the local opener over the global `openNewSubject()`). The existing markup is already a near-exact match for `EmptyState`'s `"ticket"` variant, so this is a swap, not a redesign.
- [ ] Migrate `PageHeader` to v2: `title` is now a plain `string`, `action` → **`actions`**, and add one `accent` word plus an `eyebrow`. Keep the count-aware subtitle, but note it currently branches on `subjects` being truthy — with the new shape, prefer branching on `subjects` being defined so the copy doesn't flicker between states.
- [ ] Keep `useConfirm()` for delete and its toast copy verbatim — `confirm-dialog.tsx` is frozen and the delete flow is not this plan's to redesign.
- [ ] Keep `SubjectDialog` mounted with `{open, onOpenChange, subject}`.
- [ ] Keep the responsive grid (`sm:grid-cols-2 lg:grid-cols-3`). Apply the radius rule to anything touched.

**Verification:**

- [ ] With subjects present, the grid renders as before.
- [ ] Simulating a 503 from `/api/subjects` shows `ErrorCard` with a working Retry — **not** an empty state. Verify by temporarily pointing the fetch at a failing URL, or by signing out mid-session.
- [ ] With zero subjects, the empty state shows and its CTA opens the dialog.
- [ ] Deleting a subject still asks for confirmation and toasts on success.
- [ ] `grep -n "cr-boot\|isLoading\|Skeleton" frontend/src/app/\(dashboard\)/subjects/page.tsx` returns nothing.

---

## Task 4: `mastery-ring.tsx` — grep-gated deletion

**Files:**

- Delete (conditionally): `frontend/src/components/shared/mastery-ring.tsx`

Contracts §10.3 assigns this deletion to the Subjects plan, listing three consumers: the dashboard page (removed by Plan 02), `weakness-radar.tsx` (deleted by Plan 02), and `subject-card.tsx` (removed by Task 2 above). So this deletion is **gated on Plan 02 having landed.**

**Steps:**

- [ ] Run `grep -rn "MasteryRing\|mastery-ring" frontend/src`.
- [ ] **Zero consumers** → delete the file, then `npm run build` to confirm.
- [ ] **Any consumer remains** (almost certainly `components/dashboard/` or `components/planner/weakness-radar.tsx` if Plan 02 has not merged) → **do not delete.** Leave the file exactly as it is and record in `docs/project-space/rebuild-cross-plan-notes.md`: which file still consumes it, that Plan 02 owns removing that usage, and that the deletion is pending. Never break the build for a cleanup.
- [ ] Also check `components/shared/stat-card.tsx` — the design-system map lists it as a `MasteryRing` consumer, and Plan 01 deletes `stat-card.tsx`. If Plan 01 landed, that consumer is already gone; if the grep still finds it, Plan 01's deletion was deferred and this one must be too.

**Verification:**

- [ ] Either the file is gone and `npm run build` is clean, or the file is untouched and the blocker is written down. There is no third acceptable outcome — an unrecorded deferral is how a dead file survives a whole rebuild.

---

## Task 5: Final gate

**Steps:**

- [ ] `npm run lint` clean.
- [ ] `npx tsc --noEmit` from `frontend/` clean.
- [ ] `npm run build` clean.
- [ ] `grep -rn "#C4501F\|#D98324\|#3E8E68\|#7C5CC4\|#C93D6B\|#3B77C2" frontend/src` — the **only** remaining hits are the `LEGACY_HEX` map inside `lib/subject-colors.ts` (Plan 01's, correct — that map exists precisely to translate them). A hit anywhere else means a hardcoded palette survived.
- [ ] `grep -rn "subject\.color" frontend/src/components/subjects frontend/src/app/\(dashboard\)/subjects` — no raw reads outside a `subjectColorKey`/`subjectColorVar` call.
- [ ] Walk the dev server signed in: `/subjects` — create a subject, edit its color, delete it.
- [ ] Round-trip a legacy subject: open one with a hex color, confirm the right swatch is pre-selected, save, confirm the stored value is now a token key and the card's color did not visibly change.
- [ ] Toggle light/dark on `/subjects` — subject colors shift with the theme (proof the tokens are live, not baked hex).
- [ ] Toggle OS reduce-motion — no animation on the page.
- [ ] Resize to mobile — grid collapses to one column, card actions are visible without hover.
- [ ] Record in `docs/project-space/rebuild-cross-plan-notes.md`: the `mastery-ring.tsx` outcome, and that new writes now store token keys (relevant to Plan 04's Overview tab, which writes them independently).
- [ ] Stage **named files only** and commit.
