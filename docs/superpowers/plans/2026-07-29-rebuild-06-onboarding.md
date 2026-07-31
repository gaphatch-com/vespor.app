# Rebuild 06 — Onboarding (spec §7)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the onboarding wizard so it is refresh-proof (localStorage draft keyed by clerkId), navigable (step rail with jump-back), fast to fill (timetable paint grid, ~25 taps for a normal week), honest on failure (Zod 400 detail surfaced, no false "Saved" on 503, local-time term defaults), and recoverable after abandonment (`FinishSetupInvite` for `/dashboard`).

**Architecture:** The 819-line monolithic `onboarding-wizard.tsx` splits into a persistable draft model (`onboarding-draft.ts`) plus three presentational components (`step-rail.tsx`, `timetable-grid.tsx`, `college-picker.tsx`) composed by a rewritten wizard; every answer lives in one `OnboardingDraft` object that a `useEffect` mirrors into localStorage. The transactional `POST /api/onboarding/complete` contract is untouched — same fields, same `.strict()` schema, same idempotency — the client just starts sending the `batch` and per-slot `room` fields the API always accepted. `FinishSetupInvite` is a self-contained overlay this plan creates and **Plan 02 mounts** on `/dashboard` (contracts §10.9).

**Tech Stack:** Next.js 14 App Router · TypeScript · Tailwind 3.4 · shadcn/ui (new-york, pinned `shadcn@2`) · TanStack Query · Clerk v6 (`useUser`) · framer-motion via `@/lib/motion` (Plan 01) · sonner toasts.

**Depends on:** Plan 01 merged (this plan imports `@/lib/motion`, `@/lib/degraded`, `@/lib/subject-colors`, `@/components/shared/async-states`, and the post-sweep `useSubjects` shape with `degraded`). Branch from the merged Plan 01 head.

## Global Constraints (from spec §10 + contracts)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`. Every code block below already conforms — copy verbatim.
- **shadcn pinned to v2** (`npx shadcn@2 add <name>`); this plan adds no new primitives.
- **No URL renames.** `/onboarding` stays; Clerk env routing (`/sign-in`, `/sign-up`, `/dashboard`, `/onboarding`) untouched. `(dashboard)` route group stays prefix-less and `force-dynamic`.
- **No API route, Prisma model, or migration changes.** `/api/universities` gets no search param (verified: it has none today — client-side filter stays); `/api/onboarding/complete` is not edited.
- **Guarded-services convention:** app builds and runs with zero keys. Wizard queries use `fetchDegradable` so 401/404/503 degrade to empty suggestion lists (free-text entry still works); `FinishSetupInvite` renders null when degraded.
- **Reduced-motion is a hard bar:** the only animation added is the step-enter transition, gated through `useReducedMotion()` + `motionSafe()` from `@/lib/motion`. No new `@keyframes`, no inline `transition={{ duration }}` literals.
- **DEC-027: never white text on the v2 orange.** Painted grid cells use a 16% token tint + full-token text (`SUBJECT_TEXT`), never light text on a solid subject color; primary buttons keep the stock `bg-primary text-primary-foreground` pairing.
- **Single `ConfirmDialogHost`** stays mounted in the shell (Plan 01); this plan mounts no dialog hosts and dispatches no confirm flows.
- **Radius law (contracts §5.4):** in rebuilt code `rounded-xl` = 1rem cards, `rounded-lg` = 0.75rem; any `rounded-2xl`/`rounded-3xl` is a review-blocking defect.
- **Serif accents live only in `PageHeader`** (contracts §6) — this plan's standalone screens use plain display type, no `<em className="serif-accent">`.
- **Ownership (contracts §10.6/§10.8):** this plan owns `src/app/(onboarding)/` and `src/components/onboarding/`. It must not edit `src/hooks/*`, `src/app/(dashboard)/dashboard/page.tsx` (Plan 02 mounts the invite), `globals.css`, `tailwind.config.ts`, or anything under `src/components/ui/`.
- **Correctness bar:** `npm run lint` + `tsc --noEmit` (from `frontend/`) + `npm run build` clean. **No test suite exists** — targeted manual walkthroughs below are the behavioral check.
- **Never `git add -A`** — parallel sessions share the tree; every commit names its files.

## Scope note

Contracts §10.6 assigns Plan 06 onboarding **plus** Settings and Community/Library. This document covers spec §7 (onboarding) only; the Settings + Library surfaces are a separate plan document (`2026-07-29-rebuild-06b-settings-library.md`, to be authored) — recorded here so the gap is deliberate, not forgotten.

## Verified current-state facts (read 2026-07-29)

