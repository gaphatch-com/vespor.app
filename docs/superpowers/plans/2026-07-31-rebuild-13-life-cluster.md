# Life cluster rebuild — `/expenses`, `/schedule` — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the two Life-destination surfaces the corpus never owned — split `/expenses`' five inline components out, give both pages the four states, fix the AI-quota dead end and a UTC date bug, and link both from the `/life` hub.

**Architecture:** `/expenses` is a 484-line file holding five components and a colour map; they move to `components/expenses/*` and the page becomes composition. `/schedule` keeps its shape but gains the state ladder, loses `cr-boot`, and gets its date arithmetic corrected. Both hooks carry the degraded envelope as of Plan 11. Two new `HubSection` cards join `/life`.

**Tech Stack:** Next.js 14 App Router, TanStack Query v5, Recharts, Tailwind 3.4, shadcn/ui, lucide-react, sonner.

## Global Constraints

- Prettier: **no semicolons**, double quotes, 2-space indent, `trailingComma: es5`.
- Bar: `npm run lint`, `npx tsc --noEmit`, `npm run build` clean from the repo root.
- **No API route, Zod schema, or Prisma model changes.**
- Semantic tokens only. The existing `CATEGORY_COLORS` map already uses `hsl(var(--…))` — keep that approach when it moves.
- `cr-boot` and `tick-corners` are banned (parent spec §5.3/§5.4). Remove, don't substitute.
- Never `git add -A`.

## The three defects this cluster fixes

1. **`/expenses` has no error branch anywhere.** A failed summary fetch renders "Nothing logged in this window yet"; a failed list fetch renders "No expenses yet". A student who logged forty expenses is told they logged none.
2. **The AI daily cap is a dead end here.** `/api/ai/expenses/summarize` returns `{ error, upgradeRequired: true }` at 429, and the page turns it into a red toast that vanishes. Every other AI surface renders `UpgradeCta` (parent spec §6). `isQuotaError()` from `@/components/ai/upgrade-cta` already matches the exact server string.
3. **`/schedule` computes "today" in UTC.** `toDateStr` is `d.toISOString().slice(0, 10)`. For an IST student (UTC+5:30) between midnight and 05:30 local, `toISOString()` still reports *yesterday*, so the page opens on the wrong day and "Today" labels the wrong date. The fix is local-calendar formatting, not a timezone library.

## File Structure

| File | Change | Responsibility after |
| --- | --- | --- |
| `frontend/src/components/expenses/expense-format.ts` | create | `formatInr()` + `CATEGORY_COLORS`, shared by four consumers |
| `frontend/src/components/expenses/add-expense-form.tsx` | create | The log form |
| `frontend/src/components/expenses/spend-chart.tsx` | create | Bar chart + its own states |
| `frontend/src/components/expenses/category-breakdown.tsx` | create | Pie + legend + its own states |
| `frontend/src/components/expenses/ai-summary-card.tsx` | create | AI summary, quota CTA included |
| `frontend/src/components/expenses/recent-expenses.tsx` | create | The list + delete |
| `frontend/src/app/(dashboard)/expenses/page.tsx` | modify | Composition + granularity state only |
| `frontend/src/app/(dashboard)/schedule/page.tsx` | modify | States, local dates, no `cr-boot` |
| `frontend/src/components/life/expenses-section.tsx` | create | Hub card |
| `frontend/src/components/life/schedule-section.tsx` | create | Hub card |
| `frontend/src/app/(dashboard)/life/page.tsx` | modify | Two new sections in the grid |

---

### Task 1: Extract the shared expense formatting

**Files:**
- Create: `frontend/src/components/expenses/expense-format.ts`

**Interfaces:**
- Produces: `formatInr(n: number): string` · `CATEGORY_COLORS: Record<ExpenseCategory, string>` — consumed by Tasks 2–5.

- [ ] **Step 1: Create the module**

```ts
import type { ExpenseCategory } from "@/hooks/use-expenses"

// Semantic tokens only (no hardcoded hex), cycled with opacity to get 8
// distinguishable slices from a 3-color palette.
export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  FOOD: "hsl(var(--primary))",
  TRANSPORT: "hsl(var(--tertiary))",
  RENT: "hsl(var(--destructive))",
  BOOKS_SUPPLIES: "hsl(var(--primary) / 0.55)",
  SUBSCRIPTIONS: "hsl(var(--tertiary) / 0.55)",
  ENTERTAINMENT: "hsl(var(--destructive) / 0.55)",
  HEALTH: "hsl(var(--primary) / 0.3)",
  OTHER: "hsl(var(--muted-foreground))",
}

export function formatInr(n: number) {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/expenses/expense-format.ts
git commit -m "refactor(expenses): shared category colours and INR formatting"
```

