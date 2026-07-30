# Rebuild 05 — Study Surfaces (`/study` hub, notes, files, AI, chat, review, focus, toolbox)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/superpowers/specs/2026-07-29-frontend-rebuild-design.md` §5–6 (study surfaces) · **Contracts:** `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (LAW). In the contracts' file-structure map this plan is **"Plan 04 — Study"** (§10.4); the file is numbered 05 in this plan series' filenames only.

## Goal

Rebuild every Study surface warm-editorial on the Plan-01 foundations: a new `/study` hub, four-state rendering everywhere, AI 429 `upgradeRequired` rendered as an upgrade CTA, a refresh-proof focus timer with post-POST celebration, and user-visible deck/quiz names — zero API or URL changes.

## Architecture

`/study` is an overview-and-router hub (contracts §8) built from five independent section components in a new `src/components/study/`, each rendering its own four states so one failed hook never blanks the hub. The existing sub-pages (`/notes`, `/files`, `/ai`, `/ai/chat`, `/review`, `/focus`, `/toolbox`) keep their URLs and are rebuilt in place to consume the Plan-01 degraded-hook shape, `PageHeader` v2, `lib/motion`, and the shared async-state kit. StudyHeatmap physically moves from `components/dashboard/` to `components/study/` with a temporary re-export shim so the not-yet-rebuilt dashboard keeps compiling during the parallel window.

## Tech Stack

Next.js 14 App Router (TS, `"use client"` pages under `(dashboard)` which is `force-dynamic`) · TanStack Query 5 (degraded-hook shape from Plan 01) · framer-motion 12 via `@/lib/motion` only · Tailwind 3.4 + shadcn (new-york, pinned `shadcn@2`; `Slider` primitive added by Plan 01) · TipTap (notes editor, kept) · canvas-confetti (focus completion only) · sonner toasts.

## Global Constraints (copied from spec §10 / contracts — binding)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`. All code below follows this.
- **shadcn pinned to v2** (`npx shadcn@2 add <name>`); this plan adds no new primitives (Plan 01 already added `popover`, `switch`, `slider`, `calendar`, `date-picker`).
- **No URL renames.** Every route this plan touches keeps its exact path. Clerk env routes untouched. `(dashboard)` stays prefix-less and `force-dynamic`.
- **No API route, Prisma model, or migration changes.** Deck naming uses only fields the create APIs already accept (verified in Task 8); the quiz name travels in the client URL.
- **Reduced-motion is a hard bar:** every framer usage goes through `useReducedMotion()` + `motionSafe()` (or an explicit reduced branch); every CSS animation new to this plan carries `motion-reduce:` handling. No new `@keyframes`, no legacy vocab (`v2-*`, `vespor-*` motion classes, `cr-boot`, `register-*`) in rebuilt code. (`vespor-range` is a kept range-thumb style per contracts §5.6, but this plan replaces its one study-surface use with the `Slider` primitive.)
- **Motion tokens only:** framer transitions come from `lib/motion` (`tFast`/`tBase`/`tSlow`, variants); Tailwind micro-interactions use `transition-colors`/`transition-opacity` with `duration-150` (≡ `--dur-fast`) or arbitrary `duration-[var(--dur-base)] ease-[var(--ease-out)]` — never a new hardcoded curve.
- **DEC-027:** never white text on the v2 orange. `bg-primary` always pairs with `text-primary-foreground` (near-black ink) — the chat bubble, buttons, and mind-map central node below all comply.
- **Guarded-services convention survives:** hooks keep swallowing 401/404/503; this plan only *renders* the `degraded` flag Plan 01 added. No hook file is edited (all 19 `src/hooks/*` are Plan-01-owned, read-only here).
- **Single `ConfirmDialogHost`** stays mounted in the shell — pages keep using the promise-based `useConfirm()`; nothing here mounts a second host.
- **One card voice:** `.panel` + `rounded-xl` (or shadcn `Card`); no hand-rolled `border bg-card shadow` combos. Radius rewrite rule applied to every file touched: `rounded-xl`→`rounded-lg`, `rounded-2xl`→`rounded-xl`, `rounded-3xl`→`rounded-xl`; any remaining `rounded-2xl`/`rounded-3xl` in rebuilt code is a review-blocking defect. (Frozen files — `empty-state.tsx`, `confirm-dialog.tsx` — are not touched.)
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **There is no test suite in this repo** — targeted manual verification steps below are the functional check.
- **File ownership (contracts §10):** this plan may touch only `src/app/(dashboard)/{study,notes,files,ai,review,focus,toolbox}/**` and `src/components/{study,notes,files,ai,flashcards,quiz,toolbox}/**`, plus the StudyHeatmap move (explicitly granted: "StudyHeatmap file is Plan 04's to move"). `src/hooks/*`, `globals.css`, `tailwind.config.ts`, `components/ui/*`, `components/layout/*`, `components/shared/command-palette.tsx` are read-only.
- **Never `git add -A`** — parallel sessions share this working tree. Every commit adds named files only.
- **Baseline caution:** the "current code" quotes below were read on 2026-07-29, *before* Plan 01 merged. Plan 01's mechanical passes (PageHeader `action`→`actions`, the hooks `degraded` sweep) may have shifted these files slightly. Re-read each file before editing; where a quoted excerpt has drifted, the *target* code shown here is authoritative.
- **Contract deviation (recorded, not improvised):** contracts §8 names the deck hook `useAiDecks (from use-ai.ts)`, but `src/hooks/use-ai.ts` exports **`useDecks`** and hooks are Plan-01-owned/read-only for this plan. This plan consumes `useDecks`. If Plan 01's merged sweep renamed or aliased it to `useAiDecks`, use that name instead — same call shape either way.

**Verified API facts this plan builds on (read 2026-07-29):**

- All four generate routes (`app/api/ai/{flashcards,quiz}/generate`, `explain`, `mindmap`) return on daily-cap exhaustion:
  `{ error: "You've used your 3 free AI generations today.", upgradeRequired: true }` with **status 429**.
- `app/api/ai/chat` and `app/api/ai/chat/action` return:
  ``{ error: `You've hit today's ${limit.limit} free chat messages. Upgrade to Pro for unlimited.`, upgradeRequired: true }`` with **status 429** (limit is 25).
- The flashcards create API **accepts a title**: `deckTitle: z.string().trim().max(200).optional()` (defaults to `"Flashcards"` server-side). The quiz create API accepts **only** `sourceText`, `questionCount`, `subjectId` (`.strict()`) — no title field, and `GET /api/quiz/[id]` returns no subject/title. So per spec §6 last bullet: flashcards get a real name at creation; the quiz display name is derived client-side and carried in the URL. **No API change either way.**

---

### Task 1: Move StudyHeatmap to `components/study/` + hub section shell

**Files:**

- Move: `frontend/src/components/dashboard/study-heatmap.tsx` → `frontend/src/components/study/study-heatmap.tsx` (via `git mv`, contents unchanged — all its imports are `@/`-absolute)
- Create: `frontend/src/components/dashboard/study-heatmap.tsx` (temporary re-export shim)
- Create: `frontend/src/components/study/hub-section.tsx`

**Interfaces:**

- Consumes: `Link` (next/link), `cn` from `@/lib/utils`, `ChevronRight` (lucide).
- Produces:

```ts
export interface HubSectionProps {
  title: string
  /** Full page this section routes to — a hub section must never trap (contracts §8.3). */
  href: string
  linkLabel?: string
  headerRight?: ReactNode
  className?: string
  children: ReactNode
}
export function HubSection(props: HubSectionProps): JSX.Element
export function StudyHeatmap(): JSX.Element // unchanged, new home
```

**Steps:**

- [ ] Move the heatmap file (from repo root):

```bash
mkdir -p frontend/src/components/study
git mv frontend/src/components/dashboard/study-heatmap.tsx frontend/src/components/study/study-heatmap.tsx
```

- [ ] Verify who still imports the old path (expected: the pre-rebuild dashboard, until Plan 02 lands):

```bash
grep -rn "components/dashboard/study-heatmap" frontend/src
```

Expected hit: `frontend/src/app/(dashboard)/dashboard/page.tsx:9`.

- [ ] Create the shim at the old path so the dashboard keeps compiling regardless of Plan 02's merge timing — Write `frontend/src/components/dashboard/study-heatmap.tsx`:

```tsx
// TEMP re-export — StudyHeatmap's real home is components/study/ (Study plan,
// contracts §10.9). The pre-rebuild dashboard still imports this path until
// the Today rebuild (Plan 02) merges; the post-rebuild sweep deletes this file
// once `grep -rn "components/dashboard/study-heatmap" frontend/src` has zero
// hits outside this file.
export { StudyHeatmap } from "@/components/study/study-heatmap"
```

- [ ] Create `frontend/src/components/study/hub-section.tsx` — the one section shell every `/study` section uses (`.panel rounded-xl` card, header links out with a chevron, per contracts §8):

```tsx
import Link from "next/link"
import { type ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export interface HubSectionProps {
  title: string
  /** Full page this section routes to — a hub section must never trap. */
  href: string
  linkLabel?: string
  headerRight?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Hub section shell (contracts §8): a `.panel rounded-xl` card whose header
 * always links to the section's full page. Content renders its own four
 * states so one failed hook never blanks the hub.
 */
export function HubSection({
  title,
  href,
  linkLabel = "Open",
  headerRight,
  className,
  children,
}: HubSectionProps) {
  return (
    <section className={cn("panel flex flex-col rounded-xl", className)}>
      <header className="flex items-center justify-between gap-3 px-5 pb-0 pt-4">
        <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>
        <div className="flex items-center gap-3">
          {headerRight}
          <Link
            href={href}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {linkLabel}
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>
      <div className="flex-1 p-5">{children}</div>
    </section>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: `npm run dev`, open `http://localhost:3000/dashboard` signed in — the "Study activity" heatmap still renders (through the shim).
