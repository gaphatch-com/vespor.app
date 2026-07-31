# Study cluster rebuild — `/library`, `/shared-notes` — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the two Study-destination surfaces the rebuild never owned onto the Warm Editorial voice, give them the four states they lack, and make them reachable from the `/study` hub that claims to absorb them.

**Architecture:** Both pages already render `PageHeader` + `Panel` and are backed by hooks that carry the degraded envelope as of Plan 11. What is missing is: the error branch (neither page has one — a failed fetch currently renders "Nothing shared with you yet" to a student who has twenty shared notes), the standard page-enter motion in place of `cr-boot`, the deleted `StatCard` primitive on `/library`, and any link from `/study`.

**Tech Stack:** Next.js 14 App Router, TanStack Query v5, Tailwind 3.4, shadcn/ui (new-york), framer-motion v12, lucide-react.

## Global Constraints

- Prettier: **no semicolons**, double quotes, 2-space indent, `trailingComma: es5`.
- Correctness bar: `npm run lint`, `npx tsc --noEmit`, `npm run build` — all clean from `/Users/nishhaamm/Desktop/projects/vespor`.
- **No API route, Zod schema, or Prisma model changes.** Presentation only.
- Semantic tokens only — `bg-surface`, `text-muted-foreground`, `border-border`, `text-caution`, `text-critical`, `text-safe`. **No hardcoded hex.**
- `cr-boot` is banned by parent spec §5.3 (one of five legacy motion vocabularies). Remove it; do not replace it with another entrance animation of your own.
- `StatCard` (`components/shared/stat-card.tsx`) is on parent spec §5.4's delete list. `/library` is its last product consumer — `components/admin/ui.tsx` has its own local definition and is out of scope.
- Never `git add -A`. Stage the exact paths listed.

## File Structure

| File | Change | Responsibility after |
| --- | --- | --- |
| `frontend/src/app/(dashboard)/library/page.tsx` | modify | Composition + the three derived counts; states delegated |
| `frontend/src/components/library/library-stats.tsx` | create | The borrowed / overdue / fines readout, replacing `StatCard` |
| `frontend/src/app/(dashboard)/shared-notes/page.tsx` | modify | Composition + states |
| `frontend/src/components/shared-notes/shared-note-card.tsx` | create | One card, extracted from the inline `<button>` |
| `frontend/src/app/(dashboard)/shared-notes/[id]/page.tsx` | modify | Reader view + states |
| `frontend/src/app/(dashboard)/study/page.tsx` | modify | Two new `HubSection` entries |

Reference idiom for the state ladder — `frontend/src/app/(dashboard)/tasks/page.tsx:139-151`:

```tsx
{isPending ? (
  <PageSkeleton rows={4} />
) : isError || degraded ? (
  <ErrorCard onRetry={() => void refetch()} />
) : allTasks.length === 0 ? (
  <EmptyState ... />
) : (
  ...content
)}
```

`PageSkeleton`, `ErrorCard`, and `EmptyState` all come from `@/components/shared/async-states`.

---

### Task 1: `/shared-notes` — the state ladder and the card extraction

**Files:**
- Create: `frontend/src/components/shared-notes/shared-note-card.tsx`
- Modify: `frontend/src/app/(dashboard)/shared-notes/page.tsx`

**Interfaces:**
- Consumes: `useSharedNotes(): { data: SharedNoteSummary[] | undefined; isPending: boolean; isError: boolean; degraded: boolean; refetch: () => void }` from `@/hooks/use-shared-notes` (Plan 11) · `SharedNoteSummary` type from the same module
- Produces: `SharedNoteCard({ note }: { note: SharedNoteSummary })` — a self-navigating card, consumed only by `/shared-notes`

- [ ] **Step 1: Create the card component**

```tsx
"use client"

import Link from "next/link"
import type { SharedNoteSummary } from "@/hooks/use-shared-notes"

export function SharedNoteCard({ note }: { note: SharedNoteSummary }) {
  return (
    <Link
      href={`/shared-notes/${note.noteId}`}
      className="panel flex flex-col gap-2 rounded-xl p-4 text-left transition-colors duration-150 hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <h3 className="truncate font-display text-sm font-semibold text-foreground">
        {note.title}
      </h3>
      <p className="text-xs text-muted-foreground">
        {note.ownerName} · {note.sharedVia}
      </p>
      {note.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {note.tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              #{t}
            </span>
          ))}
        </div>
      ) : null}
      <span className="readout text-xs text-muted-foreground">
        Updated {new Date(note.updatedAt).toLocaleDateString()}
      </span>
    </Link>
  )
}
```

A `Link` replaces the old `<button onClick={router.push}>`: it gives middle-click, cmd-click, and a real focus ring for free, and drops the `useRouter` import from the page.

- [ ] **Step 2: Rebuild the page around the state ladder**

Replace the whole of `frontend/src/app/(dashboard)/shared-notes/page.tsx` with:

```tsx
"use client"

import { Share2 } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { SharedNoteCard } from "@/components/shared-notes/shared-note-card"
import { useSharedNotes } from "@/hooks/use-shared-notes"

export default function SharedNotesPage() {
  const { data: notes, isPending, isError, degraded, refetch } = useSharedNotes()
  const all = notes ?? []

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Shared with me"
        subtitle="Notes classmates have shared with you directly or through a study group."
      />

      {isPending ? (
        <PageSkeleton rows={4} />
      ) : isError || degraded ? (
        // Without this branch, a failed fetch rendered "Nothing shared with
        // you yet" — telling a student with twenty shared notes they had none.
        <ErrorCard onRetry={() => void refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={Share2}
          title="Nothing shared with you yet"
          description="When a classmate shares a note with you directly or through a study group, it'll show up here."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {all.map((note) => (
            <SharedNoteCard key={note.noteId} note={note} />
          ))}
        </div>
      )}
    </div>
  )
}
```

`cr-boot` is gone from the wrapper; the shell's page transition (`components/layout/page-transition.tsx`) already animates route entry.

- [ ] **Step 3: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/shared-notes/shared-note-card.tsx frontend/src/app/\(dashboard\)/shared-notes/page.tsx
git commit -m "feat(shared-notes): four states on the list, card extracted, cr-boot out"
```

---

### Task 2: `/shared-notes/[id]` — tell "not shared with you" apart from "we couldn't ask"

**Files:**
- Modify: `frontend/src/app/(dashboard)/shared-notes/[id]/page.tsx`

**Interfaces:**
- Consumes: `useSharedNote(id: string): { data: SharedNoteDetail | null | undefined; isPending: boolean; isError: boolean; degraded: boolean; refetch: () => void }` — Plan 11 Task 9 made this distinguish a 404 (an answer: `degraded: false`, `data: null`) from a 401/503 (`degraded: true`).

The current page collapses both into one message: "This note isn't shared with you (anymore), or it doesn't exist." When the service is down that sentence is a lie. The rebuild renders `ErrorCard` for the degraded case and keeps the honest message for the genuine 404.

- [ ] **Step 1: Replace the loading and null branches**

In `frontend/src/app/(dashboard)/shared-notes/[id]/page.tsx`, replace:

```tsx
  const { data: note, isLoading } = useSharedNote(id)

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (!note) {
```

with:

```tsx
  const { data: note, isPending, isError, degraded, refetch } = useSharedNote(id)

  if (isPending) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <PageSkeleton rows={3} />
      </div>
    )
  }

  // `degraded` means we could not ask (401/503). A plain null with no flag is
  // the API's real answer: this note is not shared with you.
  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/shared-notes")}
        >
          <ArrowLeft className="h-4 w-4" /> Shared notes
        </Button>
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!note) {
```

- [ ] **Step 2: Fix the imports**

Replace the `Skeleton` import with the async-states import:

```tsx
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
```

Delete `import { Skeleton } from "@/components/ui/skeleton"` — it has no remaining consumer in this file.

- [ ] **Step 3: Drop `cr-boot`**

Replace:

```tsx
    <div className="cr-boot mx-auto flex max-w-3xl flex-col gap-4">
```

with:

```tsx
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
```

- [ ] **Step 4: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/shared-notes/\[id\]/page.tsx
git commit -m "feat(shared-notes): reader tells a real 404 apart from an outage"
```

---

### Task 3: `/library` — the stats readout replaces `StatCard`

**Files:**
- Create: `frontend/src/components/library/library-stats.tsx`
- Modify: `frontend/src/app/(dashboard)/library/page.tsx:9-10, 55-86`

**Interfaces:**
- Consumes: `estimateFine(dueDate, fineRatePerDay, returnedDate): number` and `dueBadge(status, dueDate): "overdue" | "due-soon" | "ok" | null` from `@/lib/library-items` (production code, untouched) · `LibraryItem` from `@/hooks/use-library-items`
- Produces: `LibraryStats({ borrowed }: { borrowed: LibraryItem[] })` — consumed only by `/library`

- [ ] **Step 1: Create the stats component**

```tsx
"use client"

import type { LibraryItem } from "@/hooks/use-library-items"
import { dueBadge, estimateFine } from "@/lib/library-items"

/**
 * Three numbers about what you are holding. Replaces the deleted StatCard —
 * same information, the one panel voice, and tabular numerals so the figures
 * line up column-wise instead of dancing as they change.
 */
export function LibraryStats({ borrowed }: { borrowed: LibraryItem[] }) {
  const overdue = borrowed.filter(
    (i) => dueBadge(i.status, i.dueDate) === "overdue"
  ).length
  const fines = borrowed.reduce(
    (sum, i) => sum + estimateFine(i.dueDate, i.fineRatePerDay, i.returnedDate),
    0
  )

  const stats = [
    { label: "Borrowed", value: String(borrowed.length), tone: "" },
    {
      label: "Overdue",
      value: String(overdue),
      tone: overdue > 0 ? "text-critical" : "",
    },
    {
      label: "Est. fines",
      value: `₹${fines.toFixed(2)}`,
      tone: fines > 0 ? "text-caution" : "",
    },
  ]

  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map((s) => (
        <div key={s.label} className="panel rounded-xl px-4 py-3">
          <p className="label-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {s.label}
          </p>
          <p
            className={`mt-1 font-display text-2xl font-semibold tabular-nums text-foreground ${s.tone}`}
          >
            {s.value}
          </p>
        </div>
      ))}
    </div>
  )
}
```

Colour is a reinforcement, never the only signal: the label still says "Overdue" and the number still reads 0 or more, so a student who cannot see the red is not missing information.

- [ ] **Step 2: Wire it into the page and add the state ladder**

In `frontend/src/app/(dashboard)/library/page.tsx`:

Replace the imports of `StatCard` and `Skeleton`:

```tsx
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { StatCard } from "@/components/shared/stat-card"
```

with:

```tsx
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { LibraryStats } from "@/components/library/library-stats"
```

Change the hook destructure:

```tsx
  const { data: items, isPending, isError, degraded, refetch } = useLibraryItems()
```

Delete the now-unused `overdueCount` and `totalFines` computations from the page — `LibraryStats` owns them.

Replace the wrapper and the stat grid:

```tsx
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
```

and, in place of the old `{!isLoading && all.length > 0 ? (<div className="grid grid-cols-3 gap-3">...)}` block:

```tsx
      {isPending ? (
        <PageSkeleton rows={3} />
      ) : isError || degraded ? (
        // A failed fetch used to render "Nothing checked out" — which tells a
        // student with an overdue book that they owe nothing.
        <ErrorCard onRetry={() => void refetch()} />
      ) : (
        <>
          {all.length > 0 ? <LibraryStats borrowed={borrowed} /> : null}
          ...the three Panels, unchanged in structure...
        </>
      )}
```

Inside the panels, the old `isLoading ?` skeleton branches come out — the ladder above already covers loading, so each panel body reduces to "rows if any, `EmptyState` otherwise".

- [ ] **Step 3: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 4: Confirm `StatCard` has no product consumer left**

Run:

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "shared/stat-card" frontend/src
```

Expected: no hits. `components/admin/ui.tsx` defines its own local `StatCard` and must not appear here.

- [ ] **Step 5: Delete the dead primitive**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git rm frontend/src/components/shared/stat-card.tsx
```

- [ ] **Step 6: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/library/library-stats.tsx frontend/src/app/\(dashboard\)/library/page.tsx
git commit -m "feat(library): four states, stats readout replaces the deleted StatCard"
```

---

### Task 4: `/study` hub links the two surfaces it claims to absorb

**Files:**
- Modify: `frontend/src/app/(dashboard)/study/page.tsx`

**Interfaces:**
- Consumes: the hub's existing section component (`HubSection` from `components/study/`, per cross-plan note 12) and `lib/nav.ts`'s `secondaryDestinations`, which already list both routes under `section: "Study"`.

`lib/nav.ts` declares Study absorbs `/shared-notes` and `/library`. The hub links neither, so both are reachable only through ⌘K or a typed URL.

- [ ] **Step 1: Read the hub and match its existing idiom**

Run: `cat "frontend/src/app/(dashboard)/study/page.tsx"`

Find how an existing entry (Notes, Files, Review, Focus, Toolbox) is rendered. Add two entries in exactly that shape — same component, same prop names, same icon source (`lucide-react`), same ordering convention. Use `Share2` for shared notes and `Library` for library, matching the icons `lib/nav.ts` already assigns them.

- [ ] **Step 2: Typecheck and lint**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

Run: `cd /Users/nishhaamm/Desktop/projects/vespor && npm run lint`
Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/study/page.tsx
git commit -m "feat(study): hub links shared notes and library"
```

---

### Task 5: Cluster gate

**Files:**
- Modify: `docs/project-space/rebuild-cross-plan-notes.md` (append)

- [ ] **Step 1: Grep gates**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "cr-boot\|tick-corners" frontend/src/app/\(dashboard\)/library frontend/src/app/\(dashboard\)/shared-notes
grep -rn "shared/stat-card" frontend/src
```

Expected: no hits from either command.

- [ ] **Step 2: Full bar**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor && npm run lint && npm run build`
Expected: both exit 0. The one pre-existing `friends/page.tsx` exhaustive-deps warning is known and is not this cluster's.

- [ ] **Step 3: Browser verification**

Start the dev server (`npm run dev`) and, signed in, confirm on `/library` and `/shared-notes`:
1. Loading renders a skeleton, not a flash of the empty state.
2. Content renders when data exists.
3. The true empty state renders with its CTA when data is genuinely absent.
4. **Forced failure:** stop the dev server's database access (or point `DATABASE_URL` at nothing and restart) and confirm both pages render `ErrorCard` with a working Retry — *not* an empty state. This is the defect the cluster exists to fix; it is the one step that cannot be replaced by reading the code.
5. `/study` shows both new entries and each navigates in one click.

- [ ] **Step 4: Append to the cross-plan notes**

Record: the two missing error states this closed, `StatCard`'s deletion and its last consumer, the `Link`-for-`button` swap on the shared-note card, and the `/study` hub linkage. Note any deviation from this plan and why.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add docs/project-space/rebuild-cross-plan-notes.md
git commit -m "docs(rebuild): Study cluster landed"
```
