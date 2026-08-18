"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { SectionEyebrow } from "@/features/dashboard/components/section-eyebrow"
import { useAttendanceSummary } from "@/features/attendance/hooks/use-attendance"

/**
 * The verdict hero — the product's soul, kept. One gauge, the verdict in
 * words, and the margin sentence. Each summary row's `margin` field is
 * marginSentence() output computed server-side by /api/attendance/summary,
 * so this hero and the attendance page can never disagree.
 *
 * Rendering this section also materializes today's session rows (the summary
 * endpoint calls generateRecentSessions), which is what makes the inline
 * class marking below it land on real rows.
 */
export function VerdictHero() {
  const {
    data: summary,
    isPending,
    isError,
    degraded,
    refetch,
  } = useAttendanceSummary()

  if (isPending) {
    return (
      <Panel className="relative" bodyClassName="p-6 sm:p-8">
        <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <Skeleton className="mx-auto h-[220px] w-[220px] rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
      </Panel>
    )
  }

  if (isError || degraded) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load your attendance"
      />
    )
  }

  const rows = summary ?? []
  const withData = rows.filter((s) => s.total > 0)
  const hasData = withData.length > 0
  const totalClasses = withData.reduce((a, s) => a + s.total, 0)
  const totalAttended = withData.reduce((a, s) => a + s.attended, 0)
  const overallPct = totalClasses
    ? Math.round((totalAttended / totalClasses) * 100)
    : 0
  const atRisk = withData.filter((s) => s.state === "critical")
  const allSafe = hasData && atRisk.length === 0
  // "Tightest" only means something where a requirement exists — a subject
  // with no attendance rule has no margin to be close to.
  const tightest = withData
    .filter((s) => s.state !== "critical" && s.canBunk !== null)
    .sort((a, b) => (a.canBunk as number) - (b.canBunk as number))[0]
  const worst = [...atRisk].sort(
    (a, b) => (b.mustAttend ?? 0) - (a.mustAttend ?? 0)
  )[0]

  const tone: LampTone = !hasData ? "idle" : allSafe ? "safe" : "danger"
  const status = !hasData
    ? "No data yet"
    : allSafe
      ? "Safe to bunk"
      : "Attendance at risk"

  let title: string
  let body: string
  if (!hasData) {
    title = "No attendance logged yet"
    body =
      "Mark your first class below to unlock the bunk calculator and your safe-to-skip count."
  } else if (allSafe) {
    title = "You're safe to bunk"
    body = tightest
      ? `Tightest is ${tightest.subjectName} — you can skip ${tightest.canBunk} more and stay above ${tightest.threshold}%.`
      : "Every subject is above its attendance line."
  } else {
    title = "Attend more classes"
    body = worst
      ? `${atRisk.length} subject${atRisk.length > 1 ? "s" : ""} below the line — ${worst.subjectName} needs ${worst.mustAttend} more.`
      : "Some subjects are below their attendance line."
  }

  // The margin sentence for the subject that most deserves attention today.
  const focus = worst ?? tightest

  return (
    <Panel className="relative" bodyClassName="p-6 sm:p-8">
      <div
        aria-hidden
        className="ember-glow pointer-events-none absolute inset-0"
      />
      <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <div className="mx-auto">
          <Gauge
            value={overallPct}
            hasData={hasData}
            caption="Overall attendance"
            statusLabel={status}
            tone={tone}
          />
        </div>
        <div className="min-w-0 text-center md:text-left">
          <SectionEyebrow>Verdict</SectionEyebrow>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground md:mx-0">
            {body}
          </p>
          {focus ? (
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              {focus.subjectName}: {focus.margin}
            </p>
          ) : null}
          {atRisk.length > 0 ? (
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 md:justify-start">
              {atRisk.slice(0, 4).map((s) => (
                <Link
                  key={s.subjectId}
                  href={`/attendance?subject=${s.subjectId}`}
                  className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {s.subjectName} · attend {s.mustAttend} more
                </Link>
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