- [ ] Commit:

```bash
git add frontend/src/components/study/study-heatmap.tsx frontend/src/components/study/hub-section.tsx frontend/src/components/dashboard/study-heatmap.tsx
git commit -m "feat(study): relocate StudyHeatmap to components/study with compat shim, add HubSection shell

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 2: Study hub sections — Continue, AI toolkit, Review queue

**Files:**

- Create: `frontend/src/components/study/continue-section.tsx`
- Create: `frontend/src/components/study/ai-toolkit-section.tsx`
- Create: `frontend/src/components/study/review-section.tsx`

**Interfaces:**

- Consumes (hooks whitelist, contracts §8 — nothing else): `useNotes()` → `{ data: NoteSummary[] | undefined, isPending, isError, degraded, refetch }`; `useDecks()` → `{ data: Deck[] | undefined, … }` (contracts call it `useAiDecks`; see Global Constraints deviation note); `useReviewQueue()` → `{ data: ReviewCard[] | undefined, … }`. Plus `HubSection`, `PageSkeleton`, `ErrorCard`, `EmptyState` from Task 1 / `@/components/shared/async-states`.
- Produces: `export function ContinueSection(): JSX.Element` · `export function AiToolkitSection(): JSX.Element` · `export function ReviewSection(): JSX.Element`

**Steps:**

- [ ] Create `frontend/src/components/study/continue-section.tsx` — recent notes (→ `/notes/[id]`) and recent decks (→ `/review`, per the contracts §8 links column):

```tsx
"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FileText, Layers } from "lucide-react"
import { HubSection } from "@/components/study/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useDecks } from "@/hooks/use-ai"
import { useNotes } from "@/hooks/use-notes"

export function ContinueSection() {
  const router = useRouter()
  // Contracts §8 names the deck hook "useAiDecks"; use-ai.ts (Plan-01-owned)
  // exports useDecks — same hook, same shape.
  const notes = useNotes()
  const decks = useDecks()

  const isPending = notes.isPending || decks.isPending
  const isError = notes.isError || decks.isError
  const degraded = notes.degraded || decks.degraded

  const recentNotes = [...(notes.data ?? [])]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3)
  const recentDecks = [...(decks.data ?? [])]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)

  return (
    <HubSection
      title="Continue"
      href="/notes"
      linkLabel="All notes"
      className="md:col-span-2"
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard
          onRetry={() => {
            void notes.refetch()
            void decks.refetch()
          }}
        />
      ) : recentNotes.length === 0 && recentDecks.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nothing in progress"
          description="Notes you write and decks you generate pick up here."
          action={{ label: "Write a note", onClick: () => router.push("/notes") }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <ul className="flex flex-col gap-1">
            {recentNotes.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/notes/${n.id}`}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <FileText
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {n.title}
                    </span>
                    <span className="readout block text-xs text-muted-foreground">
                      {new Date(n.updatedAt).toLocaleDateString()}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-1">
            {recentDecks.map((d) => (
              <li key={d.id}>
                <Link
                  href="/review"
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <Layers
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {d.title}
                    </span>
                    <span className="readout block text-xs text-muted-foreground">
                      {d.cardCount} cards
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </HubSection>
  )
}
```

- [ ] Create `frontend/src/components/study/ai-toolkit-section.tsx` — static cards, no hooks (contracts §8). "Ask Vespor" leads and doubles as the Study-hub chat affordance (spec §2.2):

```tsx
import Link from "next/link"
import {
  Layers,
  ListChecks,
  MessageSquare,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import { HubSection } from "@/components/study/hub-section"

const TOOLS: {
  label: string
  description: string
  href: string
  icon: LucideIcon
}[] = [
  {
    label: "Ask Vespor",
    description: "Chat through any concept.",
    href: "/ai/chat",
    icon: MessageSquare,
  },
  {
    label: "Flashcards",
    description: "Notes into a spaced-repetition deck.",
    href: "/ai",
    icon: Layers,
  },
  {
    label: "Quiz",
    description: "Test yourself on any text.",
    href: "/ai",
    icon: ListChecks,
  },
  {
    label: "Explainer",
    description: "Any topic, explained at your level.",
    href: "/ai",
    icon: Sparkles,
  },
  {
    label: "Toolbox",
    description: "ASCII, Big-O, resistor codes, units.",
    href: "/toolbox",
    icon: Wrench,
  },
]

export function AiToolkitSection() {
  return (
    <HubSection
      title="AI toolkit"
      href="/ai"
      linkLabel="All tools"
      className="md:col-span-2"
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          return (
            <Link
              key={tool.label}
              href={tool.href}
              className="group flex items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:border-primary/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                <Icon aria-hidden className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  {tool.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {tool.description}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </HubSection>
  )
}
```

- [ ] Create `frontend/src/components/study/review-section.tsx`:

```tsx
"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HubSection } from "@/components/study/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useReviewQueue } from "@/hooks/use-review"

export function ReviewSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useReviewQueue()
  const due = data?.length ?? 0

  return (
    <HubSection title="Review queue" href="/review" linkLabel="Review">
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : due === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All caught up"
          description="No cards due right now — make more from your notes."
          action={{ label: "Make flashcards", onClick: () => router.push("/ai") }}
        />
      ) : (
        <div className="flex h-full flex-col items-start justify-between gap-4">
          <div>
            <p className="readout font-display text-4xl font-semibold tracking-tight text-foreground">
              {due}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {due === 1 ? "card is due for review." : "cards are due for review."}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/review">Start reviewing</Link>
          </Button>
        </div>
      )}
    </HubSection>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean (components are not yet mounted; that's Task 3).
- [ ] Commit:

```bash
git add frontend/src/components/study/continue-section.tsx frontend/src/components/study/ai-toolkit-section.tsx frontend/src/components/study/review-section.tsx
git commit -m "feat(study): Continue, AI toolkit, and Review queue hub sections

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 3: Study hub sections — Focus, Files — and the `/study` page

**Files:**

- Create: `frontend/src/components/study/focus-section.tsx`
- Create: `frontend/src/components/study/files-section.tsx`
- Create: `frontend/src/app/(dashboard)/study/page.tsx`

**Interfaces:**

- Consumes: `useStudySessions()` + `getTodayMinutes(days)` from `@/hooks/use-study-sessions`; `useFiles()` → `{ data: FilesData | undefined, … }` and `formatBytes(bytes)` from `@/hooks/use-files`; `StudyHeatmap` (Task 1); `PageHeader` v2 (`{ eyebrow?, title: string, accent?, subtitle?, actions? }`).
- Produces: `export function FocusSection(): JSX.Element` · `export function FilesSection(): JSX.Element` · `/study` route (new page, inherits shell + `force-dynamic` from the `(dashboard)` layout).

**Steps:**

- [ ] Create `frontend/src/components/study/focus-section.tsx`. The heatmap keeps its own self-contained Panel (it fetches its own data via the same `useStudySessions` query key, so no double fetch), rendered as a sibling below the stats card:

```tsx
"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { HubSection } from "@/components/study/hub-section"
import { StudyHeatmap } from "@/components/study/study-heatmap"
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
import {
  getTodayMinutes,
  useStudySessions,
} from "@/hooks/use-study-sessions"

export function FocusSection() {
  const { data, isPending, isError, degraded, refetch } = useStudySessions()
  const todayMinutes = getTodayMinutes(data)

  return (
    <div className="flex flex-col gap-4">
      <HubSection title="Focus" href="/focus" linkLabel="Open timer">
        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : (
          <div className="flex h-full flex-col items-start justify-between gap-4">
            <div>
              <p className="readout font-display text-4xl font-semibold tracking-tight text-foreground">
                {todayMinutes}
                <span className="text-base font-medium text-muted-foreground">
                  {" "}
                  min
                </span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                logged today. Deep work compounds.
              </p>
            </div>
            <Button asChild size="sm">
              <Link href="/focus?autostart=1">Start focus session</Link>
            </Button>
          </div>
        )}
      </HubSection>
      <StudyHeatmap />
    </div>
  )
}
```

(No empty state here on purpose: zero minutes today is real content — the count plus the start CTA — not an absence. `todayMinutes` is `0` for both "no data yet" and "nothing logged", and the CTA is the action either way.)

- [ ] Create `frontend/src/components/study/files-section.tsx`:

```tsx
"use client"

import { useRouter } from "next/navigation"
import { File as FileIcon, FolderOpen } from "lucide-react"
import { HubSection } from "@/components/study/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { formatBytes, useFiles } from "@/hooks/use-files"

export function FilesSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useFiles()

  const files = data?.files ?? []
  const used = data?.used ?? 0
  const limit = data?.limit ?? 1_073_741_824
  const pct = Math.min(100, Math.round((used / limit) * 100))
  const recent = [...files]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)

  return (
    <HubSection
      title="Files"
      href="/files"
      linkLabel="All files"
      className="md:col-span-2"
      headerRight={
        data ? (
          <span className="readout text-xs text-muted-foreground">
            {formatBytes(used)} / {formatBytes(limit)}
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : files.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No files yet"
          description="PDFs, slides, and images live here, counted against 1 GB free."
          action={{ label: "Upload a file", onClick: () => router.push("/files") }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Storage used"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${pct}%` }}
            />
          </div>
          <ul className="flex flex-col gap-1">
            {recent.map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2"
              >
                <FileIcon
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {f.name}
                </span>
                <span className="readout shrink-0 text-xs text-muted-foreground">
                  {formatBytes(f.size)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </HubSection>
  )
}
```

- [ ] Create `frontend/src/app/(dashboard)/study/page.tsx` — a server component assembling the client sections, section order per contracts §8 (Continue → AI toolkit → Review queue → Focus → Files):

```tsx
import { PageHeader } from "@/components/layout/page-header"
import { AiToolkitSection } from "@/components/study/ai-toolkit-section"
import { ContinueSection } from "@/components/study/continue-section"
import { FilesSection } from "@/components/study/files-section"
import { FocusSection } from "@/components/study/focus-section"
import { ReviewSection } from "@/components/study/review-section"

