"use client"

import { useMemo } from "react"
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import {
  CATEGORY_COLORS,
  formatInr,
} from "@/features/expenses/components/expense-format"
import {
  useExpenseSummary,
  CATEGORY_LABELS,
  type ExpenseCategory,
} from "@/features/expenses/hooks/use-expenses"
import type { Granularity } from "@/features/expenses/expenses"

export function CategoryBreakdown({
  granularity,
}: {
  granularity: Granularity
}) {
  const {
    data: summary,
    isPending,
    isError,
    degraded,
    refetch,
  } = useExpenseSummary(granularity)

  // Stays above the early returns — hooks cannot run conditionally.
  const slices = useMemo(() => {
    const totals = summary?.totalsByCategory ?? {}
    return Object.entries(totals)
      .map(([category, amount]) => ({
        category: category as ExpenseCategory,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [summary])

  if (isPending) return <Skeleton className="h-64 w-full rounded-md" />

  if (isError || degraded) return <ErrorCard onRetry={() => void refetch()} />

  if (slices.length === 0) {
    return (
      <p className="px-3 py-10 text-center text-sm text-muted-foreground">
        No spend to break down yet.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <ResponsiveContainer
        width="100%"
        height={220}
        className="sm:max-w-[220px]"
      >
        <PieChart>
          <Pie
            data={slices}
            dataKey="amount"
            nameKey="category"
            innerRadius={50}
            outerRadius={90}
            paddingAngle={2}
            strokeWidth={0}
          >
            {slices.map((s) => (
              <Cell key={s.category} fill={CATEGORY_COLORS[s.category]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid hsl(var(--border))",
              background: "hsl(var(--card))",
              fontSize: 12,
            }}
            formatter={(value, _name, entry) => {
              const payload = entry?.payload as
                | { category?: ExpenseCategory }
                | undefined
              const category = payload?.category
              return [
                formatInr(Number(value) || 0),
                category ? CATEGORY_LABELS[category] : "",
              ]
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <ul className="flex flex-1 flex-col gap-1.5">
        {slices.map((s) => (
          <li
            key={s.category}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="flex items-center gap-2 text-foreground">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: CATEGORY_COLORS[s.category] }}
              />
              {CATEGORY_LABELS[s.category]}
            </span>
            <span className="readout shrink-0 text-xs text-muted-foreground">
              {formatInr(s.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