---

### Task 2: Extract the four data components, each owning its states

**Files:**
- Create: `frontend/src/components/expenses/add-expense-form.tsx`, `spend-chart.tsx`, `category-breakdown.tsx`, `recent-expenses.tsx`

**Interfaces:**
- Consumes: `useExpenses()`, `useExpenseSummary(granularity)`, `useCreateExpense()`, `useDeleteExpense()` from `@/hooks/use-expenses` — all carrying `{ isPending, isError, degraded, refetch }` since Plan 11 · `formatInr`, `CATEGORY_COLORS` (Task 1)
- Produces: `AddExpenseForm()` · `SpendChart({ granularity }: { granularity: Granularity })` · `CategoryBreakdown({ granularity }: { granularity: Granularity })` · `RecentExpenses()` — all consumed by the page (Task 4) and, for `RecentExpenses`, nothing else.

- [ ] **Step 1: Move `AddExpenseForm` verbatim**

Cut the existing `AddExpenseForm` (page lines 62–145) into `add-expense-form.tsx` with `"use client"` at the top and `export function AddExpenseForm()`. Its imports: `useState` from react, `Plus` from lucide-react, `toast` from sonner, `Button`/`Input`/`Select*` from `@/components/ui/*`, and `useCreateExpense`, `EXPENSE_CATEGORIES`, `CATEGORY_LABELS`, `type ExpenseCategory` from `@/hooks/use-expenses`. No behavior change.

- [ ] **Step 2: Move the chart and give it the error branch**

`spend-chart.tsx` holds what was `SpendOverTimeChart`, with the loading branch replaced by the ladder:

```tsx
  const { data: summary, isPending, isError, degraded, refetch } =
    useExpenseSummary(granularity)

  if (isPending) return <Skeleton className="h-64 w-full rounded-md" />
  // Without this, a failed summary fetch rendered "Nothing logged in this
  // window yet" — an outage reported as an empty wallet.
  if (isError || degraded) return <ErrorCard onRetry={() => void refetch()} />
```

Everything below (the `buckets.length === 0` message and the `ResponsiveContainer`) is unchanged.

- [ ] **Step 3: Move the pie the same way**

`category-breakdown.tsx` holds what was `CategoryPie`, renamed `CategoryBreakdown`, with the identical ladder inserted before the `slices.length === 0` branch. Keep the `useMemo` over `summary?.totalsByCategory` exactly as it is — note it must stay **above** the early returns, since hooks cannot run conditionally.

- [ ] **Step 4: Move the list with its ladder**

`recent-expenses.tsx` holds what was `RecentExpenses`, with:

```tsx
  const { data: expenses, isPending, isError, degraded, refetch } = useExpenses()
```

and the `isLoading` skeleton branch becoming `isPending`, followed by an `isError || degraded` branch rendering `ErrorCard`, then the existing empty state, then the list.

- [ ] **Step 5: Typecheck**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/expenses/
git commit -m "feat(expenses): extract form, chart, breakdown and list, each with an error state"
```

---

### Task 3: The AI summary card stops swallowing the quota 429

**Files:**
- Create: `frontend/src/components/expenses/ai-summary-card.tsx`

**Interfaces:**
- Consumes: `useSummarizeSpending()` from `@/hooks/use-expenses` (rethrows the server's `error` string) · `isQuotaError(e: unknown): boolean` and `UpgradeCta({ body?, className? })` from `@/components/ai/upgrade-cta`
- Produces: `AiSummaryCard({ granularity }: { granularity: Granularity })`

- [ ] **Step 1: Write the component**

```tsx
"use client"

import { useState } from "react"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { UpgradeCta, isQuotaError } from "@/components/ai/upgrade-cta"
import { useSummarizeSpending } from "@/hooks/use-expenses"
import { formatInr } from "@/components/expenses/expense-format"
import type { Granularity } from "@/lib/expenses"