export default function StudyPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study hub"
        title="Study"
        accent="deeper"
        subtitle="Notes, decks, AI tools, and focus — one place."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <ContinueSection />
        <AiToolkitSection />
        <ReviewSection />
        <FocusSection />
        <FilesSection />
      </div>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: `npm run dev`, open `http://localhost:3000/study` signed in. See: PageHeader with mono eyebrow + serif "deeper" accent; five sections in a 2-col grid (Continue and AI toolkit and Files span both columns; Review queue and Focus share a row); heatmap under the Focus card; every section header has a chevron link that navigates; with the dev server's API up, no ErrorCards. Click "Start focus session" — lands on `/focus?autostart=1` (timer autostart wired in Task 12; the link itself must navigate now).
- [ ] Manual degraded check: sign out (or stop Supabase env) and hit `/study` via direct URL if reachable — sections render ErrorCards with Retry, never fake-empty states.
- [ ] Commit:

```bash
git add frontend/src/components/study/focus-section.tsx frontend/src/components/study/files-section.tsx "frontend/src/app/(dashboard)/study/page.tsx"
git commit -m "feat(study): /study hub page with Focus and Files sections

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 4: `/notes` list — four-state rendering + PageHeader v2

**Files:**

- Modify: `frontend/src/app/(dashboard)/notes/page.tsx` (full rewrite; 123 lines today)

**Interfaces:**

- Consumes: `useNotes()` (degraded shape), `useCreateNote()` (mutation, unchanged), `PageHeader` v2, `PageSkeleton`/`ErrorCard`/`EmptyState` from `@/components/shared/async-states`.
- Produces: the `/notes` route (URL unchanged).

**Steps:**

- [ ] Current opener being replaced (verbatim, lines 33–44 — note the legacy `cr-boot` class and PageHeader v1 `action` prop):

```tsx
  return (
    <div className="cr-boot mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Notes"
        subtitle="Rich notes, auto-saved as you type."
        action={
          <Button onClick={onNew} disabled={create.isPending} size="sm">
            <Plus className="h-4 w-4" />
            New note
          </Button>
        }
      />
```

Replace the entire file with:

```tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Pin, Plus, Search, SearchX } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { Input } from "@/components/ui/input"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useNotes, useCreateNote } from "@/hooks/use-notes"

