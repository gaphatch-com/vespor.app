"use client"

import { useRouter } from "next/navigation"
import { Wallet } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import {
  CATEGORY_COLORS,
  formatInr,
} from "@/features/expenses/components/expense-format"
import {
  useExpenseSummary,
  CATEGORY_LABELS,
  type ExpenseCategory,
} from "@/features/expenses/hooks/use-expenses"

export function ExpensesSection() {
  const router = useRouter()
  const {
    data: summary,
    isPending,
    isError,
    degraded,
    refetch,
  } = useExpenseSummary("weekly")

  const top = Object.entries(summary?.totalsByCategory ?? {})
    .map(([category, amount]) => ({
      category: category as ExpenseCategory,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)

  return (
    <HubSection
      title="Expenses"
      href="/expenses"
      linkLabel="All spending"
      headerRight={
        summary && summary.grandTotal > 0 ? (
          <span className="readout text-xs tabular-nums text-muted-foreground">
            {formatInr(summary.grandTotal)} this week
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : top.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nothing logged this week"
          description="Log what you spend and the pattern shows up on its own."
          action={{
            label: "Log an expense",
            onClick: () => router.push("/expenses"),
          }}
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {top.map((t) => (
            <li
              key={t.category}
              className="flex items-center gap-3 rounded-lg px-3 py-2"
            >
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: CATEGORY_COLORS[t.category] }}
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                {CATEGORY_LABELS[t.category]}
              </span>
              <span className="readout shrink-0 text-xs tabular-nums text-muted-foreground">
                {formatInr(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </HubSection>
  )
}
