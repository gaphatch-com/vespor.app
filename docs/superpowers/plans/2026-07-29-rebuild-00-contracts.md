# Rebuild 00 — Shared Contracts (LAW)

**Date:** 2026-07-29 · **Spec:** `docs/superpowers/specs/2026-07-29-frontend-rebuild-design.md`
**Audience:** the 7 plan authors of the frontend rebuild. Everything in this file is **binding**. If your plan needs something this file doesn't grant, you escalate to this document first — you do not improvise, and you do not touch files §10 assigns to another plan.

Conventions in every code block below are the repo's Prettier settings: **no semicolons, double quotes, 2-space indent, trailingComma es5**. All paths are relative to `frontend/` unless they start with `docs/`.

Execution order: **Plan 01 lands first, alone.** Plans 02–07 run in parallel after Plan 01 is merged, each rebased on it. See §10.

---

## 1. `lib/motion.ts` — the one motion vocabulary

New file, owned by Plan 01. This replaces all five legacy vocabularies (`v2-*`, `vespor-*`, `cr-boot`, `register-*`, ad-hoc framer props). Rebuilt surfaces import from here and **never** write inline `transition={{ duration: … }}` literals or new `@keyframes`.

Complete file contents:

```ts
import type { Transition, Variants } from "framer-motion"

// Re-export so components import everything motion-related from one place.
export { useReducedMotion, AnimatePresence, motion } from "framer-motion"

/**
 * The motion system: three durations, one easing. Mirrored as CSS vars in
 * globals.css (--dur-fast/--dur-base/--dur-slow, --ease-out) for the CSS
 * micro-interactions (hover, press, tick fills, checkbox).
 *
 *   fast 150ms — enters, hovers, palette/dropdown settles
 *   base 250ms — list add/remove/reorder, tab panes, sheet/dialog presence
 *   slow 400ms — one-off hero/gauge reveals only
 */
export const DUR = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
} as const

/** The single easing curve (ease-out-quint family). Never use another. */
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** Same curve for hand-written CSS. */
export const EASE_CSS = "cubic-bezier(0.22, 1, 0.36, 1)"

export const tFast: Transition = { duration: DUR.fast, ease: EASE }
export const tBase: Transition = { duration: DUR.base, ease: EASE }
export const tSlow: Transition = { duration: DUR.slow, ease: EASE }

/** Route-level enter (PageTransition). Enter-only — no exit wait, ever. */
export const pageEnter: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: tFast },
}

/** One list row. Pair with `listStagger` on the parent. */
export const listItem: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: tBase },
  exit: { opacity: 0, transition: tFast },
}

/** Parent container for staggered list entrances (30ms per child). */
export const listStagger: Variants = {
  animate: { transition: { staggerChildren: 0.03 } },
}

/** Overlay/sheet/dialog presence (used with AnimatePresence). */
export const presence: Variants = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1, transition: tBase },
  exit: { opacity: 0, scale: 0.98, transition: tFast },
}

/**
 * Reduced-motion helper: pass framer props through only when motion is
 * allowed. `useReducedMotion()` returns boolean | null; null means "unknown"
 * and is treated as motion-allowed (matches current app behavior).
 *
 *   const reduce = useReducedMotion()
 *   <motion.li {...motionSafe(reduce, { variants: listItem })} />
 */
export function motionSafe<T>(
  reduceMotion: boolean | null | undefined,
  value: T
): T | undefined {
  return reduceMotion ? undefined : value
}
```

CSS side (added to `globals.css` `:root` by Plan 01 — see §5):

```css
--dur-fast: 150ms;
--dur-base: 250ms;
--dur-slow: 400ms;
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
```

Rules:

- CSS micro-interactions write `transition: color var(--dur-fast) var(--ease-out)` — never hardcoded `0.15s ease`.
- Every framer usage passes through `useReducedMotion()` + `motionSafe()` (or early-returns children, as `PageTransition` does today). Every new CSS animation gets a `@media (prefers-reduced-motion: reduce)` block.
- No `<MotionConfig>` wrapper — the per-component pattern is the contract.
- The legacy `@keyframes`/classes in `globals.css` are Plan 01's to prune per §5; no plan may add new ones.

---

## 2. `nav.ts` v2 — five destinations, one source

`src/lib/nav.ts` is rewritten by Plan 01. `NavGroup` and `navGroupOrder` are **deleted** (5 flat items need no groups). Settings leaves primary nav (user menu + ⌘K only).

Complete file contents:

```ts
import {
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  Library,
  ListChecks,
  MessageSquare,
  Settings,
  Sparkles,
  Sun,
  Timer,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  /** Route prefixes (beyond `href`) that keep this destination active. */
  match?: string[]
  /** Owning destination label — palette subtitle for secondary pages. */
  section?: string
}

/**
 * THE five destinations. This array drives BOTH the desktop rail and the
 * mobile bottom bar — neither may hardcode its own list (the old bottom-nav
 * capsule is the bug this kills). Order here = desktop rail order.
 */
export const navItems: NavItem[] = [
  {
    label: "Today",
    href: "/dashboard",
    icon: Sun,
    match: ["/planner", "/digest"],
  },
  {
    label: "Study",
    href: "/study",
    icon: BookOpen,
    match: ["/notes", "/files", "/ai", "/review", "/focus", "/toolbox"],
  },
  { label: "Subjects", href: "/subjects", icon: GraduationCap },
  {
    label: "Life",
    href: "/life",
    icon: CalendarCheck,
    match: ["/tasks", "/timetable", "/attendance", "/marks"],
  },
  { label: "Library", href: "/community", icon: Library },
]

/**
 * Secondary destinations — NOT rendered in the rail or bottom bar. They feed
 * the ⌘K palette's "Go to" hits and the topbar section label, so every page
 * that kept its URL stays reachable by name. Habits' href is palette-only
 * (query strings never match a pathname).
 */
export const secondaryDestinations: NavItem[] = [
  { label: "Notes", href: "/notes", icon: FileText, section: "Study" },
  { label: "Files", href: "/files", icon: FolderOpen, section: "Study" },
  { label: "AI Tools", href: "/ai", icon: Sparkles, section: "Study" },
  {
    label: "Ask Vespor",
    href: "/ai/chat",
    icon: MessageSquare,
    section: "Study",
  },
  { label: "Review", href: "/review", icon: Layers, section: "Study" },
  { label: "Focus", href: "/focus", icon: Timer, section: "Study" },
  { label: "Toolbox", href: "/toolbox", icon: Wrench, section: "Study" },
  { label: "Tasks", href: "/tasks", icon: CheckSquare, section: "Life" },
  {
    label: "Habits",
    href: "/life?view=habits",
    icon: ListChecks,
    section: "Life",
  },
  {
    label: "Timetable",
    href: "/timetable",
    icon: CalendarDays,
    section: "Life",
  },
  {
    label: "Attendance",
    href: "/attendance",
    icon: CalendarCheck,
    section: "Life",
  },
  { label: "Marks", href: "/marks", icon: GraduationCap, section: "Life" },
  { label: "Settings", href: "/settings", icon: Settings, section: "Account" },
]

function longestMatch(pathname: string, items: NavItem[]): NavItem | null {
  let best: NavItem | null = null
  let bestLen = 0
  for (const item of items) {
    for (const prefix of [item.href, ...(item.match ?? [])]) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        if (prefix.length > bestLen) {
          best = item
          bestLen = prefix.length
        }
      }
    }
  }
  return best
}

/** Which of the 5 destinations is lit — rail + bottom bar use ONLY this. */
export function activePrimary(pathname: string): NavItem | null {
  return longestMatch(pathname, navItems)
}

/** Most specific known destination — topbar section label uses this. */
export function activeDestination(pathname: string): NavItem | null {
  return longestMatch(pathname, [...navItems, ...secondaryDestinations])
}
```

Binding derivation rules:

- **Desktop rail** (Plan 01, `sidebar.tsx`/`sidebar-nav.tsx`): renders `navItems` in array order, icons + labels always visible, no collapse mode. `sidebarCollapsed`, ⌘B, and the mobile hamburger/sheet all retire; `src/store/app-store.ts` is deleted (its only state was sidebar UI).
- **Mobile bottom bar** (Plan 01, `bottom-nav.tsx`): renders the same 5 items derived as `[navItems[1], navItems[2], navItems[0], navItems[3], navItems[4]]` — i.e. **Study · Subjects · Today (center, raised slot) · Life · Library**. No hardcoded slot arrays.
- Active state everywhere = `activePrimary(pathname)`; topbar label = `activeDestination(pathname)?.label ?? "Vespor"`.
- `/planner` and `/digest` remain in `match` even after they become redirects (harmless, and correct during the transition window).

---

## 3. Degraded-data contract — every read hook exposes `degraded: boolean`

Hooks keep swallowing 401/404/503 (guarded-services convention, hard constraint §10.2–3 of the spec) — but the swallow now travels with a flag so surfaces can render an error card instead of a false empty.

### 3.1 The shared helper — `lib/degraded.ts` (new, Plan 01)

Complete file contents:

```ts
/**
 * Guarded-fetch envelope. 401/404/503 are swallowed into `fallback` (the app
 * must build and run with zero service keys), but the swallow is FLAGGED so
 * surfaces can tell "you have no tasks" apart from "the service is down".
 * Any other non-2xx still throws — that is TanStack Query's isError path.
 */
export type Degradable<T> = { data: T; degraded: boolean }

export async function fetchDegradable<T>(
  url: string,
  fallback: T,
  init?: RequestInit
): Promise<Degradable<T>> {
  const res = await fetch(url, init)
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return { data: fallback, degraded: true }
  }
  if (!res.ok) throw new Error(`Request failed (${res.status}): ${url}`)
  return { data: (await res.json()) as T, degraded: false }
}
```

### 3.2 The hook conversion pattern — worked example (`use-tasks.ts`)

Current code (verbatim from `src/hooks/use-tasks.ts`):

```ts
async function fetchTasks(): Promise<Task[]> {
  const res = await fetch("/api/tasks")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load tasks")
  return res.json()
}

export function useTasks() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["tasks", user?.id],
    queryFn: fetchTasks,
    staleTime: 60 * 1000,
  })
}
```

Becomes:

```ts
import { fetchDegradable, type Degradable } from "@/lib/degraded"

async function fetchTasks(): Promise<Degradable<Task[]>> {
  return fetchDegradable<Task[]>("/api/tasks", [])
}

export function useTasks() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["tasks", user?.id],
    queryFn: fetchTasks,
    staleTime: 60 * 1000,
  })
  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
```

Binding rules:

1. **Query keys do not change.** They keep embedding the Clerk `user?.id` exactly as today (only the cached value's shape changes, which is invisible outside the hook).
2. The returned object spreads the full TanStack result, then **overrides `data`** with the unwrapped value and **adds `degraded`**. Call sites keep reading `data`, `isPending`, `isError`, `refetch` unchanged; `data`'s type is unchanged (`T | undefined`).
3. **Mutation hooks are untouched** — invalidation keys, semantics, everything (e.g. `useMarkAttendance` still invalidates the whole `["attendance", user?.id]` tree).
4. `staleTime`/`gcTime`/`enabled` options are preserved verbatim per hook.
5. Special case `use-user.ts`: `fetchCurrentUser` returns `{ data: null, degraded: true }` on 401/404/503 — signed-out still reads as `data === null`, and only shell-level gates may interpret `useUser().degraded` (a signed-out visitor is not an error).
6. **Every read hook in `src/hooks/` converts in one sweep (Plan 01):** `use-ai.ts`, `use-attendance.ts` (`useAttendance`, `useAttendanceSummary`, `useUnmarkedSessions`), `use-class-slots.ts`, `use-community.ts`, `use-digest.ts` (`useDigest`, `useNotificationPrefs`), `use-files.ts`, `use-formulas.ts`, `use-habits.ts`, `use-marks.ts` (`useMarks`, `useGradeScales`), `use-modules.ts`, `use-notes.ts` (`useNotes`, `useNote`), `use-review.ts`, `use-study-sessions.ts`, `use-subjects.ts`, `use-tasks.ts`, `use-telegram.ts`, `use-user.ts`, `use-whatsapp.ts`.
7. Surface rule: `degraded === true` renders `<ErrorCard onRetry={() => void refetch()} />` (§4). Never an empty state.

---

## 4. Four-state rendering kit — `components/shared/async-states.tsx`

New file, owned by Plan 01. `EmptyState` **already exists** at `components/shared/empty-state.tsx` with the props below — it is kept as-is (dozens of call sites) and re-exported here so every rebuilt surface imports all four states from one module. `empty-state.tsx` itself is **frozen** (no plan edits it).

Existing `EmptyState` props (verbatim, unchanged — this is the `{icon, title, body, cta}` contract, under the repo's established names `description`/`action`):

```ts
export interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: { label: string; onClick: () => void }
  /** "ticket" (default) is a dashed-border card; "row" is a slimmer
   * treatment for use inside a table's colspan empty-state cell. */
  variant?: "ticket" | "row"
  className?: string
}
```

Complete `async-states.tsx` contents:

```tsx
"use client"

import { AlertTriangle, RotateCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export {
  EmptyState,
  type EmptyStateProps,
} from "@/components/shared/empty-state"

/**
 * Loading state. Page-level default is 4 rows; hub sections pass rows={2}.
 * Shapes are generic on purpose — skeletons that mimic exact layouts rot.
 */
export function PageSkeleton({
  rows = 4,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn("space-y-3", className)}
      role="status"
      aria-label="Loading"
    >
      <Skeleton className="h-8 w-48" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-xl" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  )
}

/**
 * Error state — rendered when a hook reports `isError` OR `degraded`.
 * Never rendered as an empty state; never rendered without a retry.
 */
export function ErrorCard({
  onRetry,
  title = "Couldn't load this",
  body = "Something went wrong on our side — your data is safe.",
  className,
}: {
  onRetry: () => void
  title?: string
  body?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "panel flex flex-col items-center gap-3 rounded-xl px-6 py-10 text-center",
        className
      )}
    >
      <AlertTriangle aria-hidden className="h-5 w-5 text-caution" />
      <p className="font-display text-base font-semibold text-foreground">
        {title}
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
      <Button size="sm" variant="outline" onClick={onRetry} className="mt-1">
        <RotateCw aria-hidden className="mr-1.5 h-3.5 w-3.5" />
        Retry
      </Button>
    </div>
  )
}
```

The canonical four-state order, on every data surface (page or hub section):

```tsx
const { data: tasks, isPending, isError, degraded, refetch } = useTasks()

if (isPending) return <PageSkeleton />
if (isError || degraded) return <ErrorCard onRetry={() => void refetch()} />
if (!tasks || tasks.length === 0)
  return (
    <EmptyState
      icon={CheckSquare}
      title="No tasks yet"
      description="Deadlines you add land here, ranked by due date."
      action={{ label: "New task", onClick: openNewTask }}
    />
  )
return <TaskList tasks={tasks} />
```

Rules: skeleton → error → empty → content, in that order, no exceptions; every `EmptyState` on a primary surface carries a real `action`; AI 429 `upgradeRequired` payloads render an upgrade CTA (Plan 04), not silence.

---

## 5. Token additions & changes (`globals.css` + `tailwind.config.ts`) — Plan 01 only

### 5.1 Subject color pairs

The 6 hardcoded hex in `subject-dialog.tsx` (`#C4501F #D98324 #3E8E68 #7C5CC4 #C93D6B #3B77C2`) become token pairs. Light values are the exact HSL conversions of those hex; dark values are lifted for the warm-black canvas (same pattern as the existing `--chart-*` pairs).

Added to `:root` in `globals.css`:

```css
/* Motion tokens — lib/motion.ts mirrors these. */
--dur-fast: 150ms;
--dur-base: 250ms;
--dur-slow: 400ms;
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);

/* Subject palette — 6 token pairs. Stored Subject.color value is the KEY
   ("subject-1"…"subject-6"); legacy hex maps via lib/subject-colors.ts. */
--subject-1: 18 73% 45%; /* ember    (#C4501F) */
--subject-2: 31 72% 50%; /* amber    (#D98324) */
--subject-3: 152 39% 40%; /* green    (#3E8E68) */
--subject-4: 258 47% 56%; /* violet   (#7C5CC4) */
--subject-5: 340 56% 51%; /* rose     (#C93D6B) */
--subject-6: 213 53% 50%; /* blue     (#3B77C2) */
```

Added to `.dark`:

```css
--subject-1: 18 78% 60%;
--subject-2: 31 75% 60%;
--subject-3: 152 40% 52%;
--subject-4: 258 52% 68%;
--subject-5: 340 60% 64%;
--subject-6: 213 60% 62%;
```

`--chart-1..6` keep their existing values in both modes (they are the data-viz palette; subjects now have their own).

### 5.2 `tailwind.config.ts` additions (inside `theme.extend.colors`)

```ts
chart: {
  1: "hsl(var(--chart-1))",
  2: "hsl(var(--chart-2))",
  3: "hsl(var(--chart-3))",
  4: "hsl(var(--chart-4))",
  5: "hsl(var(--chart-5))",
  6: "hsl(var(--chart-6))",
},
subject: {
  1: "hsl(var(--subject-1))",
  2: "hsl(var(--subject-2))",
  3: "hsl(var(--subject-3))",
  4: "hsl(var(--subject-4))",
  5: "hsl(var(--subject-5))",
  6: "hsl(var(--subject-6))",
},
```

(This yields `bg-subject-1`, `text-chart-3`, `bg-subject-4/10`, etc.)

### 5.3 `lib/subject-colors.ts` (new, Plan 01) — the migration shim

The subjects API validates `color` as `z.string().trim().max(30)` (verified in `app/api/subjects/route.ts:46` and `[id]/route.ts:14`), so token keys are storable **with zero API change**. New writes store the key; reads map legacy hex display-side. No DB migration.

Complete file contents:

```ts
export type SubjectColorKey =
  | "subject-1"
  | "subject-2"
  | "subject-3"
  | "subject-4"
  | "subject-5"
  | "subject-6"

export const SUBJECT_COLOR_KEYS: SubjectColorKey[] = [
  "subject-1",
  "subject-2",
  "subject-3",
  "subject-4",
  "subject-5",
  "subject-6",
]

/** Hex values stored in Subject.color before the token migration (DEC-039). */
const LEGACY_HEX: Record<string, SubjectColorKey> = {
  "#C4501F": "subject-1",
  "#D98324": "subject-2",
  "#3E8E68": "subject-3",
  "#7C5CC4": "subject-4",
  "#C93D6B": "subject-5",
  "#3B77C2": "subject-6",
}

/**
 * Display-side migration shim. Accepts whatever the DB holds — a token key,
 * a legacy palette hex, null, or garbage — and always answers with a key.
 * DB rows are never rewritten; only NEW writes store the key.
 */
export function subjectColorKey(
  stored: string | null | undefined
): SubjectColorKey {
  if (!stored) return "subject-1"
  if (/^subject-[1-6]$/.test(stored)) return stored as SubjectColorKey
  return LEGACY_HEX[stored.toUpperCase()] ?? "subject-1"
}

/** For inline styles (SVG fills, recharts cells, style={{ background }}). */
export function subjectColorVar(stored: string | null | undefined): string {
  return `hsl(var(--${subjectColorKey(stored)}))`
}

/* Static class maps — Tailwind's scanner cannot see computed class names,
   so every consumer goes through these, never a template literal. */
export const SUBJECT_BG: Record<SubjectColorKey, string> = {
  "subject-1": "bg-subject-1",
  "subject-2": "bg-subject-2",
  "subject-3": "bg-subject-3",
  "subject-4": "bg-subject-4",
  "subject-5": "bg-subject-5",
  "subject-6": "bg-subject-6",
}

export const SUBJECT_TEXT: Record<SubjectColorKey, string> = {
  "subject-1": "text-subject-1",
  "subject-2": "text-subject-2",
  "subject-3": "text-subject-3",
  "subject-4": "text-subject-4",
  "subject-5": "text-subject-5",
  "subject-6": "text-subject-6",
}
```

Rule for all plans: **no component renders `subject.color` raw** — every use goes through `subjectColorKey`/`subjectColorVar`/the class maps. `SubjectDialog` (Plan 03) writes keys and renders swatches via `SUBJECT_BG`.

### 5.4 Radius tokenization

`tailwind.config.ts` `borderRadius` becomes (note the added `xl`):

```ts
borderRadius: {
  xl: "calc(var(--radius) + 0.25rem)",
  lg: "var(--radius)",
  md: "calc(var(--radius) - 2px)",
  sm: "calc(var(--radius) - 4px)",
},
```

With `--radius: 0.75rem`, `rounded-xl` = 1rem — the exact size `rounded-2xl` used to render. Mechanical rewrite rule, applied by each plan to every file it rebuilds (Plan 01 applies it to the files it owns):

| Old static class | New class | Rendered size (unchanged) |
| --- | --- | --- |
| `rounded-xl` | `rounded-lg` | 0.75rem |
| `rounded-2xl` | `rounded-xl` | 1rem |
| `rounded-3xl` | `rounded-xl` | 1rem (deliberate flatten) |
| `rounded-full`, `rounded-md`, `rounded-sm`, `rounded-lg` | unchanged | — |

Any `rounded-2xl`/`rounded-3xl` remaining in rebuilt code is a review-blocking defect.

### 5.5 One card voice — `.panel` canonical + shadcn Card re-token

**The canonical card is `.panel` + `rounded-xl`** (1rem post-§5.4). `.panel` in `globals.css` stays exactly as it is (bg `--card`, hairline `--border`, warm shadow, dark inset). shadcn `Card` is re-tokened by Plan 01 so both voices render identically — only the base `Card` div changes in `components/ui/card.tsx`:

```tsx
const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("panel rounded-xl text-card-foreground", className)}
    {...props}
  />
))
```

(`CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter` unchanged.) Rebuilt surfaces may use either `<Card>` or `<div className="panel rounded-xl">`; they may **not** hand-roll `border bg-card shadow` combinations.

### 5.6 Other `globals.css` rulings (Plan 01)

- **Kept verbatim:** `:root`/`.dark` token blocks (plus §5.1 additions), `.glass`, `.safe-top`/`.safe-bottom`, `html { overflow-x: clip }`, `.panel`, `.ember-glow`, `.warm-shadow`/`.warm-shadow-lg`, `.pressable`, `.readout`, `.label-mono`, `.serif-accent`, `.vespor-notch` block, `.note-editor-content` block, the `.animate-in/.animate-out` reduced-motion override, `input[type="range"].vespor-range` thumbs, `.v2-landing` scoped block (admin panel keeps this skin — spec §9).
- **Deleted by Plan 01** (zero consumers after Plan 01's own sweep, grep-verified): `.tilt-hover`, `.text-gradient`, `.cr-boot`/`.cr-lamp`/`.cr-scan`/`.cr-flicker`, the neutralized `.tick-corners`/`.glow-primary`/`.text-glow`/`.scanlines`/`.grid-field`.
- **Left in place until the post-rebuild sweep** (still referenced by not-yet-rebuilt marketing/auth/waitlist/admin surfaces during the parallel window): all `v2-*`, `vespor-*` (float/drift/particle/ticket/stamp/flap/marquee/glow), `register-*`, notebook/admit-card motif classes. Plans 02–07 **must not use them in rebuilt code**; a follow-up cleanup (tracked, not a plan) removes whatever is orphaned when all 7 land. Marketing keeps `.serif-accent` and the notebook motifs it still wants — Plan 07 lists what it retains in its plan doc.
- sonner's `richColors` prop is dropped where `<Toaster>` is rendered (Plan 01) — toasts join the token system.

---

## 6. `PageHeader` v2 — `components/layout/page-header.tsx` (Plan 01, rewritten in place)

Complete file contents:

```tsx
import { type ReactNode } from "react"

interface PageHeaderProps {
  /** JetBrains Mono uppercase eyebrow above the title — the instrument label. */
  eyebrow?: string
  /** Plain-text title. The serif accent is passed separately, never inline. */
  title: string
  /**
   * Exactly ONE Instrument Serif italic accent word (max two words),
   * rendered after `title` in the primary orange. One per page — the
   * amplified editorial signature. Optional but expected on hub pages.
   */
  accent?: string
  subtitle?: string
  /** Right-aligned action(s) — usually one primary Button. */
  actions?: ReactNode
}

/**
 * The shared page opener. Hierarchy comes from type, not decoration:
 * mono eyebrow → large display title with one serif accent → quiet subtitle.
 */
export function PageHeader({
  eyebrow,
  title,
  accent,
  subtitle,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-foreground">
          {title}
          {accent ? (
            <>
              {" "}
              <em className="serif-accent">{accent}</em>
            </>
          ) : null}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}
```

Breaking changes from v1 (every rebuilt page updates its call site): `title` is now `string` (was `ReactNode`), `action` → `actions`, new `accent` prop. Serif accents live **only** here — pages never wrap their own `<em className="serif-accent">` in body copy.

---

## 7. ⌘K action registry — `lib/command-actions.ts` + CustomEvent extensions

The palette stays hand-rolled on the Dialog primitive (no `cmdk`). Plan 01 owns `command-palette.tsx`, the new registry, and the new dialog host.

### 7.1 The registry — `lib/command-actions.ts` (new, Plan 01)

Complete file contents:

```ts
import {
  BookOpen,
  CalendarCheck,
  CheckSquare,
  FileText,
  Timer,
  type LucideIcon,
} from "lucide-react"
import type { QueryClient } from "@tanstack/react-query"
import type { useRouter } from "next/navigation"
import {
  openNewSubject,
  openNewTask,
} from "@/components/shared/global-actions-host"

export type CommandActionContext = {
  router: ReturnType<typeof useRouter>
  queryClient: QueryClient
}

export type CommandAction = {
  id: string
  label: string
  icon: LucideIcon
  /** Lowercase match terms, checked alongside `label`. */
  keywords: string[]
  run: (ctx: CommandActionContext) => void | Promise<void>
}

/** Static registry — actions are few and global; there is no runtime
 *  register() API. New actions are added here and only here. */
export const commandActions: CommandAction[] = [
  {
    id: "mark-attendance",
    label: "Mark today's classes",
    icon: CalendarCheck,
    keywords: ["attendance", "present", "absent", "bunk", "mark"],
    run: ({ router }) => router.push("/dashboard#today-classes"),
  },
  {
    id: "new-task",
    label: "New task",
    icon: CheckSquare,
    keywords: ["task", "todo", "deadline", "add", "create"],
    run: () => openNewTask(),
  },
  {
    id: "new-note",
    label: "New note",
    icon: FileText,
    keywords: ["note", "write", "add", "create"],
    run: async ({ router, queryClient }) => {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
      if (!res.ok) return
      const note = (await res.json()) as { id: string }
      await queryClient.invalidateQueries({ queryKey: ["notes"] })
      router.push(`/notes/${note.id}`)
    },
  },
  {
    id: "start-focus",
    label: "Start focus session",
    icon: Timer,
    keywords: ["focus", "pomodoro", "timer", "study session"],
    run: ({ router }) => router.push("/focus?autostart=1"),
  },
  {
    id: "add-subject",
    label: "Add subject",
    icon: BookOpen,
    keywords: ["subject", "course", "class", "add", "create"],
    run: () => openNewSubject(),
  },
]
```

### 7.2 The CustomEvent registry — exact names

The existing pattern (`command-palette.tsx`'s `OPEN_EVENT`) is extended, not replaced. **All global UI events, present and future:**

| Event name | Constant + opener | Exported from | Handled by |
| --- | --- | --- | --- |
| `vespor:open-command-palette` | `OPEN_EVENT` / `openCommandPalette()` | `components/shared/command-palette.tsx` (existing, kept) | `CommandPalette` |
| `vespor:action:new-task` | `NEW_TASK_EVENT` / `openNewTask()` | `components/shared/global-actions-host.tsx` (new) | `GlobalActionsHost` → mounts `TaskDialog` |
| `vespor:action:new-subject` | `NEW_SUBJECT_EVENT` / `openNewSubject()` | `components/shared/global-actions-host.tsx` (new) | `GlobalActionsHost` → mounts `SubjectDialog` |

Naming law for future openers: `vespor:action:<verb>-<noun>`, constant + `openX()` helper exported from the component that owns the dialog mount. Pages/dialogs "register" an opener by (a) adding the event here, (b) handling it in a host mounted in `AppShell`. No plan invents an unlisted event name.

`GlobalActionsHost` (new, Plan 01): a `"use client"` component mounted once in `AppShell` beside `ConfirmDialogHost` and `CommandPalette`. It holds `open` state for `TaskDialog` and `SubjectDialog`, flips them on the two events, and exports the constants + `openNewTask()`/`openNewSubject()` dispatch helpers shown above. Empty states across all plans use these helpers for their CTAs (e.g. Today's task section, Subjects list).

### 7.3 Palette integration rules (Plan 01, `command-palette.tsx`)

- New hit kind `"action"` joins the `Hit` union; icon from the action, kind label `"Action"`.
- Empty query: all 5 actions render in registry order (replaces "Type at least two characters" as the resting state).
- Non-empty query: `results = [...actionHits, ...pageHits, ...serverHits]` — actions filtered case-insensitively on `label` + `keywords`, capped at 5.
- Page hits derive from `[...navItems, ...secondaryDestinations]` (§2), subtitle = `item.section ?? "Destination"`, capped at 4. This is how the digest/Briefing name mismatch dies: no digest destination exists.
- Running an action: close the palette + clear the query first, then `void action.run({ router, queryClient })` (`queryClient` from `useQueryClient()`).
- Keyboard model (arrows/Enter/scroll-into-view) and the debounced-aborted `/api/search` fetch stay exactly as they are.

---

## 8. Hub page convention — `/study` and `/life`

Both are new pages under `app/(dashboard)/` (so they inherit the shell and `force-dynamic`). A hub is an **overview + router**, not a new data surface.

Structural law (both hubs):

1. `PageHeader` with `eyebrow`, `title`, one `accent` word, `subtitle`.
2. Sections are `.panel rounded-xl` cards in a `grid gap-4 md:grid-cols-2` (a section may span `md:col-span-2`).
3. Every section header links to its full page (`<Link>` with a chevron affordance) — the hub never traps.
4. **Four states per section** (§4: `PageSkeleton rows={2}` → `ErrorCard` → `EmptyState` → content), independently — one failed hook never blanks the hub.
5. Hooks whitelist below is exhaustive — a hub may not call any other hook or endpoint. Inline mutations allowed only where listed.
6. Sub-pages keep their URLs; the hub deep-links into them (`?subject=`, `?view=`).

### `/study` — Plan 04. Sections in order:

| Section | Hooks allowed | Links to |
| --- | --- | --- |
| Continue (recent notes, recent decks) | `useNotes`, `useAiDecks` (from `use-ai.ts`) | `/notes/[id]`, `/review` |
| AI toolkit (chat, flashcards, quiz, explainer, toolbox) | none (static cards) | `/ai/chat`, `/ai`, `/toolbox` |
| Review queue (due count + CTA) | `useReviewQueue` | `/review` |
| Focus (start CTA + StudyHeatmap, relocated from dashboard) | `useStudySessions` | `/focus`, `/focus?autostart=1` |
| Files (recent uploads + storage meter) | `useFiles` | `/files` |

### `/life` — Plan 05. Sections in order:

| Section | Hooks allowed | Links to |
| --- | --- | --- |
| Tasks (due today + overdue, inline checkbox) | `useTasks`, `useUpdateTask` (checkbox only) | `/tasks` |
| Habits (today's toggles; the whole section is the `?view=habits` target) | `useHabits`, `useToggleHabitLog` | `/life?view=habits` |
| Attendance (per-subject % rows, state-colored, margin words) | `useAttendanceSummary` | `/attendance?subject=<id>` |
| Timetable (today's classes strip) | `useClassSlots` | `/timetable` |
| Marks (CGPA headline + current-term line) | `useMarks` | `/marks` |

`/life?view=habits` scrolls to / expands the Habits section (`id="habits"`); it is the habits route the spec requires and both ⌘K (§2 secondary destinations) and `/tasks`' old view-toggle link to it.

---

## 9. `lib/marketing.ts` — CTA + launch constants (new, created by Plan 01, consumed by Plan 07)

Complete file contents:

```ts
/**
 * THE launch instant — single source. Both countdown components
 * (components/shared/launch-countdown.tsx, components/landing/countdown-mono.tsx)
 * import this and delete their local copies.
 */
export const LAUNCH_DATE = new Date("2026-08-01T00:00:00+05:30")

/**
 * Pre-launch gate. Same expression middleware and the landing pages already
 * use: waitlist mode is ON unless the env var is exactly "false".
 * (NEXT_PUBLIC_ vars are inlined at build time — this must remain a static
 * property access, never process.env[dynamic].)
 */
export const WAITLIST_MODE = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"

export type PrimaryCta = { label: string; href: "/waitlist" | "/sign-up" }

/**
 * The one sign-up CTA every public surface renders. Flipping
 * NEXT_PUBLIC_WAITLIST_MODE at launch retargets all 12 pages at once —
 * no page may hardcode /sign-up or /waitlist as its primary CTA again.
 */
export function getPrimaryCta(): PrimaryCta {
  return WAITLIST_MODE
    ? { label: "Join the waitlist", href: "/waitlist" }
    : { label: "Get started free", href: "/sign-up" }
}
```

Plan 07 replaces every public page's hardcoded CTA (including `/about` and `/pricing`, today's offenders) and `site-header.tsx`'s local `waitlistMode` with these imports. Secondary CTAs ("See features", "Sign in") stay page-local.

---

## 10. File-structure map — who owns what

**Ordering:** Plan 01 is serial and merges first. Plans 02–07 branch from the merged Plan 01 and run in parallel. No file appears in two plans' lists. If your plan needs to edit a file owned by another plan, you don't — you record the need in `docs/project-space/` and reference the cross-plan obligations table (§10.9).

**Deletion law:** before deleting any file, run `grep -rn "<basename-or-symbol>" frontend/src` — if a consumer exists outside your plan's own file list, do NOT delete; leave the file, note it in the tracker. Never break `npm run build` for a cleanup.

### 10.1 Plan 01 — Foundations & Shell (runs first)

**Create:** `src/lib/motion.ts` · `src/lib/degraded.ts` · `src/lib/subject-colors.ts` · `src/lib/marketing.ts` · `src/lib/command-actions.ts` · `src/components/shared/async-states.tsx` · `src/components/shared/global-actions-host.tsx` · `src/components/ui/popover.tsx`, `switch.tsx`, `slider.tsx`, `calendar.tsx` (via `npx shadcn@2 add`) · `src/components/ui/date-picker.tsx` (composition)

**Modify:** `src/lib/nav.ts` (§2) · `src/app/globals.css` (§5) · `tailwind.config.ts` (§5) · `src/app/(dashboard)/layout.tsx` · `src/components/layout/app-shell.tsx` (drop collapse/⌘B/store, mount `GlobalActionsHost`) · `sidebar.tsx` (fixed 5-item rail, no collapse, no mobile sheet) · `sidebar-nav.tsx` (flat list from `navItems`) · `topbar.tsx` (no hamburger; label = `activeDestination`) · `bottom-nav.tsx` (derive §2 order) · `page-header.tsx` (§6) · `page-transition.tsx` (use `pageEnter` from `lib/motion`) · `providers.tsx` (Toaster `richColors` off) · `src/components/ui/sonner.tsx` · `src/components/ui/card.tsx` (§5.5) · `src/components/shared/command-palette.tsx` (§7) · **all 19 files in `src/hooks/`** (§3 sweep)

**Delete:** `src/store/app-store.ts` · `src/components/shared/stat-card.tsx` · `src/components/shared/verdict-badge.tsx` · `src/components/shared/auth-not-configured.tsx` · `src/components/auth/floating-particles.tsx` (all grep-verified zero consumers today)

**Frozen files Plan 01 must not restyle:** `src/components/shared/empty-state.tsx`, `confirm-dialog.tsx` (stay as-is), `src/components/layout/aurora-background.tsx`, `theme-toggle.tsx`, `theme-color-meta.tsx`, `user-menu.tsx` (Settings link must appear here), `analytics-provider.tsx`, `pwa-register.tsx`.

### 10.2 Plan 02 — Today

**Modify:** `src/app/(dashboard)/dashboard/page.tsx` · `src/app/(dashboard)/planner/page.tsx` → `redirect("/dashboard")` · `src/app/(dashboard)/digest/page.tsx` → `redirect("/dashboard")` · everything under `src/components/dashboard/` (create/modify/delete freely inside this dir; StudyHeatmap file is Plan 04's to move — Plan 02 only stops rendering it)
**Delete:** `src/components/planner/` (entire dir — due-today/overdue ranking logic is absorbed into a dashboard component; `weakness-radar.tsx` dies unreplaced)

### 10.3 Plan 03 — Subjects

**Create:** `src/app/(dashboard)/subjects/[id]/` (tabbed hub: Overview · Attendance · Marks · Notes · Files · Modules; rebuild in place if a detail route exists)
**Modify:** `src/app/(dashboard)/subjects/page.tsx` · everything under `src/components/subjects/` (incl. `subject-dialog.tsx` → token keys via `lib/subject-colors`)
**Delete:** `src/components/shared/mastery-ring.tsx` (consumers today: dashboard page → removed by Plan 02; weakness-radar → deleted by Plan 02; subject-card → this plan; grep-verify before deleting)

### 10.4 Plan 04 — Study

**Create:** `src/app/(dashboard)/study/page.tsx` (§8) · `src/components/study/` (hub sections; `git mv` StudyHeatmap here from `components/dashboard/`)
**Modify:** `src/app/(dashboard)/notes/`, `files/`, `ai/`, `review/`, `focus/` (add `?autostart=1`, localStorage timer persistence, confetti-after-POST), `toolbox/` — all files under each · `src/components/notes/`, `files/`, `ai/`, `flashcards/`, `quiz/`, `toolbox/`

### 10.5 Plan 05 — Life

**Create:** `src/app/(dashboard)/life/page.tsx` (§8, `?view=habits`) · `src/components/life/` (hub sections)
**Modify:** `src/app/(dashboard)/tasks/`, `timetable/` (today-column mark buttons, tapped-cell slot defaults), `attendance/` (+ `?subject=` param), `marks/` (+ `?subject=` param; delete the dead internal/external branch) · `src/components/tasks/`, `habits/`, `attendance/`, `marks/`, `timetable/`

### 10.6 Plan 06 — Onboarding, Settings & Library

**Create:** `src/components/onboarding/finish-setup-invite.tsx` (exported component; Plan 02 mounts it)
**Modify:** `src/app/(onboarding)/` (all) · `src/components/onboarding/` (step rail, localStorage-by-clerkId persistence, paint-grid timetable, skip affordances, Zod-detail toasts, local-time term dates) · `src/app/(dashboard)/settings/` + `src/components/settings/` · `src/app/(dashboard)/community/` + `src/components/community/` (Library rename is nav-only — page titles may say Library, URLs don't move)

### 10.7 Plan 07 — Marketing & Public

**Modify:** `src/app/page.tsx` · `src/app/landing/page.tsx` · `src/app/about/`, `contact/`, `features/`, `news/`, `pricing/`, `privacy/` (Groq → DeepSeek), `refund/`, `terms/`, `waitlist/`, `launching-soon/` · `src/app/(auth)/` (sign-in/up shells) · `src/components/landing/` (incl. `countdown-mono.tsx` → import `LAUNCH_DATE`), `legal/`, `launching-soon/`, `auth/` (minus the file Plan 01 deletes) · `src/components/layout/site-header.tsx`, `site-footer.tsx` (use `getPrimaryCta()`) · `src/components/shared/launch-countdown.tsx` (import `LAUNCH_DATE`) · `src/lib/clerk-appearance.ts` · `src/middleware.ts` (**only** change: add `/features` + `/news` to the launch whitelist)
**Delete:** `src/components/landing/marketing-page.tsx` (the 669-line duplicate shell — `/` and `/landing` render the rebuilt shared-shell page)

### 10.8 Shared-file single-owner table (the conflict killers)

| File | Sole owner | Everyone else |
| --- | --- | --- |
| `src/app/globals.css` | Plan 01 | read-only, forever in this rebuild |
| `tailwind.config.ts` | Plan 01 | read-only |
| `src/lib/nav.ts` | Plan 01 | read-only |
| `src/hooks/*` (all 19) | Plan 01 | read-only (consume the new shape) |
| `src/components/shared/command-palette.tsx`, `global-actions-host.tsx` | Plan 01 | dispatch the §7.2 helpers only |
| `src/components/ui/*` | Plan 01 | read-only |
| `src/components/layout/*` except `site-header`/`site-footer` | Plan 01 | read-only |
| `src/components/layout/site-header.tsx`, `site-footer.tsx` | Plan 07 | read-only |
| `src/app/(dashboard)/dashboard/page.tsx` | Plan 02 | Plans 04/06 ship components; Plan 02 mounts them |
| `src/middleware.ts` | Plan 07 | read-only |
| `src/components/shared/empty-state.tsx`, `confirm-dialog.tsx` | frozen | nobody edits |

### 10.9 Cross-plan obligations (interfaces promised across the parallel window)

| Obligation | Provider | Consumer |
| --- | --- | --- |
| `id="today-classes"` anchor on Today's classes section | Plan 02 | ⌘K `mark-attendance` action (Plan 01) |
| `id="habits"` section + `?view=habits` handling on `/life` | Plan 05 | nav.ts secondary destination (Plan 01), `/tasks` links (Plan 05) |
| `/focus?autostart=1` starts a session on mount | Plan 04 | ⌘K `start-focus` (Plan 01), Study hub (Plan 04) |
| `POST /api/notes` with `{}` then route to `/notes/[id]` keeps working | Plan 04 (route pages) | ⌘K `new-note` (Plan 01) |
| `?subject=<id>` scoping on `/attendance` and `/marks` | Plan 05 | Subject-hub cross-links (Plan 03), Life hub (Plan 05) |
| `FinishSetupInvite` component (zero-subjects + no-semester full-screen invite) | Plan 06 (creates) | Plan 02 (mounts on `/dashboard`) |
| StudyHeatmap file move to `components/study/` | Plan 04 | Plan 02 (stops rendering it from dashboard) |
| `mastery-ring.tsx` deletion after 02's usages are gone | Plan 03 (grep-verify) | — |
| `openNewTask()` / `openNewSubject()` as empty-state CTAs | Plan 01 | Plans 02, 03, 05 |
| `getPrimaryCta()` + `LAUNCH_DATE` | Plan 01 | Plan 07 |

### 10.10 Correctness bar (every plan, before merge)

`npm run lint` + `tsc --noEmit` + `npm run build` clean (no test suite exists — this IS the bar) · no URL renames · Clerk env routes untouched · `(dashboard)` stays prefix-less + `force-dynamic` · reduced-motion honored on every animation path · DEC-027: never white text on the v2 orange · Prettier: no semicolons, double quotes · shadcn pinned to v2.