export default function NotesPage() {
  const router = useRouter()
  const { data: notes, isPending, isError, degraded, refetch } = useNotes()
  const create = useCreateNote()
  const [query, setQuery] = useState("")

  async function onNew() {
    try {
      const note = await create.mutateAsync({})
      router.push(`/notes/${note.id}`)
    } catch {
      toast.error("Couldn't create note. Try again.")
    }
  }

  const all = notes ?? []
  const filtered = all.filter((n) =>
    n.title.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Notes"
        title="Notes"
        accent="that stick"
        subtitle="Rich notes, auto-saved as you type."
        actions={
          <Button onClick={onNew} disabled={create.isPending} size="sm">
            <Plus className="h-4 w-4" />
            New note
          </Button>
        }
      />

      <div className="panel flex items-center gap-2 rounded-xl px-3">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes…"
          className="border-none px-0 shadow-none focus-visible:ring-0"
        />
        {query ? (
          <span className="readout shrink-0 text-xs text-muted-foreground">
            {filtered.length}/{all.length}
          </span>
        ) : null}
      </div>

      {isPending ? (
        <PageSkeleton />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Create your first note"
          description="Start building your academic second brain."
          action={{ label: "New note", onClick: () => void onNew() }}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nothing matches your search"
          description="Try a different keyword."
          action={{ label: "Clear search", onClick: () => setQuery("") }}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((note) => (
            <button
              key={note.id}
              onClick={() => router.push(`/notes/${note.id}`)}
              className="panel flex flex-col gap-2 rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="truncate font-display text-sm font-semibold text-foreground">
                  {note.title}
                </h3>
                {note.pinned ? (
                  <Pin className="h-4 w-4 shrink-0 text-primary" />
                ) : null}
              </div>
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
              <span className="readout text-xs text-muted-foreground">
                {new Date(note.updatedAt).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/notes`. See the eyebrow/accent header; with notes present, cards render; type gibberish in search → "Nothing matches" with a working "Clear search"; with a fresh account, the dashed EmptyState with "New note" creates and routes to the editor.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/notes/page.tsx"
git commit -m "feat(notes): four-state list rendering and PageHeader v2

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 5: Note editor page + `NoteEditor` polish

**Files:**

- Modify: `frontend/src/app/(dashboard)/notes/[id]/page.tsx` (targeted edits; 185 lines today)
- Modify: `frontend/src/components/notes/note-editor.tsx` (drop legacy `tick-corners`, radius token)

**Interfaces:**

- Consumes: `useNote(id)` (degraded shape — post-sweep, a 404'd note arrives as `{ data: null, degraded: true }`, so "not found" and "service down" are one merged error surface here), `useUpdateNote()`, `useDeleteNote()`, `useConfirm()`, `ErrorCard`.
- Produces: `/notes/[id]` route (URL unchanged); `NoteEditor({ content, onChange?, editable? })` signature unchanged.

**Steps:**

- [ ] In `frontend/src/app/(dashboard)/notes/[id]/page.tsx`, widen the hook destructure. Old (line 20):

```tsx
  const { data: note, isLoading } = useNote(id)
```

New:

```tsx
  const { data: note, isPending, isError, degraded, refetch } = useNote(id)
```

- [ ] Add the `ErrorCard` import beside the existing shared imports. Old (line 13):

```tsx
import { useConfirm } from "@/components/shared/confirm-dialog"
```

New:

```tsx
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
```

- [ ] Replace the loading + not-found blocks. Old (lines 98–117):

```tsx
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
    return (
      <div className="mx-auto max-w-3xl">
        <Button variant="ghost" onClick={() => router.push("/notes")}>
          <ArrowLeft className="h-4 w-4" /> Back to notes
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Note not found.</p>
      </div>
    )
  }
```

New (skeleton → merged error/not-found with retry; `Skeleton` import stays):

```tsx
  if (isPending) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || degraded || !note) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/notes")}
        >
          <ArrowLeft className="h-4 w-4" /> Notes
        </Button>
        <ErrorCard
          title="Couldn't load this note"
          body="It may have been deleted, or the service is unavailable."
          onRetry={() => void refetch()}
        />
      </div>
    )
  }
```

- [ ] Drop the legacy boot class from the page wrapper. Old (line 120):

```tsx
    <div className="cr-boot mx-auto flex max-w-3xl flex-col gap-4">
```

New:

```tsx
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
```

- [ ] In `frontend/src/components/notes/note-editor.tsx`, retire `tick-corners` (a neutralized legacy class Plan 01 prunes) and put the editor card on the canonical radius. Two occurrences. Old (line 47, read-only branch):

```tsx
      <div className="panel tick-corners rounded-md">
```

New:

```tsx
      <div className="panel overflow-hidden rounded-xl">
```

Old (line 57, editable branch):

```tsx
    <div className="panel tick-corners rounded-md">
```

New:

```tsx
    <div className="panel overflow-hidden rounded-xl">
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open a note from `/notes`. Editor card has rounded corners with no tick decorations; type in the body → StatusLamp flips "Saving…" → "Saved"; toolbar bold/list/checklist work; visit `/notes/nonexistent-id` → the "Couldn't load this note" card with Retry and a working Notes back button.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/notes/[id]/page.tsx" frontend/src/components/notes/note-editor.tsx
git commit -m "feat(notes): editor four-state polish, retire tick-corners

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 6: `/files` — four-state rendering + PageHeader v2

**Files:**

- Modify: `frontend/src/app/(dashboard)/files/page.tsx` (full rewrite; 210 lines today)

**Interfaces:**

- Consumes: `useFiles()` (degraded shape), `useUploadFile()`, `useDeleteFile()`, `downloadFile(id)`, `formatBytes(bytes)`, `useConfirm()`, `Panel`, `StatProgress`, `StatusLamp`, async-states kit.
- Produces: `/files` route (URL unchanged).

**Steps:**

- [ ] Current opener being replaced (verbatim, lines 72–78):

```tsx
  return (
    <div className="cr-boot mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Files"
        subtitle="Upload PDFs, slides, and images — organized in one place."
        action={<StatusLamp tone={meterTone} label={`${pct}% used`} />}
      />
```

Replace the entire file with:

```tsx
"use client"

import { useRef, useState } from "react"
import { Download, File as FileIcon, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { StatProgress } from "@/components/shared/stat-progress"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import {
  useFiles,
  useUploadFile,
  useDeleteFile,
  downloadFile,
  formatBytes,
  type StorageFile,
} from "@/hooks/use-files"

export default function FilesPage() {
  const { data, isPending, isError, degraded, refetch } = useFiles()
  const upload = useUploadFile()
  const del = useDeleteFile()
  const confirm = useConfirm()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const files = data?.files ?? []
  const used = data?.used ?? 0
  const limit = data?.limit ?? 1_073_741_824
  const pct = Math.min(100, Math.round((used / limit) * 100))
  const meterTone: LampTone = pct > 90 ? "danger" : pct > 70 ? "warn" : "safe"

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    for (const file of Array.from(list)) {
      try {
        await upload.mutateAsync(file)
        toast.success(`Uploaded ${file.name}`)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed")
      }
    }
  }

  async function onDelete(file: StorageFile) {
    if (
      !(await confirm({
        title: "Delete file?",
        description: `"${file.name}" will be permanently removed. This can't be undone.`,
        destructive: true,
      }))
    )
      return
    try {
      await del.mutateAsync(file.id)
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  async function onDownload(file: StorageFile) {
    try {
      await downloadFile(file.id)
    } catch {
      toast.error("Couldn't open the file.")
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Files"
        title="Files"
        accent="in order"
        subtitle="Upload PDFs, slides, and images — organized in one place."
        actions={<StatusLamp tone={meterTone} label={`${pct}% used`} />}
      />

      <Panel
        title="Storage"
        headerRight={
          <span className="readout text-xs text-muted-foreground">
            {formatBytes(used)} / {formatBytes(limit)}
          </span>
        }
      >
        <StatProgress
          value={pct}
          color={
            meterTone === "danger"
              ? "hsl(var(--destructive))"
              : meterTone === "warn"
                ? "hsl(var(--warning))"
                : undefined
          }
          className="h-1.5"
        />
      </Panel>

      <button
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={`panel flex flex-col items-center justify-center gap-2 rounded-xl py-12 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          dragging ? "border-primary/60" : ""
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
          <Upload className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-foreground">
          {upload.isPending ? "Uploading…" : "Click or drag files to upload"}
        </p>
        <p className="text-xs text-muted-foreground">PDFs, images, and docs</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </button>

      {isPending ? (
        <PageSkeleton rows={3} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : files.length === 0 ? (
        <EmptyState
          icon={FileIcon}
          title="Upload your first file"
          description="PDFs, slides, and images — all in one place."
          action={{
            label: "Upload a file",
            onClick: () => inputRef.current?.click(),
          }}
        />
      ) : (
        <Panel
          title="Files"
          headerRight={
            <span className="readout text-xs text-muted-foreground">
              {files.length}
            </span>
          }
          bodyClassName="p-2 pt-3"
        >
          <ul>
            {files.map((file) => (
              <li
                key={file.id}
                className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <FileIcon className="h-4 w-4 text-muted-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {file.name}
                  </p>
                  <p className="readout text-xs text-muted-foreground">
                    {formatBytes(file.size)} ·{" "}
                    {new Date(file.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDownload(file)}
                    aria-label="Download"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(file)}
                    aria-label="Delete"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/files`. Storage meter shows real used/limit; drag a small PDF onto the dropzone → uploads with a toast and appears in the list; delete it via the row action → ConfirmDialog appears (single host — the shell's); on a fresh account the dashed EmptyState's "Upload a file" opens the file picker.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/files/page.tsx"
git commit -m "feat(files): four-state rendering and PageHeader v2

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 7: AI shared kit — `UpgradeCta` + quota-error detection; re-token the AI views

**Files:**

- Create: `frontend/src/components/ai/upgrade-cta.tsx`
- Modify: `frontend/src/components/ai/explanation-view.tsx` (radius token, 1 line)
- Modify: `frontend/src/components/ai/mindmap-view.tsx` (radius token, 1 line)

**Interfaces:**

- Produces:

```ts
export const AI_QUOTA_MESSAGE: string
export function isQuotaError(e: unknown): boolean
export function UpgradeCta(props: { body?: string; className?: string }): JSX.Element
```

- Consumed by: Tasks 8 (`/ai`) and 10 (`/ai/chat`).

**Steps:**

- [ ] Create `frontend/src/components/ai/upgrade-cta.tsx`. Why message-matching exists: the generate mutation hooks (`use-ai.ts`, Plan-01-owned and frozen per contracts §3.3) surface only the server's `error` string as an `Error` and drop the `upgradeRequired` flag, so `/ai` re-detects the quota case from the message. The chat page fetches raw and reads the flag directly (Task 10):

```tsx
"use client"

import Link from "next/link"
import { Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Exact mirror of the daily-cap 429 body every generate route returns
 * (verified in app/api/ai/{flashcards,quiz}/generate, explain, mindmap):
 *
 *   { error: "You've used your 3 free AI generations today.",
 *     upgradeRequired: true }            // status 429
 *
 * The mutation hooks in use-ai.ts (Plan-01-owned, frozen) rethrow only the
 * `error` string, so call sites re-detect the quota case by matching it.
 * If the server copy ever changes, update this constant in the same commit.
 */
export const AI_QUOTA_MESSAGE = "You've used your 3 free AI generations today."

export function isQuotaError(e: unknown): boolean {
  return e instanceof Error && e.message === AI_QUOTA_MESSAGE
}

/**
 * The 429 upgradeRequired surface (spec §6): a warm invitation, not a dead
 * end. Links to /settings, where the plan section lives. DEC-027: the Button
 * default variant pairs bg-primary with near-black primary-foreground ink.
 */
export function UpgradeCta({
  body,
  className,
}: {
  body?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "panel flex flex-col items-start gap-3 rounded-xl border-primary/30 p-5 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
          <Sparkles aria-hidden className="h-[18px] w-[18px]" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">
            You're out of free generations today
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {body ??
              "Free includes 3 AI generations a day. Student Pro removes the cap."}
          </p>
        </div>
      </div>
      <Button asChild size="sm" className="shrink-0">
        <Link href="/settings">Upgrade to Pro</Link>
      </Button>
    </div>
  )
}
```

- [ ] In `frontend/src/components/ai/explanation-view.tsx`, apply the radius rule. Old (line 8):

```tsx
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6">
```

New:

```tsx
    <div className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6">
```

- [ ] In `frontend/src/components/ai/mindmap-view.tsx`, same rule. Old (line 16):

```tsx
    <div className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-6">
```

New:

```tsx
    <div className="flex flex-col items-center gap-5 rounded-xl border border-border bg-surface p-6">
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Commit:

```bash
git add frontend/src/components/ai/upgrade-cta.tsx frontend/src/components/ai/explanation-view.tsx frontend/src/components/ai/mindmap-view.tsx
git commit -m "feat(ai): UpgradeCta with quota-error detection, re-token AI views

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 8: `/ai` — four-tool page rebuilt warm-editorial, usage meter, upgrade CTA, deck naming

**Files:**

- Modify: `frontend/src/app/(dashboard)/ai/page.tsx` (full rewrite; 390 lines today)

**Interfaces:**

- Consumes: `useAiUsage()` (`AiUsage = { used, limit: number | null, pro, aiReady }`, degraded shape), `useDecks()`, `useGenerateFlashcards()` (input includes `deckTitle?: string` — already in the hook, verified), `useGenerateQuiz()`, `useExplain()`, `useMindMap()`, `useSubjects()`, `Slider` from `@/components/ui/slider` (Plan 01 primitive), `UpgradeCta`/`isQuotaError` (Task 7), async-states kit, `useQueryClient` + `useUser` (to refresh the usage meter after a quota rejection).
- Produces: `/ai` route (URL unchanged). Deck naming per spec §6: flashcards send `deckTitle` (user input or derived); quiz navigates to `/ai/quiz/[id]?name=<derived>` (consumed by Task 9).

**Steps:**

- [ ] Current quota strip being replaced (verbatim, lines 169–190 — the "silently dropped" surface: exhaustion renders only muted text, never an upgrade action):

```tsx
      {/* Quota — free plan only */}
      {usage && !usage.pro ? (
        <div className="panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Daily quota
            </p>
            <p className="readout mt-1 font-display text-2xl font-semibold text-foreground">
              {usage.used}
              <span className="text-base font-medium text-muted-foreground">
                {" "}
                / {usage.limit ?? 3}
              </span>
            </p>
          </div>
          {usage.used >= (usage.limit ?? 3) ? (
            <p className="max-w-[14rem] text-right text-xs text-muted-foreground">
              Come back tomorrow or upgrade to Pro.
            </p>
          ) : null}
        </div>
      ) : null}
```

Replace the entire file with:

```tsx
"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { BrainCircuit, Layers, ListChecks, Sparkles, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { ExplanationView } from "@/components/ai/explanation-view"
import { MindMapView } from "@/components/ai/mindmap-view"
import { isQuotaError, UpgradeCta } from "@/components/ai/upgrade-cta"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import { useSubjects } from "@/hooks/use-subjects"
import { cn } from "@/lib/utils"
import {
  useAiUsage,
  useDecks,
  useExplain,
  useGenerateFlashcards,
  useGenerateQuiz,
  useMindMap,
  type Explanation,
  type MindMap,
} from "@/hooks/use-ai"

type Mode = "flashcards" | "quiz" | "explain" | "mindmap"

const MODES: {
  key: Mode
  label: string
  description: string
  icon: typeof Layers
  generateLabel: string
}[] = [
  {
    key: "flashcards",
    label: "Flashcards",
    description: "Turn your notes into spaced-repetition flashcards.",
    icon: Layers,
    generateLabel: "Generate flashcards",
  },
  {
    key: "quiz",
    label: "Quiz",
    description: "Generate a multiple-choice quiz from your notes.",
    icon: ListChecks,
    generateLabel: "Generate quiz",
  },
  {
    key: "explain",
    label: "Explainer",
    description: "Get a clear, leveled explanation of any topic.",
    icon: Sparkles,
    generateLabel: "Explain it",
  },
  {
    key: "mindmap",
    label: "Mind map",
    description: "Visualize a topic as a branching mind map.",
    icon: BrainCircuit,
    generateLabel: "Build mind map",
  },
]

/**
 * User-visible deck/quiz names (spec §6 last bullet). Verified against the
 * create APIs: flashcards accept `deckTitle` (≤200 chars, optional) so the
 * name is stored; the quiz API accepts no title, so its display name is
 * derived here and carried in the URL — no API change either way.
 */
function deriveName(
  kind: "flashcards" | "quiz",
  subjectName: string | undefined,
  source: string
) {
  if (subjectName)
    return kind === "flashcards"
      ? `${subjectName} flashcards`
      : `${subjectName} quiz`
  const stem = source.trim().split(/\s+/).slice(0, 5).join(" ")
  if (!stem) return kind === "flashcards" ? "Flashcards" : "Quiz"
  return stem.length > 48 ? `${stem.slice(0, 47)}…` : stem
}

export default function AiToolsPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const { user } = useUser()
  const { data: usage } = useAiUsage()
  const { data: subjects } = useSubjects()
  const decks = useDecks()
  const genCards = useGenerateFlashcards()
  const genQuiz = useGenerateQuiz()
  const explain = useExplain()
  const mindmap = useMindMap()

  const [expandedMode, setExpandedMode] = useState<Mode | null>(null)
  const [text, setText] = useState("")
  const [deckTitle, setDeckTitle] = useState("")
  const [count, setCount] = useState(10)
  const [subjectId, setSubjectId] = useState("")
  const [level, setLevel] = useState<"beginner" | "advanced">("beginner")
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [mindMapData, setMindMapData] = useState<MindMap | null>(null)
  // Set when a generate call comes back 429 upgradeRequired — the CTA renders
  // instead of a silent drop (spec §6).
  const [quotaHit, setQuotaHit] = useState(false)

  const pending =
    genCards.isPending ||
    genQuiz.isPending ||
    explain.isPending ||
    mindmap.isPending

  const dailyLimit = usage?.limit ?? 3
  const outOfQuota = Boolean(
    usage && !usage.pro && usage.limit !== null && usage.used >= usage.limit
  )
  const showUpgrade = quotaHit || outOfQuota

  const needsNotes = expandedMode === "flashcards" || expandedMode === "quiz"
  const showsResultInline =
    expandedMode === "explain" || expandedMode === "mindmap"

  function toggleMode(key: Mode) {
    setExpandedMode((current) => (current === key ? null : key))
  }

  async function onGenerate() {
    if (!expandedMode) return
    const min = needsNotes ? 40 : 3
    if (text.trim().length < min) {
      toast.error(
        needsNotes
          ? "Paste at least a paragraph of notes."
          : "Type a topic or paste some notes."
      )
      return
    }
    setExplanation(null)
    setMindMapData(null)
    const subjectName = (subjects ?? []).find((s) => s.id === subjectId)?.name
    try {
      if (expandedMode === "flashcards") {
        const { deckId } = await genCards.mutateAsync({
          sourceText: text,
          deckTitle: (
            deckTitle.trim() || deriveName("flashcards", subjectName, text)
          ).slice(0, 200),
          cardCount: count,
          subjectId: subjectId || null,
        })
        router.push(`/ai/flashcards/${deckId}`)
      } else if (expandedMode === "quiz") {
        const { sessionId } = await genQuiz.mutateAsync({
          sourceText: text,
          questionCount: Math.min(count, 15),
          subjectId: subjectId || null,
        })
        const name = deriveName("quiz", subjectName, text)
        router.push(`/ai/quiz/${sessionId}?name=${encodeURIComponent(name)}`)
      } else if (expandedMode === "explain") {
        const { explanation: exp } = await explain.mutateAsync({
          topic: text,
          level,
        })
        setExplanation(exp)
      } else {
        const { mindmap: map } = await mindmap.mutateAsync({ topic: text })
        setMindMapData(map)
      }
    } catch (e) {
      if (isQuotaError(e)) {
        setQuotaHit(true)
        // The server just counted us out — refresh the meter to 3/3.
        void qc.invalidateQueries({ queryKey: ["ai-usage", user?.id] })
      } else {
        toast.error(e instanceof Error ? e.message : "Generation failed")
      }
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · AI"
        title="Study"
        accent="smarter"
        subtitle="Turn your notes into flashcards, quizzes, explainers, and mind maps."
        actions={
          usage?.pro ? (
            <span className="readout text-xs font-medium text-muted-foreground">
              Pro — unlimited
            </span>
          ) : null
        }
      />

      {/* Usage meter — free plan only */}
      {usage && !usage.pro ? (
        <div className="panel flex flex-col gap-3 rounded-xl px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
              Daily generations
            </p>
            <p className="readout text-sm font-semibold text-foreground">
              {usage.used}
              <span className="font-medium text-muted-foreground">
                {" "}
                / {dailyLimit}
              </span>
            </p>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={dailyLimit}
            aria-valuenow={Math.min(usage.used, dailyLimit)}
            aria-label="AI generations used today"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-[var(--dur-base)] ease-[var(--ease-out)]"
              style={{
                width: `${Math.min(100, (usage.used / dailyLimit) * 100)}%`,
              }}
            />
          </div>
        </div>
      ) : null}

      {showUpgrade ? <UpgradeCta /> : null}

      {/* Tools */}
      <div className="grid gap-4 sm:grid-cols-2">
        {MODES.map((m) => {
          const Icon = m.icon
          const isOpen = expandedMode === m.key
          const modeNeedsNotes = m.key === "flashcards" || m.key === "quiz"
          const modePending =
            isOpen &&
            ((m.key === "flashcards" && genCards.isPending) ||
              (m.key === "quiz" && genQuiz.isPending) ||
              (m.key === "explain" && explain.isPending) ||
              (m.key === "mindmap" && mindmap.isPending))

          if (!isOpen) {
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMode(m.key)}
                className="panel group flex items-start gap-3 rounded-xl p-5 text-left transition-all duration-150 hover:-translate-y-px hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {m.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {m.description}
                  </span>
                </span>
              </button>
            )
          }

          return (
            <Panel
              key={m.key}
              title={m.label}
              headerRight={
                <button
                  type="button"
                  onClick={() => toggleMode(m.key)}
                  aria-label="Collapse"
                  className="text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              }
              className={cn("flex flex-col", "sm:col-span-2")}
              bodyClassName="flex flex-1 flex-col gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <p className="text-sm text-muted-foreground">{m.description}</p>
              </div>

              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  modeNeedsNotes
                    ? "Paste your notes or any text here…"
                    : "Type a topic (e.g. “Newton's laws”) or paste notes…"
                }
                rows={modeNeedsNotes ? 7 : 4}
              />

              {m.key === "flashcards" ? (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="deck-title"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Deck name (optional)
                  </label>
                  <Input
                    id="deck-title"
                    value={deckTitle}
                    onChange={(e) => setDeckTitle(e.target.value)}
                    placeholder="e.g. Thermo unit 2"
                    maxLength={200}
                  />
                </div>
              ) : null}

              {modeNeedsNotes ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      {m.key === "flashcards" ? "Cards" : "Questions"}: {count}
                    </label>
                    <Slider
                      min={3}
                      max={m.key === "flashcards" ? 20 : 15}
                      step={1}
                      value={[Math.min(count, m.key === "flashcards" ? 20 : 15)]}
                      onValueChange={([v]) => setCount(v)}
                      aria-label={
                        m.key === "flashcards"
                          ? "Number of cards"
                          : "Number of questions"
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Subject (optional)
                    </label>
                    <Select
                      value={subjectId || "none"}
                      onValueChange={(v) => setSubjectId(v === "none" ? "" : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {(subjects ?? []).map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : null}

              {m.key === "explain" ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Level
                  </span>
                  {(["beginner", "advanced"] as const).map((l) => (
                    <Button
                      key={l}
                      type="button"
                      size="sm"
                      variant={level === l ? "default" : "secondary"}
                      onClick={() => setLevel(l)}
                      className="capitalize"
                    >
                      {l}
                    </Button>
                  ))}
                </div>
              ) : null}

              <Button onClick={onGenerate} disabled={pending || outOfQuota}>
                <Sparkles className="h-4 w-4" />
                {modePending ? "Generating…" : m.generateLabel}
              </Button>

              {showsResultInline && modePending ? (
                <Skeleton className="h-64 w-full rounded-xl" />
              ) : null}
              {m.key === "explain" && explanation ? (
                <ExplanationView data={explanation} />
              ) : null}
              {m.key === "mindmap" && mindMapData ? (
                <MindMapView data={mindMapData} />
              ) : null}
            </Panel>
          )
        })}
      </div>

      {/* Decks — four states */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-foreground">
            Your flashcard decks
          </h2>
          {decks.data && decks.data.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {decks.data.length} total
            </span>
          ) : null}
        </div>
        {decks.isPending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-5/6 rounded-lg" />
          </div>
        ) : decks.isError || decks.degraded ? (
          <ErrorCard onRetry={() => void decks.refetch()} />
        ) : !decks.data || decks.data.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No decks yet"
            description="Generate your first deck from any paragraph of notes."
            action={{
              label: "Make flashcards",
              onClick: () => setExpandedMode("flashcards"),
            }}
          />
        ) : (
          <div className="panel overflow-hidden rounded-xl">
            <ul className="divide-y divide-border">
              {decks.data.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/ai/flashcards/${d.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {d.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {d.cardCount} cards
                      </p>
                    </div>
                    <Layers className="h-5 w-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/ai`. See the eyebrow/accent header, the usage meter bar filling with use; expand Flashcards → deck-name input + Slider render; generate a deck named "Test deck" → lands on the deck page titled "Test deck"; generate a quiz with a subject selected → URL carries `?name=<subject>%20quiz`. Burn the 3 free generations (or set the DB row count) → the UpgradeCta card renders, the generate button disables, and "Upgrade to Pro" navigates to `/settings`. No toast fires for the quota case.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/ai/page.tsx"
git commit -m "feat(ai): warm-editorial four-tool page with usage meter, upgrade CTA, deck naming

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 9: Flashcard deck + quiz pages — four states, quiz display name

**Files:**

- Modify: `frontend/src/app/(dashboard)/ai/flashcards/[id]/page.tsx` (targeted edits; 143 lines today)
- Modify: `frontend/src/app/(dashboard)/ai/quiz/[id]/page.tsx` (targeted edits; 207 lines today)

**Interfaces:**

- Consumes: `useDeck(id)` / `useQuiz(id)` (degraded shape), `useDeleteDeck()`, `useSubmitQuiz(id)`, `ErrorCard`. The quiz page reads the Task-8 `?name=` param via `window.location.search` in a mount effect (no `useSearchParams`, so no Suspense concern).
- Produces: `/ai/flashcards/[id]` and `/ai/quiz/[id]` routes (URLs unchanged; `?name=` is additive and optional).

**Steps:**

- [ ] In `frontend/src/app/(dashboard)/ai/flashcards/[id]/page.tsx` — widen the destructure. Old (line 17):

```tsx
  const { data: deck, isLoading } = useDeck(id)
```

New:

```tsx
  const { data: deck, isPending, isError, degraded, refetch } = useDeck(id)
```

- [ ] Add the import. Old (line 11):

```tsx
import { useConfirm } from "@/components/shared/confirm-dialog"
```

New:

```tsx
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
```

- [ ] Replace the loading/not-found block. Old (lines 24–41):

```tsx
  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    )
  }
  if (!deck || deck.flashcards.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Deck not found.</p>
      </div>
    )
  }
```

New:

```tsx
  if (isPending) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }
  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/ai")}
        >
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <ErrorCard
          title="Couldn't load this deck"
          onRetry={() => void refetch()}
        />
      </div>
    )
  }
  if (!deck || deck.flashcards.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Deck not found.</p>
      </div>
    )
  }
```

(`useDeck` swallows only 404 into `null` today; post-sweep the shape is `{ data: null, degraded: true }` for 404 — the ErrorCard branch above catches it first, which is the honest merged surface. The plain "Deck not found" branch stays as the final fallback for an empty deck.)

- [ ] Drop the legacy boot class. Old (line 72):

```tsx
      <div className="cr-boot flex items-center justify-between">
```

New:

```tsx
      <div className="flex items-center justify-between">
```

- [ ] In `frontend/src/app/(dashboard)/ai/quiz/[id]/page.tsx` — widen the destructure and add name state. Old (lines 16–20):

```tsx
  const { data: quiz, isLoading } = useQuiz(id)
  const submit = useSubmitQuiz(id)

  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
```

New:

```tsx
  const { data: quiz, isPending, isError, degraded, refetch } = useQuiz(id)
  const submit = useSubmitQuiz(id)

  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  // Display name derived client-side at creation (spec §6) and carried in the
  // URL — the quiz API stores no title. Read via window.location so no
  // Suspense boundary is needed.
  const [quizName, setQuizName] = useState("Quiz")

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("name")
    if (n) setQuizName(n)
  }, [])
```

- [ ] Update the imports for the effect and error card. Old (lines 3–11):

```tsx
import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Check, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { useQuiz, useSubmitQuiz } from "@/hooks/use-ai"
```

New:

```tsx
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Check, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { ErrorCard } from "@/components/shared/async-states"
import { useQuiz, useSubmitQuiz } from "@/hooks/use-ai"
```

- [ ] Replace the loading/not-found block. Old (lines 22–39):

```tsx
  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    )
  }
  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Quiz not found.</p>
      </div>
    )
  }
```

New:

```tsx
  if (isPending) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }
  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => router.push("/ai")}
        >
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <ErrorCard
          title="Couldn't load this quiz"
          onRetry={() => void refetch()}
        />
      </div>
    )
  }
  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">Quiz not found.</p>
      </div>
    )
  }
```

- [ ] Show the derived name in take mode. Old (lines 144–152, note `cr-boot`):

```tsx
      <div className="cr-boot flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <span className="readout text-xs text-muted-foreground">
          {String(current + 1).padStart(2, "0")} /{" "}
          {String(quiz.questions.length).padStart(2, "0")}
        </span>
      </div>
```

New:

```tsx
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push("/ai")}>
          <ArrowLeft className="h-4 w-4" /> AI tools
        </Button>
        <span className="readout text-xs text-muted-foreground">
          {String(current + 1).padStart(2, "0")} /{" "}
          {String(quiz.questions.length).padStart(2, "0")}
        </span>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground">Quiz</p>
        <h1 className="mt-1 truncate font-display text-xl font-semibold tracking-tight text-foreground">
          {quizName}
        </h1>
      </div>
```

- [ ] Also drop `cr-boot` in review mode. Old (lines 47–52):

```tsx
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/ai")}
          className="cr-boot self-start"
        >
```

New:

```tsx
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/ai")}
          className="self-start"
        >
```

- [ ] Update the take-mode progress bar to token timing. Old (lines 154–159):

```tsx
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
```

New:

```tsx
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-[var(--dur-base)] ease-[var(--ease-out)]"
          style={{ width: `${progressPct}%` }}
        />
      </div>
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: from `/ai`, generate a quiz with a subject → the quiz page shows "<Subject> quiz" as its title; answer all and submit → review mode renders correct/incorrect states; visit `/ai/quiz/bogus-id` → "Couldn't load this quiz" with Retry. Open an existing deck → title, flip, prev/next, delete (through the shell ConfirmDialog) all work.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/ai/flashcards/[id]/page.tsx" "frontend/src/app/(dashboard)/ai/quiz/[id]/page.tsx"
git commit -m "feat(ai): deck and quiz pages get four states and quiz display names

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 10: `/ai/chat` — 429 `upgradeRequired` → upgrade CTA, motion polish

**Files:**

- Modify: `frontend/src/app/(dashboard)/ai/chat/page.tsx` (targeted edits; 291 lines today)

**Interfaces:**

- Consumes: raw `fetch("/api/ai/chat")` (kept — streaming, no hook), `UpgradeCta` (Task 7), `ActionConfirm` (unchanged). The chat route's 429 body is ``{ error: `You've hit today's ${limit} free chat messages. Upgrade to Pro for unlimited.`, upgradeRequired: true }`` — because this page fetches raw, it reads the **flag itself**, no string matching.
- Produces: `/ai/chat` route (URL unchanged).

**Steps:**

- [ ] Add the import. Old (lines 9–12):

```tsx
import {
  ActionConfirm,
  type ProposedAction,
} from "@/components/ai/action-confirm"
```

New:

```tsx
import {
  ActionConfirm,
  type ProposedAction,
} from "@/components/ai/action-confirm"
import { UpgradeCta } from "@/components/ai/upgrade-cta"
```

- [ ] Add the state beside the existing pendingAction state. Old (lines 32–34):

```tsx
  const [pendingAction, setPendingAction] = useState<ProposedAction | null>(
    null
  )
```

New:

```tsx
  const [pendingAction, setPendingAction] = useState<ProposedAction | null>(
    null
  )
  // 429 upgradeRequired from the chat route — renders the upgrade CTA in
  // place of a reply instead of being silently dropped (spec §6).
  const [upgradeRequired, setUpgradeRequired] = useState(false)
```

- [ ] Detect the flag in `send()`. Old (lines 94–97):

```tsx
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(j.error || "Something went wrong.")
      }
```

New:

```tsx
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => ({}))) as {
          error?: string
          upgradeRequired?: boolean
        }
        if (j.upgradeRequired) {
          // Quota hit: drop the empty assistant bubble and let the CTA
          // (rendered in the message column) do the talking — no toast.
          setUpgradeRequired(true)
          setMessages(next)
          return
        }
        throw new Error(j.error || "Something went wrong.")
      }
```

- [ ] Render the CTA in the message column, right after the pendingAction block. Old (lines 237–248):

```tsx
              {pendingAction ? (
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <ActionConfirm
                    action={pendingAction}
                    onDone={() => setPendingAction(null)}
                  />
                </div>
              ) : null}
```

New:

```tsx
              {pendingAction ? (
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <ActionConfirm
                    action={pendingAction}
                    onDone={() => setPendingAction(null)}
                  />
                </div>
              ) : null}
              {upgradeRequired ? (
                <UpgradeCta body="Free includes 25 chat messages a day. Student Pro removes the cap." />
              ) : null}
```

- [ ] Drop the legacy boot class from the header row. Old (line 153):

```tsx
      <div className="cr-boot flex items-center justify-between">
```

New:

```tsx
      <div className="flex items-center justify-between">
```

- [ ] Radius rule on the user bubble (DEC-027 already satisfied — `text-primary-foreground` ink on orange). Old (line 216):

```tsx
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
```

New:

```tsx
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
```

- [ ] Reduced-motion on the typing dots. Old (lines 227–231):

```tsx
                        <span className="inline-flex gap-1">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
                        </span>
```

New:

```tsx
                        <span className="inline-flex gap-1">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s] motion-reduce:animate-none" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s] motion-reduce:animate-none" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground motion-reduce:animate-none" />
                        </span>
