"use client"

import { Trash2, Wallet } from "lucide-react"
import { toast } from "sonner"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  CATEGORY_COLORS,
  formatInr,
} from "@/features/expenses/components/expense-format"
import {
  useExpenses,
  useDeleteExpense,
  CATEGORY_LABELS,
  type Expense,
} from "@/features/expenses/hooks/use-expenses"

export function RecentExpenses() {
  const { data: expenses, isPending, isError, degraded, refetch } = useExpenses()
  const del = useDeleteExpense()
  const confirm = useConfirm()

  async function remove(expense: Expense) {
    const ok = await confirm({
      title: "Delete this expense?",
      description: `${formatInr(expense.amount)} (${CATEGORY_LABELS[expense.category]}) will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(expense.id)
      toast.success("Expense deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  if (isPending) return <PageSkeleton rows={3} />

  // A failed fetch used to render "No expenses yet" — telling a student who
  // logged forty of them that they had logged none.
  if (isError || degraded) return <ErrorCard onRetry={() => void refetch()} />

  const list = expenses ?? []
  if (list.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title="No expenses yet"
        description="Log your first expense above to start seeing patterns."
      />
    )
  }

  return (
    <ul>
      {list.slice(0, 20).map((e) => (
        <li
          key={e.id}
          className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted/60"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: CATEGORY_COLORS[e.category] }}
          />
          <span className="min-w-0 flex-1 truncate">
            {e.note || CATEGORY_LABELS[e.category]}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {new Date(e.date).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </span>
          <span className="readout shrink-0 text-sm font-medium tabular-nums">
            {formatInr(e.amount)}
          </span>
          <button
            type="button"
            onClick={() => remove(e)}
            aria-label="Delete expense"
            className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  )
}
