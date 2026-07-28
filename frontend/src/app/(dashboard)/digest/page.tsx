"use client"

import Link from "next/link"
import { Newspaper } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { useDigest, useNotificationPrefs } from "@/hooks/use-digest"
import { cn } from "@/lib/utils"

// The in-app briefing. Reads the same payload the cron sends, so this screen is
// a faithful copy of what landed in the student's inbox rather than a second,
// subtly different summary.

function dueLabel(iso: string, overdue: boolean): string {
  if (overdue) return "overdue"
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  })
}

export default function DigestPage() {
  const { data: digest, isLoading } = useDigest()
  const { data: prefs } = useNotificationPrefs()

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (!digest) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          Briefing
        </h1>
        <EmptyState
          icon={Newspaper}
          title="Nothing to brief yet"
          description="Add subjects, a timetable and a few tasks — your morning briefing builds itself from those."
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          {digest.headline}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {new Date(`${digest.date}T12:00:00Z`).toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
          {prefs?.digestEnabled
            ? ` · sent daily at ${prefs.digestTime}`
            : " · daily send is off"}
        </p>
      </div>

      {digest.isEmpty ? (
        // Deliberately the same verdict the cron reaches: nothing worth
        // interrupting anybody for. Saying so is more useful than four
        // empty cards.
        <Panel title="Clear">
          <p className="text-sm text-muted-foreground">
            No classes, nothing due, no attendance warnings. We wouldn&rsquo;t
            have emailed you about this either.
          </p>
        </Panel>
      ) : null}

      {digest.classes.length > 0 ? (
        <Panel title="Today" bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {digest.classes.map((c, i) => (
              <li key={i} className="flex items-center gap-3 px-5 py-2.5">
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
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {digest.warnings.length > 0 ? (
        <Panel title="Attendance" bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {digest.warnings.map((w, i) => (
              <li key={i} className="flex flex-col gap-0.5 px-5 py-2.5">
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
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {digest.exams.length > 0 ? (
        <Panel title="Coming up" bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {digest.exams.map((e, i) => (
              <li key={i} className="flex items-center gap-3 px-5 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {e.subject} · {e.title}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  in {e.inDays} day{e.inDays === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {digest.tasks.length > 0 ? (
        <Panel title="Due soon" bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {digest.tasks.map((t, i) => (
              <li key={i} className="flex items-center gap-3 px-5 py-2.5">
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
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {digest.undoneHabits.length > 0 ? (
        <Panel title="Habits" bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {digest.undoneHabits.map((h, i) => (
              <li key={i} className="flex items-center gap-3 px-5 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {h.icon ? <span className="mr-2">{h.icon}</span> : null}
                  {h.title}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {h.cadence}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {digest.unmarkedCount > 0 ? (
        <p className="text-xs text-muted-foreground">
          {digest.unmarkedCount} class
          {digest.unmarkedCount === 1 ? "" : "es"} still unmarked — they
          aren&rsquo;t counted in your attendance until you say.{" "}
          <Link href="/attendance" className="text-primary underline">
            Catch up
          </Link>
        </p>
      ) : null}
    </div>
  )
}