```

- [ ] Radius rule on the suggestion cards. Old (line 204):

```tsx
                    className="rounded-xl border border-border bg-card/60 p-3 text-left text-sm text-foreground transition-colors duration-150 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
```

New (`rounded-xl` was 0.75rem pre-Plan-01; `rounded-lg` renders that same size now):

```tsx
                    className="rounded-lg border border-border bg-card/60 p-3 text-left text-sm text-foreground transition-colors duration-150 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/ai/chat`, send a message → streams normally. To exercise the 429: burn the 25 free chat messages (or temporarily set `FREE_CHAT_DAILY_LIMIT` low in a scratch env) → the UpgradeCta renders inside the thread, the empty assistant bubble is gone, no error toast, composer stays usable, "Upgrade to Pro" navigates to `/settings`.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/ai/chat/page.tsx"
git commit -m "feat(ai): chat renders 429 upgradeRequired as upgrade CTA

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 11: `/review` — four states + `lib/motion` vocabulary

**Files:**

- Modify: `frontend/src/app/(dashboard)/review/page.tsx` (full rewrite; 248 lines today)

**Interfaces:**

- Consumes: `useReviewQueue()` (degraded shape), `useSubmitReview()`, `AnimatePresence`/`motion`/`useReducedMotion`/`tFast`/`tSlow` re-exported from `@/lib/motion` (Plan 01), `PageHeader` v2, async-states kit.
- Produces: `/review` route (URL unchanged).

