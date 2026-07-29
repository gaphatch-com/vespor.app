"use client"

import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { IndianRupee, Plus, Sparkles, Trash2, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  useExpenses,
  useExpenseSummary,
  useCreateExpense,
  useDeleteExpense,
  useSummarizeSpending,
  EXPENSE_CATEGORIES,
  CATEGORY_LABELS,
  type ExpenseCategory,
  type Expense,
} from "@/hooks/use-expenses"
import type { Granularity } from "@/lib/expenses"

// Semantic tokens only (no hardcoded hex), cycled with opacity to get 8
// distinguishable slices from a 3-color palette.
const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  FOOD: "hsl(var(--primary))",
  TRANSPORT: "hsl(var(--tertiary))",
  RENT: "hsl(var(--destructive))",
  BOOKS_SUPPLIES: "hsl(var(--primary) / 0.55)",
  SUBSCRIPTIONS: "hsl(var(--tertiary) / 0.55)",
  ENTERTAINMENT: "hsl(var(--destructive) / 0.55)",
  HEALTH: "hsl(var(--primary) / 0.3)",
  OTHER: "hsl(var(--muted-foreground))",
}

function formatInr(n: number) {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
}

function AddExpenseForm() {
  const create = useCreateExpense()
  const [amount, setAmount] = useState("")
  const [category, setCategory] = useState<ExpenseCategory>("FOOD")
  const [note, setNote] = useState("")

  async function submit() {
    const value = Number(amount)
    if (!value || value <= 0) {
      toast.error("Enter an amount")
      return
    }
    try {
      await create.mutateAsync({
        amount: value,
        category,
        note: note.trim() || undefined,
      })
      setAmount("")
      setNote("")
      toast.success("Expense logged")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't log expense")
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Amount
        </label>
        <Input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Category
        </label>
        <Select
          value={category}
          onValueChange={(v) => setCategory(v as ExpenseCategory)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPENSE_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-[2] flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Note (optional)
        </label>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Canteen lunch"
        />
      </div>
      <Button
        type="button"
        className="pressable shrink-0"
        disabled={create.isPending || !amount}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Add
      </Button>
    </div>
  )
}

function SpendOverTimeChart({ granularity }: { granularity: Granularity }) {
  const { data: summary, isLoading } = useExpenseSummary(granularity)

  if (isLoading) return <Skeleton className="h-64 w-full rounded-md" />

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

function CategoryPie({ granularity }: { granularity: Granularity }) {
  const { data: summary, isLoading } = useExpenseSummary(granularity)

  const slices = useMemo(() => {
    const totals = summary?.totalsByCategory ?? {}
    return Object.entries(totals)
      .map(([category, amount]) => ({
        category: category as ExpenseCategory,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [summary])

  if (isLoading) return <Skeleton className="h-64 w-full rounded-md" />

  if (slices.length === 0) {
    return (
      <p className="px-3 py-10 text-center text-sm text-muted-foreground">
        No spend to break down yet.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <ResponsiveContainer width="100%" height={220} className="sm:max-w-[220px]">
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

function AiSummaryCard({ granularity }: { granularity: Granularity }) {
  const summarize = useSummarizeSpending()

  async function run() {
    try {
      await summarize.mutateAsync(granularity)
    } catch (err) {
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
          <div className="panel tick-corners rounded-md p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-primary">
              Tip
            </p>
            <p className="mt-1 text-sm text-foreground">{result.tip}</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          AI reads your logged expenses and gives you a plain-language read on
          where your money went, plus one concrete suggestion.
        </p>
      )}
    </div>
  )
}

function RecentExpenses() {
  const { data: expenses, isLoading } = useExpenses()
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

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-2">
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    )
  }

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
          <span className="readout shrink-0 text-sm font-medium">
            {formatInr(e.amount)}
          </span>
          <button
            type="button"
            onClick={() => remove(e)}
            aria-label="Delete expense"
            className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function ExpensesPage() {
  const [granularity, setGranularity] = useState<Granularity>("weekly")

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Expenses"
        subtitle="Track spending and spot where your money actually goes."
        action={
          <IndianRupee className="h-5 w-5 text-muted-foreground" />
        }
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
        <SpendOverTimeChart granularity={granularity} />
      </Panel>

      <Panel title="By category" bodyClassName="p-4">
        <CategoryPie granularity={granularity} />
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
