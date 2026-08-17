"use client"

import { Button } from "@/components/ui/button"
import { ErrorCard } from "@/components/shared/async-states"
import { Skeleton } from "@/components/ui/skeleton"
import { formatInr } from "@/features/expenses/components/expense-format"
import {
  useExpenseSummary,
  CATEGORY_LABELS,
  type ExpenseCategory,
} from "@/features/expenses/hooks/use-expenses"
import type { Granularity } from "@/features/expenses/expenses"

/**
 * The page asks "where does my money go?" — this answers it before any chart
 * does. The total was fetched but never shown on this page at all; it only
 * appeared on the /life hub card. A student had to read a bar chart to learn
 * what they had spent.
 */
export function SpendHeadline({
  granularity,
  onGranularityChange,
}: {
  granularity: Granularity
  onGranularityChange: (g: Granularity) => void
}) {
  const {
    data: summary,
    isPending,
    isError,
    degraded,
    refetch,
  } = useExpenseSummary(granularity)

  const window = granularity === "weekly" ? "This week" : "This month"

  const leader = Object.entries(summary?.totalsByCategory ?? {})
    .map(([category, amount]) => ({
      category: category as ExpenseCategory,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)[0]

  const total = summary?.grandTotal ?? 0
  const share = leader && total > 0 ? Math.round((leader.amount / total) * 100) : 0

  return (
    <div className="panel flex flex-col gap-4 rounded-xl p-5">
      <div className="flex items-start justify-between gap-4">
        <span className="label-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          {window}
        </span>
        <div className="flex shrink-0 gap-1">
          {(["weekly", "monthly"] as const).map((g) => (
            <Button
              key={g}
              type="button"
              size="sm"
              variant={granularity === g ? "default" : "secondary"}
              onClick={() => onGranularityChange(g)}
            >
              {g === "weekly" ? "Weekly" : "Monthly"}
            </Button>
          ))}
        </div>
      </div>

      {isPending ? (
        <Skeleton className="h-14 w-48 rounded-md" />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className="font-display text-5xl font-semibold tabular-nums tracking-tight text-foreground">
            {formatInr(total)}
          </p>
          <p className="text-sm text-muted-foreground">
            {summary?.count
              ? leader
                ? `${CATEGORY_LABELS[leader.category]} leads at ${formatInr(leader.amount)} — ${share}% of everything you logged.`
                : `${summary.count} expense${summary.count === 1 ? "" : "s"} logged.`
              : "Nothing logged in this window yet — add one below."}
          </p>
        </div>
      )}
    </div>
  )
}
