"use client"

import { useState } from "react"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { UpgradeCta, isQuotaError } from "@/features/ai/components/upgrade-cta"
import { formatInr } from "@/features/expenses/components/expense-format"
import { useSummarizeSpending } from "@/features/expenses/hooks/use-expenses"
import type { Granularity } from "@/features/expenses/expenses"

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
