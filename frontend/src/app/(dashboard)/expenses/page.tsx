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
        eyebrow="Life · Money"
        title="Where it"
        accent="goes"
        subtitle="Track spending and spot where your money actually goes."
        actions={<IndianRupee className="h-5 w-5 text-muted-foreground" />}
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
