"use client"

import { useState } from "react"
import { IndianRupee, Sparkles } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { AddExpenseForm } from "@/features/expenses/components/add-expense-form"
import { SpendHeadline } from "@/features/expenses/components/spend-headline"
import { AiSummaryCard } from "@/features/expenses/components/ai-summary-card"
import { CategoryBreakdown } from "@/features/expenses/components/category-breakdown"
import { RecentExpenses } from "@/features/expenses/components/recent-expenses"
import { SpendChart } from "@/features/expenses/components/spend-chart"
import type { Granularity } from "@/features/expenses/expenses"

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

      <SpendHeadline
        granularity={granularity}
        onGranularityChange={setGranularity}
      />

      <Panel title="Log an expense" bodyClassName="p-4">
        <AddExpenseForm />
      </Panel>

      <Panel title="Spend over time" bodyClassName="p-4">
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