export function AiSummaryCard({ granularity }: { granularity: Granularity }) {
  const summarize = useSummarizeSpending()
  // The daily cap is a state of the surface, not a transient message: a toast
  // that vanishes leaves the student staring at a button that does nothing.
  const [quotaReached, setQuotaReached] = useState(false)

  async function run() {
    setQuotaReached(false)
    try {
      await summarize.mutateAsync(granularity)
    } catch (err) {
      if (isQuotaError(err)) {
        setQuotaReached(true)
        return
      }
      toast.error(
        err instanceof Error ? err.message : "Couldn't summarize spending"
      )
    }
  }

  const result = summarize.data?.summary

  return (
    <div className="flex flex-col gap-4">
      <Button
        type="button"
        variant="secondary"
        className="pressable self-start"
        disabled={summarize.isPending}
        onClick={run}
      >
        <Sparkles className="h-4 w-4" />
        {summarize.isPending
          ? "Thinking..."
          : result
            ? `Re-summarize (${granularity})`
            : `Summarize my ${granularity} spending`}
      </Button>

      {quotaReached ? (
        <UpgradeCta body="Free includes 3 AI generations a day. Student Pro removes the cap." />
      ) : null}

      {result ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-foreground">
            {result.headline}
          </p>
          <p className="text-sm text-muted-foreground">{result.trend}</p>
          {result.topCategories.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {result.topCategories.map((c) => (
                <li key={c.category} className="text-sm">
                  <span className="font-medium text-foreground">
                    {c.category}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    — {formatInr(c.amount)} · {c.note}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="panel rounded-md p-3">
            <p className="label-mono text-[11px] uppercase tracking-[0.14em] text-primary">
              Tip
            </p>
            <p className="mt-1 text-sm text-foreground">{result.tip}</p>
          </div>
        </div>
      ) : !quotaReached ? (
        <p className="text-sm text-muted-foreground">
          AI reads your logged expenses and gives you a plain-language read on
          where your money went, plus one concrete suggestion.
        </p>
      ) : null}
    </div>
  )
}
```

`tick-corners` is dropped from the tip card in the move.

- [ ] **Step 2: Typecheck and commit**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/expenses/ai-summary-card.tsx
git commit -m "feat(expenses): AI quota renders the upgrade CTA instead of a vanishing toast"
```

---

### Task 4: The page becomes composition

**Files:**
- Modify: `frontend/src/app/(dashboard)/expenses/page.tsx`

- [ ] **Step 1: Replace the file**

```tsx
"use client"

import { useState } from "react"
import { IndianRupee, Sparkles } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { AddExpenseForm } from "@/components/expenses/add-expense-form"
import { AiSummaryCard } from "@/components/expenses/ai-summary-card"
import { CategoryBreakdown } from "@/components/expenses/category-breakdown"
import { RecentExpenses } from "@/components/expenses/recent-expenses"
import { SpendChart } from "@/components/expenses/spend-chart"
import type { Granularity } from "@/lib/expenses"

export default function ExpensesPage() {
  const [granularity, setGranularity] = useState<Granularity>("weekly")

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Expenses"
        subtitle="Track spending and spot where your money actually goes."
        action={<IndianRupee className="h-5 w-5 text-muted-foreground" />}
      />

      <Panel title="Log an expense" bodyClassName="p-4">
        <AddExpenseForm />
      </Panel>

      <Panel
        title="Spend over time"
        headerRight={
          <div className="flex gap-1">
            {(["weekly", "monthly"] as const).map((g) => (
              <Button
                key={g}
                type="button"
                size="sm"
                variant={granularity === g ? "default" : "secondary"}
                onClick={() => setGranularity(g)}
              >
                {g === "weekly" ? "Weekly" : "Monthly"}
              </Button>
            ))}
          </div>
        }
        bodyClassName="p-4"
      >
        <SpendChart granularity={granularity} />
      </Panel>

      <Panel title="By category" bodyClassName="p-4">
        <CategoryBreakdown granularity={granularity} />
      </Panel>

      <Panel
        title="AI summary"
        headerRight={<Sparkles className="h-4 w-4 text-muted-foreground" />}
        bodyClassName="p-4"
      >
        <AiSummaryCard granularity={granularity} />
      </Panel>

      <Panel title="Recent expenses" bodyClassName="p-2 pt-3">
        <RecentExpenses />
      </Panel>
    </div>
  )
}
```

484 lines become roughly 70.

- [ ] **Step 2: Typecheck, lint, commit**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit && cd .. && npm run lint`
Expected: both exit 0.

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/expenses/page.tsx
git commit -m "refactor(expenses): page is composition, 484 lines to ~70"
```

---

### Task 5: `/schedule` — local dates, four states, no `cr-boot`

**Files:**
- Modify: `frontend/src/app/(dashboard)/schedule/page.tsx`

- [ ] **Step 1: Fix the date helper**

Replace:

```tsx
function toDateStr(d: Date) {
  return d.toISOString().slice(0, 10)
}
```

with:

```tsx
// Local calendar date, NOT `toISOString().slice(0, 10)`. For an IST student
// (UTC+5:30) between midnight and 05:30, the UTC date is still yesterday, so
// the ISO form opened the page on the wrong day and labelled it "Today".
function toDateStr(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}
```

- [ ] **Step 2: Add the state ladder**

Change the hook destructures:

```tsx
  const {
    data: classSlots,
    isPending: slotsPending,
    isError: slotsError,
    degraded: slotsDegraded,
    refetch: refetchSlots,
  } = useClassSlots()
  const {
    data: blocks,
    isPending: blocksPending,
    isError: blocksError,
    degraded: blocksDegraded,
    refetch: refetchBlocks,
  } = useSchedule(date)

  const isPending = slotsPending || blocksPending
  const hasError = slotsError || blocksError || slotsDegraded || blocksDegraded
```

and the render branch:

```tsx
      {isPending ? (
        <PageSkeleton rows={4} />
      ) : hasError ? (
        <ErrorCard
          onRetry={() => {
            void refetchSlots()
            void refetchBlocks()
          }}
        />
      ) : timeline.length > 0 ? (
        ...unchanged...
      ) : (
        ...empty state, Step 3...
      )}
```

Import `ErrorCard`/`PageSkeleton` from `@/components/shared/async-states` and drop the now-unused `Skeleton` import.

If `useClassSlots` does not expose `degraded` (it was in Plan 01's converted set, so it should), use only its `isError` and leave a comment saying so rather than inventing the field.

- [ ] **Step 3: Make the empty state say which empty it is**

A day with no classes and a day where nothing was generated read identically today. Replace the single `EmptyState` with:

```tsx
        <EmptyState
          icon={Sparkles}
          title={
            hasClassesToday
              ? "Nothing scheduled around your classes"
              : "No classes on this day"
          }
          description={
            hasClassesToday
              ? "Generate a plan to fill the gaps between today's classes with overdue work and weak subjects."
              : "Generate a plan anyway to block out study time, or add your own block."
          }
          action={{ label: "Generate", onClick: onGenerate }}
        />
```

with, above the return:

```tsx
  const hasClassesToday = (classSlots ?? []).some((s) => s.day === dayKey)
```

- [ ] **Step 4: Drop `cr-boot`**

```tsx
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
```

- [ ] **Step 5: Typecheck and commit**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/frontend && npx tsc --noEmit`
Expected: exit 0.

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/app/\(dashboard\)/schedule/page.tsx
git commit -m "fix(schedule): local calendar dates, four states, cr-boot out"
```

---

### Task 6: `/life` hub links both surfaces

**Files:**
- Create: `frontend/src/components/life/expenses-section.tsx`, `frontend/src/components/life/schedule-section.tsx`
- Modify: `frontend/src/app/(dashboard)/life/page.tsx`

**Interfaces:**
- Consumes: `HubSection` from `@/components/study/hub-section` (shared, per cross-plan note 12) · `useExpenseSummary("weekly")` · `useSchedule(todayLocalDate)`
- Produces: `ExpensesSection()` · `ScheduleSection()`, both rendered by `/life`

Each section owns its own hook and its own four states — the hub page owns no data, which is what keeps one failed hook from blanking the page.

- [ ] **Step 1: Write `expenses-section.tsx`**

Header shows this week's total; body lists the top three categories by spend; empty state points at `/expenses`.

- [ ] **Step 2: Write `schedule-section.tsx`**

Header shows today's block count; body lists the next three blocks by `startTime`; empty state offers "Open schedule". Compute today's date string with the same local-calendar helper as Task 5 — copy the four lines rather than importing from a page file.

- [ ] **Step 3: Add both to the grid in `/life`, after `MarksSection`**

- [ ] **Step 4: Typecheck, lint, commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git add frontend/src/components/life/expenses-section.tsx frontend/src/components/life/schedule-section.tsx frontend/src/app/\(dashboard\)/life/page.tsx
git commit -m "feat(life): hub links expenses and smart schedule"
```

---

### Task 7: Cluster gate

- [ ] **Step 1: Grep gates**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
grep -rn "cr-boot\|tick-corners" frontend/src/app/\(dashboard\)/expenses frontend/src/app/\(dashboard\)/schedule frontend/src/components/expenses
grep -rn "toISOString().slice(0, 10)" frontend/src/app/\(dashboard\)/schedule
```

Expected: no hits from either.

- [ ] **Step 2: Full bar**

Run: `npm run lint && cd frontend && npx tsc --noEmit && cd .. && npm run build`
Expected: all exit 0.

- [ ] **Step 3: Browser verification**

Dev server, signed in: `/expenses` renders all four states (force a failure to prove `ErrorCard` appears where "No expenses yet" used to); the AI button renders `UpgradeCta` once the daily cap is hit rather than a toast; `/schedule` opens on the correct local day before 05:30 IST; `/life` shows both new cards and each navigates in one click.

- [ ] **Step 4: Append to the cross-plan notes, then commit**

Record the three defects fixed, the component split, and anything that deviated from this plan.