- `src/app/(onboarding)/onboarding/page.tsx` is a 13-line server component centering `<OnboardingWizard />` under the logo. It needs **no changes** — the rewritten wizard controls its own width (`max-w-3xl` fits inside the existing centered `<main>`). Read it before Task 5; leave it untouched.
- `src/components/onboarding/onboarding-wizard.tsx` (819 lines) holds all 9 steps in `useState` — refresh loses everything. Its `defaultTermDates` uses `toISOString()` (UTC off-by-one before 05:30 IST), its `finish()` treats 503 as "Saved", and it discards the API's 400 `error` strings.
- `GET /api/universities` (`src/app/api/universities/route.ts`) takes **no query params** — it returns the whole table (`findMany`, ordered by name, selecting `id/name/shortName/city/state`). Per the spec's either/or: keep client-side filtering, **defer the fetch until the college step is reached, and virtualize the list**. Do NOT change this route.
- `POST /api/onboarding/complete` (`src/app/api/onboarding/complete/route.ts`): top-level `Body` is `.strict()` and accepts `batch: z.string().trim().max(50).nullable().optional()` (line 81) — a **profile** field the UI never asked for. `SlotInput` is `.strict()` and accepts `room: z.string().trim().max(100).nullable().optional()` (line 68) — a **per-slot** field the UI never asked for. `batch` is NOT a slot field; sending it per-slot would 400 on `.strict()`. `MAX_SLOTS = 80`; slot times must match `/^([01]\d|2[0-3]):([0-5]\d)$/`; `term` is optional (skipping it creates subjects with `semesterId: null`). All 400s return `{ error: string }` — semantic ones ("endTime must be after startTime", "Invalid grade scale", "The end date must come after the start date", "A class references a subject that wasn't sent") carry real detail; pure Zod failures return `"Invalid body"`. The route cannot be changed, so "surface Zod 400 detail" means: **surface whatever `error` string the response carries** instead of today's generic catch.
- `GET /api/semesters` exists (auth'd, returns the user's `Semester[]`; 503 when unconfigured). No client hook consumes it today — `FinishSetupInvite` queries it directly (allowed: it is not a §8 hub, and `src/hooks/` is Plan 01's).
- `useSubjects` (`src/hooks/use-subjects.ts`) post-Plan 01 returns `{ data: Subject[] | undefined, degraded: boolean, isPending, isError, refetch, ... }` with query key `["subjects", user?.id]`.
- `Button` supports `asChild` (Radix Slot). `Card` post-Plan 01 renders `panel rounded-xl`. `StreamPicker` exports `StreamValue`. `GradeScale` type comes from `@/lib/grade-scales`.

---

### Task 1: Draft model + localStorage persistence + local-time dates

**Files:**

- Create: `frontend/src/components/onboarding/onboarding-draft.ts`

**Interfaces:**

- Produces:
  - `type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"`
  - `type DraftSubject = { name: string; code: string; creditHours: string }`
  - `type DraftSlot = { subjectIndex: number; day: DayOfWeek; startTime: string; endTime: string; room: string }`
  - `type OnboardingDraft` (full wizard state, see code)
  - `const STEPS: readonly { id: string; label: string; optional: boolean }[]` · `const TOTAL_STEPS: number`
  - `function localDate(d: Date): string` · `function defaultTermDates(): { start: string; end: string }`
  - `function makeEmptyDraft(): OnboardingDraft`
  - `function draftStorageKey(clerkId: string | null | undefined): string`
  - `function saveDraft(key: string, draft: OnboardingDraft): void` · `function restoreDraft(key: string): OnboardingDraft | null` · `function clearDraft(key: string): void`
- Consumes: `StreamValue` from `@/components/shared/stream-picker`.

The UTC bug being fixed — current code in `onboarding-wizard.tsx` lines 105–114 (this helper dies with the rewrite in Task 5; the fixed version lives here from day one):

```ts
function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function defaultTermDates() {
  const start = new Date()
  const end = new Date(start)
  end.setMonth(end.getMonth() + 5)
  return { start: isoDate(start), end: isoDate(end) }
}
```

- [ ] Write `frontend/src/components/onboarding/onboarding-draft.ts` with exactly:

```ts
import type { StreamValue } from "@/components/shared/stream-picker"

// The draft is every answer the wizard collects, in one persistable object.
// It lives in localStorage keyed by clerkId until POST /api/onboarding/complete
// succeeds, so a refresh at step 8 no longer costs the student everything.

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"

export type DraftSubject = { name: string; code: string; creditHours: string }

export type DraftSlot = {
  subjectIndex: number
  day: DayOfWeek
  startTime: string
  endTime: string
  room: string
}

export type OnboardingDraft = {
  step: number
  maxStepReached: number
  mode: string
  stream: StreamValue | null
  search: string
  universityId: string | null
  universityName: string
  branch: string
  batch: string
  year: number | null
  gradeScaleId: string | null
  minAttendancePct: number | null
  labelType: string
  termNumber: number
  termStart: string
  termEnd: string
  termSkipped: boolean
  subjects: DraftSubject[]
  slots: DraftSlot[]
}

export const STEPS = [
  { id: "mode", label: "Mode", optional: false },
  { id: "stream", label: "Stream", optional: false },
  { id: "college", label: "College", optional: false },
  { id: "branch", label: "Branch", optional: false },
  { id: "year", label: "Year", optional: false },
  { id: "grading", label: "Grading", optional: true },
  { id: "term", label: "Term", optional: true },
  { id: "subjects", label: "Subjects", optional: false },
  { id: "timetable", label: "Timetable", optional: true },
] as const

export const TOTAL_STEPS = STEPS.length

/**
 * yyyy-mm-dd in the user's LOCAL calendar. The old wizard used
 * `toISOString().slice(0, 10)` (UTC), which put every IST student's term
 * start on *yesterday* whenever they onboarded before 05:30.
 */
export function localDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function defaultTermDates(): { start: string; end: string } {
  const start = new Date()
  const end = new Date(start)
  end.setMonth(end.getMonth() + 5)
  return { start: localDate(start), end: localDate(end) }
}

export function makeEmptyDraft(): OnboardingDraft {
  const term = defaultTermDates()
  return {
    step: 0,
    maxStepReached: 0,
    mode: "student",
    stream: null,
    search: "",
    universityId: null,
    universityName: "",
    branch: "",
    batch: "",
    year: null,
    gradeScaleId: null,
    minAttendancePct: 75,
    labelType: "semester",
    termNumber: 1,
    termStart: term.start,
    termEnd: term.end,
    termSkipped: false,
    subjects: [],
    slots: [],
  }
}

// Versioned so a future draft-shape change can abandon old blobs cleanly.
const STORAGE_PREFIX = "vespor:onboarding:v1:"

/** One draft per account: keyed by clerkId ("anon" before keys exist). */
export function draftStorageKey(clerkId: string | null | undefined): string {
  return `${STORAGE_PREFIX}${clerkId ?? "anon"}`
}

export function saveDraft(key: string, draft: OnboardingDraft): void {
  try {
    localStorage.setItem(key, JSON.stringify(draft))
  } catch {
    // Private mode / quota — persistence is best-effort, never fatal.
  }
}

export function restoreDraft(key: string): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft> | null
    if (!parsed || typeof parsed !== "object") return null
    if (typeof parsed.step !== "number" || !Array.isArray(parsed.subjects)) {
      return null
    }
    const step = Math.min(Math.max(0, Math.trunc(parsed.step)), TOTAL_STEPS - 1)
    const maxRaw =
      typeof parsed.maxStepReached === "number"
        ? Math.trunc(parsed.maxStepReached)
        : step
    return {
      ...makeEmptyDraft(),
      ...parsed,
      step,
      maxStepReached: Math.min(Math.max(step, maxRaw), TOTAL_STEPS - 1),
      subjects: parsed.subjects.filter(
        (s): s is DraftSubject => typeof s?.name === "string"
      ),
      slots: Array.isArray(parsed.slots)
        ? parsed.slots.map((s) => ({
            ...s,
            room: typeof s.room === "string" ? s.room : "",
          }))
        : [],
    }
  } catch {
    return null
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Commit:

```bash
git add frontend/src/components/onboarding/onboarding-draft.ts
git commit -m "feat(onboarding): draft model with localStorage persistence and local-time term defaults

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 2: Step rail with jump-back

**Files:**

- Create: `frontend/src/components/onboarding/step-rail.tsx`

**Interfaces:**

- Produces: `function StepRail(props: { current: number; maxReached: number; onJump: (step: number) => void }): JSX.Element`
- Consumes: `STEPS` from `@/components/onboarding/onboarding-draft`, `cn` from `@/lib/utils`.

Behavior: every step is labeled; steps at index `<= maxReached` are tappable (free jump-back — kills the 6-Back-6-Continue tax); steps beyond stay locked so forward-jumps can't skip validation. Desktop = vertical rail beside the card; mobile = the old progress strip, upgraded to tappable segments.

- [ ] Write `frontend/src/components/onboarding/step-rail.tsx` with exactly:

```tsx
"use client"

import { Check } from "lucide-react"
import { STEPS } from "@/components/onboarding/onboarding-draft"
import { cn } from "@/lib/utils"

interface StepRailProps {
  current: number
  maxReached: number
  onJump: (step: number) => void
}

/**
 * The wizard's map: every step named, every visited step one tap away.
 * Desktop renders a vertical rail beside the card; mobile renders a compact
 * tappable strip above it. Steps beyond `maxReached` stay locked — jumping
 * forward would skip validation.
 */
export function StepRail({ current, maxReached, onJump }: StepRailProps) {
  return (
    <>
      {/* Desktop rail */}
      <nav
        aria-label="Setup steps"
        className="hidden w-44 shrink-0 flex-col gap-0.5 md:flex"
      >
        {STEPS.map((s, i) => {
          const isCurrent = i === current
          const reachable = i <= maxReached
          const done = reachable && i < current
          return (
            <button
              key={s.id}
              type="button"
              disabled={!reachable || isCurrent}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onJump(i)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                isCurrent
                  ? "bg-primary/10 font-semibold text-primary"
                  : reachable
                    ? "text-foreground hover:bg-muted"
                    : "cursor-not-allowed text-muted-foreground/60"
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                  isCurrent
                    ? "border-primary text-primary"
                    : done
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{s.label}</span>
              {s.optional && !done && !isCurrent ? (
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  opt
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>

      {/* Mobile strip — the old progress bar, now tappable */}
      <nav
        aria-label="Setup steps"
        className="flex items-center gap-1.5 md:hidden"
      >
        {STEPS.map((s, i) => {
          const isCurrent = i === current
          const reachable = i <= maxReached
          return (
            <button
              key={s.id}
              type="button"
              disabled={!reachable || isCurrent}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${s.label}`}
              onClick={() => onJump(i)}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                isCurrent
                  ? "bg-primary"
                  : reachable
                    ? "bg-primary/40"
                    : "bg-muted"
              )}
            />
          )
        })}
      </nav>
    </>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean (component is not yet imported anywhere; that is fine).