**Steps:**

- [ ] Current motion literals being replaced (verbatim — the ad-hoc framer vocab this task retires): line 4 `import { AnimatePresence, motion, useReducedMotion } from "framer-motion"`, line 89 `transition={{ duration: 0.15 }}`, line 115 `transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}`.

Replace the entire file with:

```tsx
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import {
  AnimatePresence,
  motion,
  tFast,
  tSlow,
  useReducedMotion,
} from "@/lib/motion"
import {
  useReviewQueue,
  useSubmitReview,
  type ReviewCard,
  type ReviewGrade,
} from "@/hooks/use-review"

const GRADES: { grade: ReviewGrade; label: string; className: string }[] = [
  {
    grade: 2,
    label: "Again",
    className:
      "border border-destructive/40 bg-transparent text-destructive shadow-none hover:bg-destructive/10",
  },
  {
    grade: 3,
    label: "Hard",
    className: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
  },
  {
    grade: 4,
    label: "Good",
    className: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
  {
    grade: 5,
    label: "Easy",
    className:
      "border border-tertiary/30 bg-tertiary/10 text-tertiary hover:bg-tertiary/20",
  },
]

function CardFace({
  children,
  corner,
  style,
}: {
  children: React.ReactNode
  corner: "front" | "back"
  style?: React.CSSProperties
}) {
  return (
    <div
      className="panel absolute inset-0 flex flex-col items-center justify-center rounded-xl p-8 text-center"
      style={style}
      data-face={corner}
    >
      {children}
    </div>
  )
}

function FlipCard({
  card,
  flipped,
  onFlip,
}: {
  card: ReviewCard
  flipped: boolean
  onFlip: () => void
}) {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) {
    return (
      <button
        type="button"
        onClick={onFlip}
        className="panel flex min-h-[260px] w-full cursor-pointer flex-col items-center justify-center rounded-xl p-8 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <AnimatePresence mode="wait">
          <motion.p
            key={flipped ? "back" : "front"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={tFast}
            className="font-display text-xl font-semibold text-foreground"
          >
            {flipped ? card.back : card.front}
          </motion.p>
        </AnimatePresence>
      </button>
    )
  }

  return (
    <div className="w-full" style={{ perspective: 1400 }}>
      <motion.div
        onClick={onFlip}
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Show question" : "Show answer"}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onFlip()
          }
        }}
        className="relative min-h-[260px] w-full cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={tSlow}
      >
        <CardFace corner="front" style={{ backfaceVisibility: "hidden" }}>
          <p className="font-display text-xl font-semibold text-foreground">
            {card.front}
          </p>
        </CardFace>
        <CardFace
          corner="back"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <p className="font-display text-xl font-semibold text-foreground">
            {card.back}
          </p>
        </CardFace>
      </motion.div>
    </div>
  )
}

export default function ReviewPage() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useReviewQueue()
  const submitReview = useSubmitReview()

  const [queue, setQueue] = useState<ReviewCard[]>([])
  const [initialCount, setInitialCount] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (data && !initialized) {
      setQueue(data)
      setInitialCount(data.length)
      setInitialized(true)
    }
  }, [data, initialized])

  const current = queue[0]
  const doneCount = initialCount - queue.length

  function grade(g: ReviewGrade) {
    if (!current) return
    submitReview.mutate(
      { id: current.id, grade: g },
      {
        onError: () =>
          toast.error("Couldn't save that review. It'll come up again."),
      }
    )
    // "Again" (grade < 3) relearns within this session: send the card to the
    // back of the queue instead of clearing it. The server reads fresh card
    // state on each grade, so re-grading it later stays SM-2-correct.
    setQueue((q) => (g < 3 ? [...q.slice(1), q[0]] : q.slice(1)))
    setFlipped(false)
  }

  const header = (
    <PageHeader
      eyebrow="Study · Review"
      title="Review"
      accent="ritual"
      subtitle="Spaced repetition for the cards you've made."
      actions={
        <StatusLamp
          tone={!current ? "safe" : "live"}
          label={!current ? "Deck clear" : "Reviewing"}
        />
      }
    />
  )

  if (isPending || (!initialized && !isError && !degraded)) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-6">
        {header}
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-6">
        {header}
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      {header}

      {!current ? (
        <EmptyState
          icon={CheckCircle2}
          title="You're all caught up"
          description="No cards due for review right now. Check back tomorrow."
          action={{ label: "Make more cards", onClick: () => router.push("/ai") }}
        />
      ) : (
        <Panel title="Flashcards" bodyClassName="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {doneCount} of {initialCount} cleared
            </span>
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-[var(--dur-base)] ease-[var(--ease-out)]"
                style={{
                  width: `${(doneCount / initialCount) * 100}%`,
                }}
              />
            </div>
          </div>

          <FlipCard
            card={current}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />

          {!flipped ? (
            <p className="text-center text-xs font-medium text-muted-foreground">
              Tap the card to reveal the answer
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {GRADES.map((g) => (
                <Button
                  key={g.grade}
                  type="button"
                  className={g.className}
                  onClick={() => grade(g.grade)}
                >
                  {g.label}
                </Button>
              ))}
            </div>
          )}
        </Panel>
      )}
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/review` with due cards. Flip animates at the slow token (400ms, one curve); grade "Good" → next card, progress bar fills; grade "Again" → card returns later in the session; with an empty queue, "You're all caught up" carries a working "Make more cards" → `/ai`. Toggle OS reduce-motion → the flip becomes a crossfade.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/review/page.tsx"
git commit -m "feat(review): four states and lib/motion vocabulary

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 12: `/focus` — localStorage-persisted timer, `?autostart=1`, celebration after POST

