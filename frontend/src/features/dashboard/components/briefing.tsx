"use client"

import Link from "next/link"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useDigest, useNotificationPrefs } from "@/features/settings/hooks/use-digest"
import { cn } from "@/lib/utils"
import { istDayLabel } from "@/lib/time/ist-time"

// The in-app briefing, ported from the retired /digest page. It reads the
// same payload the cron sends, so this section is a faithful copy of what
// landed in the student's inbox — with every row now linking to its target.

function dueLabel(iso: string, overdue: boolean): string {
  if (overdue) return "overdue"
  // IST-aware and server/client-stable — bare toLocaleDateString(undefined)
  // rendered UTC on the server and IST in the browser (hydration #425).
  return istDayLabel(iso)
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="px-5 pb-1 pt-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
      {children}
    </p>
  )
}

const ROW =
  "flex items-center gap-3 px-5 py-2.5 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"

export function Briefing() {
  const { data: digest, isPending, isError, degraded, refetch } = useDigest()
  const { data: prefs } = useNotificationPrefs()

  if (isPending) {
    return (
      <Panel title="Briefing" bodyClassName="p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Panel>
    )
  }

  if (isError || degraded || !digest) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load your briefing"
      />
    )
  }

  return (
    <Panel
      title="Briefing"
      headerRight={
        <Link
          href="/settings"
          className="text-xs font-medium text-primary hover:underline"
        >
          {prefs?.digestEnabled
            ? `Sent daily at ${prefs.digestTime}`
            : "Daily send is off"}
        </Link>
      }
      bodyClassName="px-0 pb-2 pt-1"
    >
      <p className="px-5 pb-1 text-sm font-medium text-foreground">
        {digest.headline}
      </p>

      {digest.isEmpty ? (
        // The same verdict the cron reaches: nothing worth interrupting
        // anybody for. Saying so beats four empty lists.
        <p className="px-5 py-3 text-sm text-muted-foreground">
          No classes, nothing due, no attendance warnings. We wouldn&rsquo;t
          have emailed you about this either.
        </p>
      ) : null}

      {digest.classes.length > 0 ? (
        <>
          <SectionLabel>Today</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.classes.map((c, i) => (
              <li key={i}>
                <a href="#today-classes" className={ROW}>
                  <span className="w-14 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {c.time ?? "—"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {c.subject}
                  </span>
                  {c.room ? (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {c.room}
                    </span>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.warnings.length > 0 ? (
        <>
          <SectionLabel>Attendance</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.warnings.map((w, i) => (
              <li key={i}>
                <Link
                  href="/attendance"
                  className={cn(ROW, "flex-col items-start gap-0.5")}
                >
                  <span className="text-sm font-medium text-foreground">
                    {w.subject}
                    {w.percentage !== null ? (
                      <span className="ml-2 text-xs tabular-nums text-muted-foreground">
                        {Math.round(w.percentage)}%
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "text-xs",
                      w.state === "critical" ? "text-critical" : "text-caution"
                    )}
                  >
                    {w.sentence}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.exams.length > 0 ? (
        <>
          <SectionLabel>Coming up</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.exams.map((e, i) => (
              <li key={i}>
                <Link href="/marks" className={ROW}>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {e.subject} · {e.title}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    in {e.inDays} day{e.inDays === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.tasks.length > 0 ? (
        <>
          <SectionLabel>Due soon</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.tasks.map((t, i) => (
              <li key={i}>
                <Link href="/tasks" className={ROW}>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {t.title}
                    {t.subject ? (
                      <span className="ml-2 text-xs text-muted-foreground">
                        {t.subject}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs tabular-nums",
                      t.overdue ? "text-critical" : "text-muted-foreground"
                    )}
                  >
                    {dueLabel(t.dueAt, t.overdue)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.undoneHabits.length > 0 ? (
        <>
          <SectionLabel>Habits</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.undoneHabits.map((h, i) => (
              <li key={i}>
                <Link href="/life?view=habits" className={ROW}>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {h.icon ? <span className="mr-2">{h.icon}</span> : null}
                    {h.title}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {h.cadence}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.unmarkedCount > 0 ? (
        <p className="px-5 pb-2 pt-3 text-xs text-muted-foreground">
          {digest.unmarkedCount} class
          {digest.unmarkedCount === 1 ? "" : "es"} still unmarked — they
          aren&rsquo;t counted in your attendance until you say.{" "}
          <a
            href="#catch-up"
            className="text-primary underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Catch up
          </a>
        </p>
      ) : null}
    </Panel>
  )
}