- [ ] Commit:

```bash
git add frontend/src/components/onboarding/step-rail.tsx
git commit -m "feat(onboarding): step rail with labels and free jump-back

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 3: Timetable paint grid (with per-slot room capture)

**Files:**

- Create: `frontend/src/components/onboarding/timetable-grid.tsx`

**Interfaces:**

- Produces: `function TimetableGrid(props: { subjects: DraftSubject[]; slots: DraftSlot[]; onChange: (slots: DraftSlot[]) => void }): JSX.Element`
- Consumes: `DayOfWeek`, `DraftSlot`, `DraftSubject` from `@/components/onboarding/onboarding-draft`; `SUBJECT_BG`, `SUBJECT_COLOR_KEYS`, `SUBJECT_TEXT` from `@/lib/subject-colors` (Plan 01); `Input` from `@/components/ui/input`; `cn`.

Design decisions (locked):

- Grid = 7 day columns (MON–SUN; Sunday classes are real, per the round-2 audit) × 11 hour rows (08:00–18:00 starts, each slot one hour). 77 cells < the API's `MAX_SLOTS = 80`, so a fully painted grid can never overflow the schema cap.
- Tap an empty cell → place a class for the **selected subject** at that day/hour with the current **Room** value; tap any filled cell → remove it (regardless of selection — removal must never be ambiguous). To change a cell's subject: tap to clear, tap to repaint.
- Non-hour-aligned times (09:30 starts) are deliberately out of the wizard — the hint text points to `/timetable` for fine-tuning (Plan 05's slot editor). This is the ~100 → ~25 interaction trade the spec mandates.
- Subjects have no stored color at onboarding (the API's `SubjectInput` is `.strict()` with no `color` field — do NOT try to send one). Display colors cycle `SUBJECT_COLOR_KEYS[i % 6]`, display-side only.
- DEC-027 compliance: painted cells are a 16% token **tint** with full-token text via `SUBJECT_TEXT` — never light text on a solid subject color.

- [ ] Write `frontend/src/components/onboarding/timetable-grid.tsx` with exactly:

```tsx
"use client"

import { Fragment, useState } from "react"
import { Input } from "@/components/ui/input"
import {
  SUBJECT_BG,
  SUBJECT_COLOR_KEYS,
  SUBJECT_TEXT,
} from "@/lib/subject-colors"
import { cn } from "@/lib/utils"
import type {
  DayOfWeek,
  DraftSlot,
  DraftSubject,
} from "@/components/onboarding/onboarding-draft"

const GRID_DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
  { value: "SUN", label: "Sun" },
]

// One-hour blocks, 08:00 → 19:00. 77 cells — always under the API's
// MAX_SLOTS = 80, so a fully painted grid can never be rejected.
const START_HOUR = 8
const END_HOUR = 19
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR },
  (_, i) => START_HOUR + i
)

