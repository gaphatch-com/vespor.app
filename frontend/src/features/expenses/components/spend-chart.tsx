"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { formatInr } from "@/features/expenses/components/expense-format"
import { useExpenseSummary } from "@/features/expenses/hooks/use-expenses"
import type { Granularity } from "@/features/expenses/expenses"

export function SpendChart({ granularity }: { granularity: Granularity }) {
  const {
    data: summary,
    isPending,
    isError,
    degraded,
    refetch,
  } = useExpenseSummary(granularity)

  if (isPending) return <Skeleton className="h-64 w-full rounded-md" />

  // Without this branch a failed summary fetch rendered "Nothing logged in
  // this window yet" — an outage reported to the student as an empty wallet.
  if (isError || degraded) return <ErrorCard onRetry={() => void refetch()} />

  const buckets = summary?.buckets ?? []
  if (buckets.length === 0) {
    return (
      <p className="px-3 py-10 text-center text-sm text-muted-foreground">
        Nothing logged in this window yet.
      </p>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={buckets} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke="hsl(var(--muted-foreground))"
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke="hsl(var(--muted-foreground))"
          tickFormatter={(v) => formatInr(v)}
          width={64}
        />
        <Tooltip
          cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid hsl(var(--border))",
            background: "hsl(var(--card))",
            fontSize: 12,
          }}
          formatter={(value) => [formatInr(Number(value) || 0), "Spent"]}
        />
        <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
