import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export type AtRiskSubject = { subjectId: string; subjectName: string; mustAttend: number | null }

// Verdict — the one hero. Unchanged from the original dashboard layout,
// just lifted into its own widget so it can be reordered/hidden.
export function VerdictWidget({
  loading,
  overallPct,
  hasData,
  verdictStatus,
  verdictTone,
  verdictTitle,
  verdictBody,
  atRisk,
}: {
  loading: boolean
  overallPct: number
  hasData: boolean
  verdictStatus: string
  verdictTone: LampTone
  verdictTitle: string
  verdictBody: string
  atRisk: AtRiskSubject[]
}) {
  return (
    <Panel className="relative" bodyClassName="p-6 sm:p-8">
      <div
        aria-hidden
        className="ember-glow pointer-events-none absolute inset-0"
      />
      <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <div className="mx-auto">
          {loading ? (
            <Skeleton className="h-[220px] w-[220px] rounded-full" />
          ) : (
            <Gauge
              value={overallPct}
              hasData={hasData}
              caption="Overall attendance"
              statusLabel={verdictStatus}
              tone={verdictTone}
            />
          )}
        </div>
        <div className="min-w-0 text-center md:text-left">
          <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
            {verdictTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground md:mx-0">
            {verdictBody}
          </p>
          {atRisk.length > 0 ? (
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 md:justify-start">
              {atRisk.slice(0, 4).map((s) => (
                <span
                  key={s.subjectId}
                  className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
                >
                  {s.subjectName} · attend {s.mustAttend} more
                </span>
              ))}
            </div>
          ) : null}
          <Button asChild variant="secondary" size="sm" className="mt-5">
            <Link href="/attendance">
              Open attendance <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </Panel>
  )
}