function hhmm(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`
}

function subjectInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.trim().slice(0, 2).toUpperCase()
}

interface TimetableGridProps {
  subjects: DraftSubject[]
  slots: DraftSlot[]
  onChange: (slots: DraftSlot[]) => void
}

/**
 * The paint grid: pick a subject, tap the hours it meets. One tap per class
 * instead of four dropdowns — a 25-class week lands in ~25 interactions.
 * Tapping a filled cell removes it, whatever subject is selected.
 */
export function TimetableGrid({
  subjects,
  slots,
  onChange,
}: TimetableGridProps) {
  const [selected, setSelected] = useState(0)
  const [room, setRoom] = useState("")
  const active = Math.min(selected, Math.max(0, subjects.length - 1))

  if (subjects.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Add at least one subject first — the grid places classes for a subject.
      </p>
    )
  }

  function colorKeyFor(index: number) {
    return SUBJECT_COLOR_KEYS[index % SUBJECT_COLOR_KEYS.length]
  }

  function toggleCell(day: DayOfWeek, hour: number) {
    const startTime = hhmm(hour)
    const existing = slots.findIndex(
      (s) => s.day === day && s.startTime === startTime
    )
    if (existing >= 0) {
      onChange(slots.filter((_, i) => i !== existing))
      return
    }
    onChange([
      ...slots,
      {
        subjectIndex: active,
        day,
        startTime,
        endTime: hhmm(hour + 1),
        room: room.trim(),
      },
    ])
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Subject palette — pick, then paint. */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((s, i) => {
          const key = colorKeyFor(i)
          const count = slots.filter((x) => x.subjectIndex === i).length
          const isActive = active === i
          return (
            <button
              key={`${s.name}-${i}`}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelected(i)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors",
                isActive
                  ? "border-primary bg-primary/5 font-semibold text-primary"
                  : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "inline-block h-2 w-2 rounded-full",
                  SUBJECT_BG[key]
                )}
              />
              <span className="max-w-32 truncate">{s.name}</span>
              {count > 0 ? (
                <span className="text-muted-foreground">· {count}</span>
              ) : null}
            </button>
          )
        })}
      </div>

      <Input
        value={room}
        onChange={(e) => setRoom(e.target.value)}
        placeholder="Room (optional) — applied to classes you paint next"
        aria-label="Room for the classes you paint next"
        className="h-8 text-xs"
      />

      {/* The grid itself */}
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[420px] gap-0.5"
          style={{
            gridTemplateColumns: "2.75rem repeat(7, minmax(2.5rem, 1fr))",
          }}
        >
          <span aria-hidden />
          {GRID_DAYS.map((d) => (
            <span
              key={d.value}
              className="pb-1 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              {d.label}
            </span>
          ))}
          {HOURS.map((hour) => (
            <Fragment key={hour}>
              <span className="pr-1 pt-2.5 text-right text-[10px] tabular-nums text-muted-foreground">
                {hhmm(hour)}
              </span>
              {GRID_DAYS.map((d) => {
                const slot = slots.find(
                  (s) => s.day === d.value && s.startTime === hhmm(hour)
                )
                const key = slot ? colorKeyFor(slot.subjectIndex) : null
                const cellSubject = slot
                  ? (subjects[slot.subjectIndex]?.name ?? "")
                  : (subjects[active]?.name ?? "")
                return (
                  <button
                    key={`${d.value}-${hour}`}
                    type="button"
                    aria-pressed={Boolean(slot)}
                    aria-label={
                      slot
                        ? `Remove ${cellSubject}, ${d.label} ${hhmm(hour)}`
                        : `Add ${cellSubject}, ${d.label} ${hhmm(hour)}`
                    }
                    title={slot?.room ? `Room ${slot.room}` : undefined}
                    onClick={() => toggleCell(d.value, hour)}
                    style={
                      key
                        ? {
                            background: `hsl(var(--${key}) / 0.16)`,
                            borderColor: `hsl(var(--${key}) / 0.5)`,
                          }
                        : undefined
                    }
                    className={cn(
                      "flex h-9 items-center justify-center rounded-md border text-[10px] font-semibold transition-colors",
                      key
                        ? SUBJECT_TEXT[key]
                        : "border-border/60 text-transparent hover:border-primary/50 hover:bg-muted hover:text-muted-foreground"
                    )}
                  >
                    {slot
                      ? subjectInitials(subjects[slot.subjectIndex]?.name ?? "")
                      : "+"}
                  </button>
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {slots.length === 0
          ? "Pick a subject, then tap the hours it meets. Skip this if you'd rather add classes later."
          : `${slots.length} ${slots.length === 1 ? "class" : "classes"} placed — tap a filled cell to remove it. Exact times can be fine-tuned later in Timetable.`}
      </p>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Commit:

```bash
git add frontend/src/components/onboarding/timetable-grid.tsx
git commit -m "feat(onboarding): timetable paint grid with per-slot room capture

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 4: Deferred, virtualized college picker

**Files:**

- Create: `frontend/src/components/onboarding/college-picker.tsx`

**Interfaces:**

- Produces:
  - `type University = { id: string; name: string; shortName: string | null; city: string | null }`
  - `function CollegePicker(props: { search: string; universityId: string | null; enabled: boolean; onType: (text: string) => void; onPick: (u: University) => void }): JSX.Element`
- Consumes: `fetchDegradable` from `@/lib/degraded` (Plan 01), `Input`, `cn`, TanStack `useQuery`.

Verified: `/api/universities` supports **no** search param, so per spec §7 the client filter stays — but the fetch now waits until the college step is actually reached (`enabled` prop; the old wizard fetched the whole table the moment step 0 mounted), and the suggestion list is windowed by hand (fixed 44px rows, scroll-position slicing — no new dependency; the repo has no virtualization lib and this plan does not add one). The old 5-row `slice(0, 5)` cap is gone: every match is reachable by scrolling.

- [ ] Write `frontend/src/components/onboarding/college-picker.tsx` with exactly:

```tsx
"use client"

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { fetchDegradable } from "@/lib/degraded"
import { cn } from "@/lib/utils"

export type University = {
  id: string
  name: string
  shortName: string | null
  city: string | null
}

const ROW_HEIGHT = 44
const LIST_HEIGHT = 220
const OVERSCAN = 4

interface CollegePickerProps {
  search: string
  universityId: string | null
  /** Defer the registry fetch until the college step has been reached. */
  enabled: boolean
  onType: (text: string) => void
  onPick: (u: University) => void
}

/**
 * Typed-first college entry. The registry is only a suggestion list —
 * /api/universities has no search param, so filtering is client-side, the
 * fetch is deferred until this step is reached, and the match list is
 * hand-windowed (fixed-height rows, scroll-position slicing) so a
 * thousand-row registry renders ~13 buttons instead of a thousand.
 */
export function CollegePicker({
  search,
  universityId,
  enabled,
  onType,
  onPick,
}: CollegePickerProps) {
  const [scrollTop, setScrollTop] = useState(0)

  const { data } = useQuery({
    queryKey: ["universities"],
    queryFn: () => fetchDegradable<University[]>("/api/universities", []),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
  const universities = data?.data ?? []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return universities.filter((u) =>
      `${u.name} ${u.shortName ?? ""} ${u.city ?? ""}`.toLowerCase().includes(q)
    )
  }, [universities, search])

  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN)
  const visibleCount = Math.ceil(LIST_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2
  const visible = filtered.slice(start, start + visibleCount)

  return (
    <div className="flex flex-col gap-3">
      <Input
        placeholder="e.g. St. Joseph's College, Bengaluru"
        value={search}
        onChange={(e) => onType(e.target.value)}
      />
      {filtered.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="px-1 text-xs text-muted-foreground">
            Others have added:
          </p>
          <div
            className="overflow-y-auto rounded-lg border border-border"
            style={{ maxHeight: LIST_HEIGHT }}
            onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          >
            <div
              className="relative"
              style={{ height: filtered.length * ROW_HEIGHT }}
            >
              {visible.map((u, i) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onPick(u)}
                  style={{ top: (start + i) * ROW_HEIGHT, height: ROW_HEIGHT }}
                  className={cn(
                    "absolute inset-x-0 flex items-center justify-between px-3 text-left text-sm transition-colors hover:bg-muted",
                    universityId === u.id && "bg-primary/5 text-primary"
                  )}
                >
                  <span className="truncate">
                    {u.name}
                    {u.city ? (
                      <span className="text-muted-foreground"> · {u.city}</span>
                    ) : null}
                  </span>
                  {universityId === u.id ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Commit:

```bash
git add frontend/src/components/onboarding/college-picker.tsx
git commit -m "feat(onboarding): deferred, virtualized college picker

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 5: Rewrite the wizard — persistence, rail, grid, skips, batch, honest failures

**Files:**

- Modify: `frontend/src/components/onboarding/onboarding-wizard.tsx` (full rewrite — replace the entire 819-line file with the code below)
- Read, confirm unchanged: `frontend/src/app/(onboarding)/onboarding/page.tsx` (the wider wizard fits its existing centered `<main>`; no edit)

**Interfaces:**

- Produces: `function OnboardingWizard(): JSX.Element` (same export name/signature — the page import is untouched).
- Consumes: everything Tasks 1–4 produced, plus `motion`/`motionSafe`/`pageEnter`/`useReducedMotion` from `@/lib/motion`, `PageSkeleton` from `@/components/shared/async-states`, `fetchDegradable` from `@/lib/degraded` (all Plan 01), `useUser` from `@clerk/nextjs` (same unconditional-call precedent as every hook in `src/hooks/`).

The two defects being fixed, quoted from the current file. `finish()` (lines 227–270) — 503 lies "Saved" and navigates away losing all state, and every 400's `error` string is discarded by `throw new Error()`:

```ts
      if (res.status === 503) {
        toast.info("Saved — will sync once the database is connected.")
        router.push("/dashboard")
        return
      }
      if (!res.ok) throw new Error()
      toast.success("You're all set!")
      router.push("/dashboard")
    } catch {
      toast.error("Couldn't save. Please try again.")
    } finally {
      setSubmitting(false)
    }
```

And the eager whole-table fetch (lines 151–158) that Task 4's `enabled` prop replaces:

```ts
  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["universities"],
    queryFn: async () => {
      const res = await fetch("/api/universities")
      if (!res.ok) return []
      return res.json()
    },
  })
```

Behavior spec for the new file:

1. All wizard state lives in one `OnboardingDraft`; a `useEffect` writes it to `localStorage` under `draftStorageKey(user?.id)` after hydration; another restores it once `useUser().isLoaded` flips (toast "Picked up where you left off." when a mid-flow draft comes back); `clearDraft` runs only on a 2xx from the API.
2. `StepRail` replaces the dumb progress segments; `Continue` advances `step` and raises `maxStepReached`; rail jumps set `step` only.
3. Skip affordances: step 5 "Skip — use defaults" (defaults are already working: `gradeScaleId: null`, 75%), step 6 "Skip for now" (sets `termSkipped`, payload omits `term`; an "Add a term after all" undo un-skips), step 8 "Skip — finish without it" (submits with zero slots; hidden once cells are painted).
4. Branch step gains the optional **Batch or section** input → top-level `batch` in the payload (the profile field the API always accepted).
5. Timetable step renders `TimetableGrid`; slots carry `room` → per-slot `room` in the payload.
6. `finish()`: 503 → honest error toast, stay on the page, draft intact; non-OK → parse `{ error }` and surface it; 2xx → clear draft, success, `router.push("/dashboard")`; network throw → connection toast.
7. Step content animates in via `pageEnter` + `motionSafe(useReducedMotion(), …)` — the one vocabulary, reduced-motion safe.
8. Grade-scales query converts to `fetchDegradable`, deferred until the year step (`maxStepReached >= 4` prefetches one step ahead), with a muted hint when degraded.

- [ ] Replace the entire contents of `frontend/src/components/onboarding/onboarding-wizard.tsx` with exactly:

```tsx
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import {
  GraduationCap,
  Building2,
  School,
  Check,
  Loader2,
  Plus,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { PageSkeleton } from "@/components/shared/async-states"
import {
  StreamPicker,
  type StreamValue,
} from "@/components/shared/stream-picker"
import { CollegePicker } from "@/components/onboarding/college-picker"
import {
  clearDraft,
  draftStorageKey,
  makeEmptyDraft,
  restoreDraft,
  saveDraft,
  STEPS,
  TOTAL_STEPS,
  type DraftSubject,
  type OnboardingDraft,
} from "@/components/onboarding/onboarding-draft"
import { StepRail } from "@/components/onboarding/step-rail"
import { TimetableGrid } from "@/components/onboarding/timetable-grid"
import { fetchDegradable } from "@/lib/degraded"
import { motion, motionSafe, pageEnter, useReducedMotion } from "@/lib/motion"
import type { GradeScale } from "@/lib/grade-scales"
import { cn } from "@/lib/utils"

const MODES = [
  {
    id: "student",
    label: "Student",
    desc: "Notes, attendance, AI study tools",
    icon: GraduationCap,
    enabled: true,
  },
  {
    id: "teacher",
    label: "Teacher",
    desc: "Courses & assignments",
    icon: School,
    enabled: false,
  },
  {
    id: "institution",
    label: "Institution",
    desc: "Manage your college",
    icon: Building2,
    enabled: false,
  },
]

const BRANCH_SUGGESTIONS: Record<StreamValue, string[]> = {
  ENGINEERING: ["CSE", "ECE", "EEE", "Mechanical", "Civil", "IT"],
  MEDICAL: ["MBBS", "BDS", "B.Pharm", "Nursing", "Physiotherapy", "BAMS"],
  COMMERCE: ["B.Com", "BBA", "CA", "CS", "CMA"],
  OTHER: ["B.Com", "BBA", "BCA", "Arts", "Science"],
}

const YEARS = [
  { label: "1st", value: 1 },
  { label: "2nd", value: 2 },
  { label: "3rd", value: 3 },
  { label: "4th", value: 4 },
  { label: "PG", value: 5 },
]

const LABEL_TYPES = [
  { value: "semester", label: "Semester" },
  { value: "trimester", label: "Trimester" },
  { value: "quarter", label: "Quarter" },
  { value: "term", label: "Term" },
  { value: "year", label: "Year" },
]

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

export function OnboardingWizard() {
  const router = useRouter()
  const { user, isLoaded } = useUser()
  const reduce = useReducedMotion()

  const [draft, setDraft] = useState<OnboardingDraft>(makeEmptyDraft)
  const [hydrated, setHydrated] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [subjectDraft, setSubjectDraft] = useState<DraftSubject>({
    name: "",
    code: "",
    creditHours: "",
  })

  const storageKey = draftStorageKey(user?.id)

  // RESTORE — once Clerk resolves who this is, pick up their saved draft.
  // Refresh at step 8 no longer costs the student everything.
  useEffect(() => {
    if (!isLoaded || hydrated) return
    const restored = restoreDraft(storageKey)
    if (restored) {
      setDraft(restored)
      if (restored.step > 0) toast.info("Picked up where you left off.")
    }
    setHydrated(true)
  }, [isLoaded, hydrated, storageKey])

  // SAVE — mirror every answer into localStorage as it is given.
  useEffect(() => {
    if (!hydrated) return
    saveDraft(storageKey, draft)
  }, [hydrated, storageKey, draft])

  function patch(p: Partial<OnboardingDraft>) {
    setDraft((d) => ({ ...d, ...p }))
  }

  // Grade scales are only needed from step 5 — prefetch one step ahead.
  const { data: scalesData } = useQuery({
    queryKey: ["grade-scales", "onboarding"],
    queryFn: () => fetchDegradable<GradeScale[]>("/api/grade-scales", []),
    enabled: hydrated && draft.maxStepReached >= 4,
  })
  const scales = scalesData?.data ?? []
  const scalesDegraded = scalesData?.degraded ?? false

  const termName = `${LABEL_TYPES.find((l) => l.value === draft.labelType)?.label ?? "Semester"} ${draft.termNumber}`

  const canProceed = [
    Boolean(draft.mode),
    draft.stream !== null,
    draft.universityName.trim().length > 0,
    draft.branch.trim().length > 0,
    draft.year !== null,
    true, // grading + attendance both have working defaults
    draft.termSkipped ||
      (draft.termStart.length > 0 &&
        draft.termEnd.length > 0 &&
        draft.termEnd > draft.termStart),
    draft.subjects.length > 0,
    true, // a timetable can wait; attendance still works without one
  ][draft.step]

  function goNext() {
    const next = Math.min(TOTAL_STEPS - 1, draft.step + 1)
    patch({ step: next, maxStepReached: Math.max(draft.maxStepReached, next) })
  }

  function goBack() {
    patch({ step: Math.max(0, draft.step - 1) })
  }

  function skipStep() {
    if (draft.step === 6) {
      patch({
        termSkipped: true,
        step: 7,
        maxStepReached: Math.max(draft.maxStepReached, 7),
      })
      return
    }
    if (draft.step === TOTAL_STEPS - 1) {
      void finish()
      return
    }
    goNext()
  }

  function addSubject() {
    const name = subjectDraft.name.trim()
    if (!name) return
    patch({ subjects: [...draft.subjects, { ...subjectDraft, name }] })
    setSubjectDraft({ name: "", code: "", creditHours: "" })
  }

  function removeSubject(index: number) {
    patch({
      subjects: draft.subjects.filter((_, i) => i !== index),
      // Slots point at subjects by position, so re-index them rather than
      // leaving rows attached to whichever subject slid into that slot.
      slots: draft.slots
        .filter((s) => s.subjectIndex !== index)
        .map((s) =>
          s.subjectIndex > index
            ? { ...s, subjectIndex: s.subjectIndex - 1 }
            : s
        ),
    })
  }

  async function finish() {
    setSubmitting(true)
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: draft.mode,
          stream: draft.stream,
          universityId: draft.universityId,
          universityName: draft.universityName.trim(),
          branch: draft.branch,
          year: draft.year,
          batch: draft.batch.trim() || null,
          gradeScaleId: draft.gradeScaleId,
          minAttendancePct: draft.minAttendancePct,
          ...(draft.termSkipped
            ? {}
            : {
                term: {
                  name: termName,
                  number: draft.termNumber,
                  labelType: draft.labelType,
                  startDate: draft.termStart,
                  endDate: draft.termEnd,
                },
              }),
          subjects: draft.subjects.map((s) => ({
            name: s.name,
            code: s.code.trim() || null,
            creditHours: s.creditHours ? Number(s.creditHours) : null,
          })),
          slots: draft.slots.map((s) => ({
            subjectIndex: s.subjectIndex,
            day: s.day,
            startTime: s.startTime,
            endTime: s.endTime,
            room: s.room.trim() || null,
          })),
        }),
      })
      if (res.status === 503) {
        // Nothing was written — claiming "Saved" here was the old bug. The
        // draft stays in localStorage, so nothing is lost by staying put.
        toast.error(
          "Nothing saved yet — the server isn't connected. Your answers are safe on this device; try again in a bit."
        )
        return
      }
      if (!res.ok) {
        // Surface whatever detail the API gave (its 400s carry real messages
        // like "endTime must be after startTime") instead of a blind retry.
        let detail = "Couldn't save. Please try again."
        try {
          const body = (await res.json()) as { error?: string }
          if (body.error) detail = body.error
        } catch {
          // Non-JSON error body — keep the generic message.
        }
        toast.error(detail)
        return
      }
      clearDraft(storageKey)
      toast.success("You're all set!")
      router.push("/dashboard")
    } catch {
      toast.error("Couldn't save — check your connection and try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated) {
    return (
      <Card className="w-full max-w-3xl">
        <CardContent className="p-6">
          <PageSkeleton rows={3} />
        </CardContent>
      </Card>
    )
  }

  const stepMeta = STEPS[draft.step]
  const skipLabel =
    draft.step === 5
      ? "Skip — use defaults"
      : draft.step === 8
        ? "Skip — finish without it"
        : "Skip for now"
  const showSkip =
    stepMeta.optional &&
    !submitting &&
    (draft.step !== 8 || draft.slots.length === 0) &&
    (draft.step !== 6 || !draft.termSkipped)

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4 md:flex-row md:items-start md:gap-6">
      <StepRail
        current={draft.step}
        maxReached={draft.maxStepReached}
        onJump={(step) => patch({ step })}
      />

      <Card className="w-full min-w-0 flex-1">
        <CardContent className="flex flex-col gap-6 p-6">
          <motion.div
            key={draft.step}
            {...motionSafe(reduce, {
              variants: pageEnter,
              initial: "initial",
              animate: "animate",
            })}
            className="flex flex-col gap-6"
          >
            {/* Step 0 — Mode */}
            {draft.step === 0 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="How will you use Vespor?"
                  subtitle="You can change this later."
                />
                <div className="flex flex-col gap-2">
                  {MODES.map((m) => {
                    const Icon = m.icon
                    const selected = draft.mode === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!m.enabled}
                        onClick={() => m.enabled && patch({ mode: m.id })}
                        className={cn(
                          "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                          selected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-muted",
                          !m.enabled && "cursor-not-allowed opacity-60"
                        )}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                          <Icon className="h-5 w-5 text-foreground" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            {m.label}
                            {!m.enabled && (
                              <Badge variant="secondary">Soon</Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {m.desc}
                          </div>
                        </div>
                        {selected && <Check className="h-5 w-5 text-primary" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Step 1 — Stream */}
            {draft.step === 1 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="What's your stream?"
                  subtitle="We tailor study tools and the library to your course."
                />
                <StreamPicker
                  value={draft.stream}
                  onSelect={(stream) => patch({ stream })}
                />
              </div>
            )}

            {/* Step 2 — College, typed by the student */}
            {draft.step === 2 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="Which college?"
                  subtitle="Type your college exactly as you'd write it."
                />
                <CollegePicker
                  search={draft.search}
                  universityId={draft.universityId}
                  enabled={hydrated && draft.maxStepReached >= 2}
                  onType={(text) =>
                    patch({
                      search: text,
                      universityId: null,
                      universityName: text,
                    })
                  }
                  onPick={(u) =>
                    patch({
                      universityId: u.id,
                      universityName: u.name,
                      search: u.name,
                    })
                  }
                />
              </div>
            )}

            {/* Step 3 — Branch + batch */}
            {draft.step === 3 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="What do you study?"
                  subtitle="Your branch or course."
                />
                <Input
                  placeholder="e.g. Computer Science"
                  value={draft.branch}
                  onChange={(e) => patch({ branch: e.target.value })}
                />
                <div className="flex flex-wrap gap-2">
                  {BRANCH_SUGGESTIONS[draft.stream ?? "OTHER"].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => patch({ branch: b })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        draft.branch === b
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    className="text-xs font-medium text-muted-foreground"
                    htmlFor="onboarding-batch"
                  >
                    Batch or section{" "}
                    <span className="text-muted-foreground/70">(optional)</span>
                  </label>
                  <Input
                    id="onboarding-batch"
                    placeholder="e.g. A2 or 2023–27"
                    value={draft.batch}
                    onChange={(e) => patch({ batch: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 4 — Year */}
            {draft.step === 4 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="Which year?"
                  subtitle="Pick your current year."
                />
                <div className="grid grid-cols-5 gap-2">
                  {YEARS.map((y) => (
                    <button
                      key={y.value}
                      type="button"
                      onClick={() => patch({ year: y.value })}
                      className={cn(
                        "rounded-lg border py-3 text-sm font-semibold transition-colors",
                        draft.year === y.value
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {y.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 5 — Grading + attendance rule */}
            {draft.step === 5 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="How are you graded?"
                  subtitle="Both of these drive your GPA and bunk calculator."
                />
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Grading scale
                  </label>
                  <select
                    className={fieldClass}
                    value={draft.gradeScaleId ?? ""}
                    onChange={(e) =>
                      patch({ gradeScaleId: e.target.value || null })
                    }
                  >
                    <option value="">Pick later</option>
                    {scales.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {scalesDegraded && (
                    <p className="text-xs text-muted-foreground">
                      Couldn't load grading scales right now — you can pick one
                      later in Settings.
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Minimum attendance required
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[60, 70, 75, 80, 85].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => patch({ minAttendancePct: pct })}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs transition-colors",
                          draft.minAttendancePct === pct
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-border text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {pct}%
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => patch({ minAttendancePct: null })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        draft.minAttendancePct === null
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      No rule
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {draft.minAttendancePct === null
                      ? "No attendance requirement — we'll still track classes."
                      : `We'll warn you before you drop below ${draft.minAttendancePct}%.`}
                  </p>
                </div>
              </div>
            )}

            {/* Step 6 — Term */}
            {draft.step === 6 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="Your current term"
                  subtitle="Marks and subjects are grouped under it."
                />
                {draft.termSkipped ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                      Skipped — subjects will be created without a term. You
                      can add one later from Marks.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={() => patch({ termSkipped: false })}
                    >
                      Add a term after all
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Called a
                        </label>
                        <select
                          className={fieldClass}
                          value={draft.labelType}
                          onChange={(e) =>
                            patch({ labelType: e.target.value })
                          }
                        >
                          {LABEL_TYPES.map((l) => (
                            <option key={l.value} value={l.value}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Number
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          className={fieldClass}
                          value={draft.termNumber}
                          onChange={(e) =>
                            patch({
                              termNumber: Math.min(
                                20,
                                Math.max(1, Number(e.target.value) || 1)
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Starts
                        </label>
                        <input
                          type="date"
                          className={fieldClass}
                          value={draft.termStart}
                          onChange={(e) =>
                            patch({ termStart: e.target.value })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Ends
                        </label>
                        <input
                          type="date"
                          className={fieldClass}
                          value={draft.termEnd}
                          onChange={(e) => patch({ termEnd: e.target.value })}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      This will be saved as <strong>{termName}</strong>.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Step 7 — Subjects */}
            {draft.step === 7 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="Your subjects"
                  subtitle="Add the ones you're taking this term."
                />
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-end gap-2">
                  <Input
                    placeholder="Subject name"
                    value={subjectDraft.name}
                    onChange={(e) =>
                      setSubjectDraft({ ...subjectDraft, name: e.target.value })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addSubject()
                      }
                    }}
                  />
                  <input
                    placeholder="Code"
                    className={cn(fieldClass, "w-20")}
                    value={subjectDraft.code}
                    onChange={(e) =>
                      setSubjectDraft({ ...subjectDraft, code: e.target.value })
                    }
                  />
                  <input
                    placeholder="Cr"
                    type="number"
                    min={0}
                    max={30}
                    className={cn(fieldClass, "w-16")}
                    value={subjectDraft.creditHours}
                    onChange={(e) =>
                      setSubjectDraft({
                        ...subjectDraft,
                        creditHours: e.target.value,
                      })
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    onClick={addSubject}
                    disabled={!subjectDraft.name.trim()}
                    aria-label="Add subject"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {draft.subjects.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {draft.subjects.map((s, i) => (
                      <li
                        key={`${s.name}-${i}`}
                        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                      >
                        <span className="min-w-0 flex-1 truncate text-foreground">
                          {s.name}
                          {s.code ? (
                            <span className="text-muted-foreground">
                              {" "}
                              · {s.code}
                            </span>
                          ) : null}
                        </span>
                        {s.creditHours ? (
                          <span className="text-xs text-muted-foreground">
                            {s.creditHours} cr
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => removeSubject(i)}
                          aria-label={`Remove ${s.name}`}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Add at least one subject — attendance, marks and tasks all
                    hang off these.
                  </p>
                )}
              </div>
            )}

            {/* Step 8 — Timetable paint grid */}
            {draft.step === 8 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="Your weekly timetable"
                  subtitle="Optional — but it's what fills your attendance automatically."
                />
                <TimetableGrid
                  subjects={draft.subjects}
                  slots={draft.slots}
                  onChange={(slots) => patch({ slots })}
                />
              </div>
            )}
          </motion.div>

          {/* Nav */}
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              onClick={goBack}
              disabled={draft.step === 0 || submitting}
            >
              Back
            </Button>
            <div className="flex items-center gap-2">
              {showSkip && (
                <Button
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={skipStep}
                >
                  {skipLabel}
                </Button>
              )}
              {draft.step < TOTAL_STEPS - 1 ? (
                <Button onClick={goNext} disabled={!canProceed}>
                  Continue
                </Button>
              ) : (
                <Button
                  onClick={() => void finish()}
                  disabled={!canProceed || submitting}
                >
                  {submitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Finish
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Run: `npm run lint` (repo root) — expected clean.
- [ ] Manual verification — `npm run dev`, open `http://localhost:3000/onboarding` signed in (if you 307 to `/launching-soon`, your signed-in email must be in `ADMIN_EMAILS` in `frontend/.env.local` — same technique as the 2026-07-28 walkthrough). Check, in order:
  - Desktop rail shows 9 labeled steps, "opt" tags on Grading/Term/Timetable; mobile width (devtools ≤ 768px) shows the tappable strip instead.
  - Answer through step 4, then **refresh the page** → toast "Picked up where you left off.", same step, same answers. DevTools → Application → Local Storage shows one `vespor:onboarding:v1:user_…` key.
  - Rail jump-back: from step 4 click "Stream" → lands on step 1; forward steps beyond the furthest visited are disabled.
  - College step: type 2+ characters → suggestion list appears (Network tab shows `/api/universities` fired only on reaching this step, not on wizard load); picking a row fills the input; free text without picking still proceeds.
  - Branch step shows the "Batch or section" input; enter "A2".
  - Term step: default start date is **today's local date** (test near midnight is impractical — instead verify in console: `new Date().toISOString().slice(0,10)` vs the prefilled value differ when your local date and UTC date differ). "Skip for now" jumps to Subjects; going Back shows the skipped notice + "Add a term after all".
  - Timetable: add 3 subjects at step 7, then paint ~6 cells across days; chips show per-subject counts; typing a Room before painting sets `title` (hover a painted cell); tapping a filled cell removes it. "Skip — finish without it" visible only while zero cells are painted.
  - Finish → success toast → `/dashboard`; the localStorage draft key is **gone**; re-visiting `/onboarding` starts clean at step 0 (and a re-submit cannot duplicate — API idempotency).
  - Verify payload in the Network tab: top-level `batch: "A2"`, each slot carries `room`, and `term` present (or absent if you finished with term skipped).
  - Reduced motion: toggle "Emulate CSS prefers-reduced-motion" in devtools rendering tab → step changes swap with no slide/fade.
- [ ] Commit:

```bash
git add frontend/src/components/onboarding/onboarding-wizard.tsx
git commit -m "feat(onboarding): rebuild wizard — refresh-proof draft, paint grid, skips, honest failure toasts

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 6: `FinishSetupInvite` — abandon recovery for `/dashboard`

**Files:**

- Create: `frontend/src/components/onboarding/finish-setup-invite.tsx`

**Interfaces:**

- Produces: `function FinishSetupInvite(): JSX.Element | null` — self-contained: does its own detection and renders `null` unless the invite applies, so **Plan 02 mounts `<FinishSetupInvite />` unconditionally** on `/dashboard` (contracts §10.9 obligation; this plan does NOT touch `dashboard/page.tsx`).
- Consumes: `useSubjects` from `@/hooks/use-subjects` (post-Plan 01 shape with `degraded`), `fetchDegradable` from `@/lib/degraded`, `useUser`, `Button` (`asChild`), `next/link`.

Rules: show only when subjects AND semesters have both **loaded successfully** (not pending, not error, not degraded — a service outage must never nag a set-up user) and both are empty — i.e. `POST /api/onboarding/complete` never created anything for this account. "Explore the app first" dismisses for the session (sessionStorage), so the invite is dominant but not a trap. No serif accent (contracts §6: those live only in `PageHeader`). The semesters query key is new (`["semesters", user?.id]` — no existing consumer, verified by grep) and follows the user-scoped convention.

- [ ] Write `frontend/src/components/onboarding/finish-setup-invite.tsx` with exactly:

```tsx
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { GraduationCap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fetchDegradable } from "@/lib/degraded"
import { useSubjects } from "@/hooks/use-subjects"

type Semester = { id: string }

const DISMISS_KEY = "vespor:setup-invite-dismissed"

/**
 * Abandon recovery. Mounted unconditionally on /dashboard (by Plan 02): when
 * the account has zero subjects AND no semester, onboarding was abandoned —
 * the only other way into /onboarding is Clerk's after-sign-up redirect, so
 * this full-screen invite is the way back. Renders null in every other case,
 * including loading/degraded (an outage must never nag a set-up user).
 */
export function FinishSetupInvite() {
  const { user } = useUser()
  const subjectsQuery = useSubjects()
  const semestersQuery = useQuery({
    queryKey: ["semesters", user?.id],
    queryFn: () => fetchDegradable<Semester[]>("/api/semesters", []),
    staleTime: 60 * 1000,
  })
  // Start dismissed so the overlay can never flash before sessionStorage
  // has been read (it is unreachable during SSR).
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1")
    } catch {
      setDismissed(false)
    }
  }, [])

  const subjects = subjectsQuery.data
  const semesters = semestersQuery.data?.data
  const settled =
    subjects !== undefined &&
    semestersQuery.data !== undefined &&
    !subjectsQuery.isError &&
    !semestersQuery.isError &&
    !subjectsQuery.degraded &&
    !semestersQuery.data.degraded

  if (dismissed || !settled) return null
  if (subjects.length > 0 || (semesters?.length ?? 0) > 0) return null

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1")
    } catch {
      // Storage unavailable — dismissal lasts this render tree only.
    }
    setDismissed(true)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="finish-setup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm"
    >
      <div className="panel flex w-full max-w-md flex-col items-center gap-4 rounded-xl px-6 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
          <GraduationCap aria-hidden className="h-6 w-6 text-primary" />
        </div>
        <h2
          id="finish-setup-title"
          className="font-display text-2xl font-semibold tracking-tight text-foreground"
        >
          Finish setting up
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Your account has no subjects yet, so there's nothing to track. Two
          minutes of setup gives you attendance, marks and a timetable.
        </p>
        <Button asChild className="mt-1">
          <Link href="/onboarding">Finish setup</Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={dismiss}
        >
          Explore the app first
        </Button>
      </div>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean (component exports; Plan 02 is the mount).
- [ ] Manual verification (best-effort until Plan 02 mounts it): temporarily render `<FinishSetupInvite />` in a scratch check if desired, but do NOT commit any mount — the committed check is type-level only; the behavioral walkthrough belongs to Plan 02's dashboard task.
- [ ] Commit:

```bash
git add frontend/src/components/onboarding/finish-setup-invite.tsx
git commit -m "feat(onboarding): FinishSetupInvite abandon-recovery overlay for /dashboard

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 7: Full correctness bar + end-to-end walkthrough

**Files:**

- Modify: none expected (fix-ups only, if the bar finds something — commit any fix to the file it touches, never `git add -A`)

- [ ] Run: `npm run lint` (repo root) — expected clean.
- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Run: `npm run build` (repo root) — expected clean; confirm the build output still lists `/onboarding` and that no route URL changed.
- [ ] Grep guards (each expected to return nothing):
  - `grep -rn "rounded-2xl\|rounded-3xl" frontend/src/components/onboarding` — radius law.
  - `grep -rn "toISOString" frontend/src/components/onboarding` — the UTC bug stays dead.
  - `grep -rn "serif-accent" frontend/src/components/onboarding` — accents live only in `PageHeader`.
  - `grep -rn "transition={{" frontend/src/components/onboarding` — no inline framer duration literals; everything goes through `@/lib/motion`.
- [ ] Full manual walkthrough on the dev server: complete a fresh onboarding end-to-end (all 9 steps, one refresh mid-way, one rail jump-back, one skip, paint ≥5 timetable cells with a room) and confirm `/dashboard` shows the created subjects and today's materialized sessions.
- [ ] If any fix was needed, commit it file-by-file with a `fix(onboarding): …` message carrying the same trailers as above; otherwise nothing to commit.