**Files:**

- Modify: `frontend/src/app/(dashboard)/focus/page.tsx` (full rewrite; 267 lines today)

**Interfaces:**

- Consumes: `useSubjects()`, `useStudySessions()` + `getTodayMinutes`, `useLogStudySession()` (mutation, unchanged), shadcn `Select`, `canvas-confetti`.
- Produces: `/focus` route; **`/focus?autostart=1` starts the timer on mount** — the contracts §10.9 obligation consumed by ⌘K `start-focus` (Plan 01) and the Study hub (Task 3). Read via `window.location.search` in a mount effect (no `useSearchParams`, no Suspense boundary needed).

**Steps:**

- [ ] The two defects being fixed, quoted from the current file. Celebration fires before the POST resolves (lines 74–80 — `mutate` is fire-and-forget, then toast+confetti run unconditionally):

```tsx
    if (mode === "work") {
      logSession.mutate(
        { minutes: workMinutes, subjectId: subjectId || null },
        { onError: () => toast.error("Couldn't log this session. Try again.") }
      )
      toast.success(`Nice work! Logged ${workMinutes} min.`)
      fireConfetti()
```

And there is no persistence anywhere — a refresh resets `useState(25 * 60)`.

Replace the entire file with:

```tsx
"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import confetti from "canvas-confetti"
import { Pause, Play, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useLogStudySession,
  useStudySessions,
  getTodayMinutes,
} from "@/hooks/use-study-sessions"
import { cn } from "@/lib/utils"

const PRESETS = [15, 25, 50] as const
const BREAK_MINUTES = 5
const RADIUS = 110
const STROKE = 10
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** localStorage slot for the refresh-proof timer (per device, not per user). */
const STORAGE_KEY = "vespor.focus.v1"

type Mode = "work" | "break"

type PersistedTimer = {
  mode: Mode
  workMinutes: number
  subjectId: string
  running: boolean
  secondsLeft: number
  /** Wall-clock ms the running segment ends at; 0 when paused. */
  endTime: number
}

function formatTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  // canvas-confetti parses hex only — these mirror the light values of
  // --subject-1/2/3 (see contracts §5.1); update together if the palette moves.
  confetti({
    particleCount: 90,
    spread: 70,
    startVelocity: 35,
    origin: { y: 0.6 },
    colors: ["#C4501F", "#D98324", "#3E8E68"],
  })
}

export default function FocusPage() {
  const { data: subjects } = useSubjects()
  const { data: sessions } = useStudySessions()
  const logSession = useLogStudySession()

  const [workMinutes, setWorkMinutes] = useState<number>(25)
  const [subjectId, setSubjectId] = useState("")
  const [mode, setMode] = useState<Mode>("work")
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  // localStorage restore happens once on mount; the write-through effect is
  // gated on this so the initial render can't clobber a saved session.
  const [hydrated, setHydrated] = useState(false)

  const totalSeconds = (mode === "work" ? workMinutes : BREAK_MINUTES) * 60
  const progress = 1 - secondsLeft / totalSeconds
  const dashOffset = CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)))
  const todayMinutes = getTodayMinutes(sessions)

  // Guards re-entrant completion: StrictMode double-invokes effects in dev,
  // and this makes sure a single 0-tick only completes the session once.
  const completingRef = useRef(false)
  // Wall-clock target the current segment ends at. The countdown derives from
  // this rather than counting ticks, so a throttled/backgrounded tab still
  // ends on real time instead of drifting.
  const endTimeRef = useRef(0)
  // ?autostart=1 is honored exactly once per mount.
  const autostartRef = useRef(false)

  const completeSession = useCallback(() => {
    if (completingRef.current) return
    completingRef.current = true

    setRunning(false)

    if (mode === "work") {
      // Celebration fires ONLY after the POST resolves (spec §6) — a failed
      // log must never toast success or throw confetti.
      logSession.mutate(
        { minutes: workMinutes, subjectId: subjectId || null },
        {
          onSuccess: () => {
            toast.success(`Nice work! Logged ${workMinutes} min.`)
            fireConfetti()
          },
          onError: () =>
            toast.error("Couldn't log this session. Try again."),
        }
      )
      setMode("break")
      setSecondsLeft(BREAK_MINUTES * 60)
      // Running stays true across the work→break hand-off, so the live
      // interval won't re-anchor on its own — point it at the break's end.
      endTimeRef.current = Date.now() + BREAK_MINUTES * 60 * 1000
      setRunning(true)
    } else {
      toast("Break's over — ready for another round?")
      setMode("work")
      setSecondsLeft(workMinutes * 60)
    }

    completingRef.current = false
  }, [mode, workMinutes, subjectId, logSession])

  // ── Refresh-proof timer: restore once on mount (spec §6) ───────────────
  useEffect(() => {
    let saved: PersistedTimer | null = null
    try {
      saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) ?? "null"
      ) as PersistedTimer | null
    } catch {
      saved = null
    }
    if (saved) {
      setMode(saved.mode)
      setWorkMinutes(saved.workMinutes)
      setSubjectId(saved.subjectId)
      if (saved.running && saved.endTime > Date.now()) {
        // Mid-run refresh: re-anchor to the saved wall-clock end.
        endTimeRef.current = saved.endTime
        setSecondsLeft(
          Math.max(0, Math.round((saved.endTime - Date.now()) / 1000))
        )
        setRunning(true)
      } else if (saved.running && saved.endTime <= Date.now()) {
        // The segment finished while the tab was gone — the zero-tick effect
        // below completes it (logs the work, rolls to the next segment).
        setSecondsLeft(0)
      } else {
        setSecondsLeft(saved.secondsLeft)
      }
    }
    setHydrated(true)
  }, [])

  // ── Write-through persistence ──────────────────────────────────────────
  useEffect(() => {
    if (!hydrated) return
    const snapshot: PersistedTimer = {
      mode,
      workMinutes,
      subjectId,
      running,
      secondsLeft,
      endTime: running ? endTimeRef.current : 0,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    } catch {
      // Storage may be full or blocked — persistence is best-effort.
    }
    // secondsLeft is deliberately NOT a dependency: while running, endTime is
    // the source of truth (persisting 4×/s adds nothing), and every pause or
    // reset flips `running`, which re-snapshots the frozen secondsLeft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, mode, workMinutes, subjectId, running])

  // ── /focus?autostart=1 (⌘K "Start focus session", Study hub CTA) ───────
  // Read via window.location so no Suspense boundary is needed; honored once,
  // after restore, so it resumes a saved segment rather than clobbering it.
  useEffect(() => {
    if (!hydrated || autostartRef.current) return
    autostartRef.current = true
    const params = new URLSearchParams(window.location.search)
    if (params.get("autostart") === "1") setRunning(true)
  }, [hydrated])

  useEffect(() => {
    if (!running) return
    // Anchor to wall-clock at the moment the run starts (unless a mid-run
    // hand-off, e.g. work→break or a restored session, already set the
    // target), then derive the remaining seconds each tick so background
    // throttling can't slow it down.
    if (endTimeRef.current <= Date.now()) {
      endTimeRef.current = Date.now() + secondsLeft * 1000
    }
    const id = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.round((endTimeRef.current - Date.now()) / 1000)
      )
      setSecondsLeft(remaining)
    }, 250)
    return () => clearInterval(id)
    // secondsLeft is intentionally snapshotted only at run-start, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  useEffect(() => {
    if (hydrated && secondsLeft === 0) completeSession()
  }, [hydrated, secondsLeft, completeSession])

  function selectPreset(minutes: number) {
    if (running) return
    setWorkMinutes(minutes)
    if (mode === "work") setSecondsLeft(minutes * 60)
  }

  function toggleRunning() {
    // Pausing clears the target so resume re-anchors from the frozen seconds
    // (otherwise a paused stretch would be silently counted against the timer).
    if (running) endTimeRef.current = 0
    setRunning((r) => !r)
  }

  function reset() {
    setRunning(false)
    endTimeRef.current = 0
    setSecondsLeft(totalSeconds)
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Focus"
        title="Focus"
        accent="deeply"
        subtitle="A quiet timer for deep work — it survives a refresh."
        actions={
          <StatusLamp
            tone={running ? (mode === "work" ? "live" : "safe") : "idle"}
            label={
              running ? (mode === "work" ? "Focusing" : "On break") : "Paused"
            }
          />
        }
      />

      <Panel
        title="Pomodoro timer"
        bodyClassName="flex flex-col items-center gap-6 p-6 sm:p-8"
      >
        <div className="relative flex h-64 w-64 items-center justify-center">
          <svg viewBox="0 0 240 240" className="h-64 w-64 -rotate-90">
            <circle
              cx={120}
              cy={120}
              r={RADIUS}
              strokeWidth={STROKE}
              className="fill-none stroke-border"
            />
            <circle
              cx={120}
              cy={120}
              r={RADIUS}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className={cn(
                "fill-none transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none",
                mode === "work" ? "stroke-primary" : "stroke-tertiary"
              )}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="readout font-display text-6xl font-semibold text-foreground">
              {formatTime(secondsLeft)}
            </span>
            <span className="mt-1.5 text-xs font-medium text-muted-foreground">
              {mode === "work" ? "Focus" : "Break"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="icon"
            className="h-14 w-14 rounded-full"
            onClick={toggleRunning}
            aria-label={running ? "Pause" : "Start"}
          >
            {running ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6" />
            )}
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="h-11 w-11 rounded-full"
            onClick={reset}
            aria-label="Reset"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex w-full flex-col gap-4 border-t border-border pt-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Work length
            </span>
            <div className="flex gap-2">
              {PRESETS.map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={workMinutes === m ? "default" : "secondary"}
                  disabled={running}
                  onClick={() => selectPreset(m)}
                >
                  {m} min
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Subject (optional)
            </label>
            <Select
              value={subjectId || "none"}
              onValueChange={(v) => setSubjectId(v === "none" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="No subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No subject</SelectItem>
                {(subjects ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Panel>

      <Panel bodyClassName="flex items-center justify-between px-5 py-4">
        <span className="text-xs font-medium text-muted-foreground">
          Logged today
        </span>
        <span className="readout font-display text-2xl font-semibold text-foreground">
          {todayMinutes} min
        </span>
      </Panel>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification, in order:
  1. Open `http://localhost:3000/focus`, start a 25-min session, wait ~10s, **refresh** — the timer resumes at the correct remaining time, still running.
  2. Pause at some value, refresh — it restores paused at that value.
  3. Open `http://localhost:3000/focus?autostart=1` — the timer is running on arrival.
  4. Set a 15-min preset, then in DevTools run `localStorage.setItem("vespor.focus.v1", JSON.stringify({ mode: "work", workMinutes: 15, subjectId: "", running: true, secondsLeft: 2, endTime: Date.now() + 2000 }))` and reload; when it hits 0:00, watch the Network tab: the success toast and confetti appear **after** `POST /api/study-sessions` returns 2xx, then the break starts. With the network offline, only the error toast fires — no confetti.
  5. "Logged today" increments after the session posts.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/focus/page.tsx"
git commit -m "feat(focus): refresh-proof timer, autostart param, celebrate only after POST

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 13: `/toolbox` polish + full correctness bar

**Files:**

- Modify: `frontend/src/app/(dashboard)/toolbox/page.tsx` (header only; 77 lines today)

**Interfaces:**

- Consumes: `PageHeader` v2. The five reference components (`AsciiTable`, `BigO`, `Resistor`, `SiPrefixes`, `UnitConverter`) and the Tabs layout are kept untouched — they are static references with no data hooks, so the four-state rule does not apply.
- Produces: `/toolbox` route (URL unchanged).

**Steps:**

- [ ] Update the header. Old (lines 16–19):

```tsx
      <PageHeader
        title="Toolbox"
        subtitle="Quick engineering references — no lookups, no leaving the app."
      />
```

New:

```tsx
      <PageHeader
        eyebrow="Study · Toolbox"
        title="Toolbox"
        accent="at hand"
        subtitle="Quick engineering references — no lookups, no leaving the app."
      />
```

- [ ] Sweep check — no legacy vocab or oversized radii remain anywhere this plan owns (expected: zero output):

```bash
grep -rn "cr-boot\|tick-corners\|rounded-2xl\|rounded-3xl\|vespor-range" "frontend/src/app/(dashboard)/study" "frontend/src/app/(dashboard)/notes" "frontend/src/app/(dashboard)/files" "frontend/src/app/(dashboard)/ai" "frontend/src/app/(dashboard)/review" "frontend/src/app/(dashboard)/focus" "frontend/src/app/(dashboard)/toolbox" frontend/src/components/study frontend/src/components/notes frontend/src/components/ai frontend/src/components/toolbox
```

- [ ] Run the full correctness bar (from repo root; this is the bar — there is no test suite):

```bash
npm run lint
cd frontend && npx tsc --noEmit && cd ..
npm run build
```

All three expected clean.

- [ ] Manual smoke pass on the dev server, one screen each: `/study` (five sections, links out), `/notes` (search + empty states), a note editor (autosave lamp), `/files` (meter + upload), `/ai` (meter, tools, decks), `/ai/chat` (stream), `/review` (flip + grade), `/focus` (refresh-proof), `/toolbox` (tabs). Then keyboard-only: tab through `/study` and `/ai` — every interactive element reachable with a visible focus ring.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/toolbox/page.tsx"
git commit -m "feat(toolbox): PageHeader v2 with editorial accent

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

## Deferred / recorded (not in this plan)

- **`useAiDecks` contract name** — consumed as `useDecks` (the real `use-ai.ts` export; hooks are Plan-01-owned). Recorded in Global Constraints; zero behavioral difference.
- **Explainer/mindmap persistence** — spec §9 explicitly post-beta; results stay ephemeral page state.
- **Confetti colors stay hex literals** — canvas-confetti parses hex only; the three values mirror `--subject-1/2/3` light values and are commented as such (the no-hardcoded-hex convention governs CSS/Tailwind surfaces, not canvas APIs).
- **`components/dashboard/study-heatmap.tsx` shim removal** — belongs to the post-rebuild sweep, once Plan 02's dashboard rewrite drops the old import (contracts §10.9).
- **Community upload upgrade-link** (spec §6) — Plan 06's file territory (`src/components/community/`), not this plan's.
