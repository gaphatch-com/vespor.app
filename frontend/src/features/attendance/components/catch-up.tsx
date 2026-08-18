"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import {
  useMarkSession,
  useUnmarkedSessions,
  type AttendanceStatus,
  type UnmarkedSession,
} from "@/features/attendance/hooks/use-attendance"

// Classes that happened but were never answered for. They count toward neither
// side of the percentage, so every unanswered class makes the number less true
// — this is the prompt that closes that gap, and it disappears when it is done.

const ACTIONS: { label: string; status: AttendanceStatus }[] = [
  { label: "Present", status: "PRESENT" },
  { label: "Absent", status: "ABSENT" },
  { label: "Late", status: "LATE" },
  { label: "Excused", status: "EXCUSED" },
]

function dayLabel(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
}

function Row({ session }: { session: UnmarkedSession }) {
  const mark = useMarkSession()
  // Which button was pressed, so only that one shows the pending state.
  const [busy, setBusy] = useState<string | null>(null)

  async function run(
    label: string,
    body: Parameters<typeof mark.mutateAsync>[0]
  ) {
    setBusy(label)
    try {
      await mark.mutateAsync(body)
    } catch {
      toast.error("Could not save that — try again")
    } finally {
      setBusy(null)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-5 py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {session.subjectName}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {dayLabel(session.date)}
          {session.startTime ? ` · ${session.startTime}` : ""}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {ACTIONS.map((a) => (
          <Button
            key={a.status}
            size="sm"
            variant="secondary"
            disabled={busy !== null}
            onClick={() => run(a.status, { id: session.id, status: a.status })}
          >
            {busy === a.status ? "…" : a.label}
          </Button>
        ))}
        {/* Not an absence: the class itself did not happen, so it should leave
            the percentage untouched rather than land in the denominator. */}
        <Button
          size="sm"
          variant="ghost"
          disabled={busy !== null}
          onClick={() =>
            run("cancel", { id: session.id, sessionStatus: "CANCELLED" })
          }
        >
          {busy === "cancel" ? "…" : "Cancelled"}
        </Button>
      </div>
    </li>
  )
}

export function CatchUp() {
  const { data: sessions, isLoading } = useUnmarkedSessions()

  // Silence when there is nothing to answer. A permanent empty card teaches
  // people to stop looking at it.
  if (isLoading || !sessions || sessions.length === 0) return null

  return (
    <Panel
      title="Catch up"
      headerRight={
        <span className="text-xs tabular-nums text-muted-foreground">
          {sessions.length} unmarked
        </span>
      }
      bodyClassName="px-0"
    >
      <p className="px-5 pb-1 pt-2 text-xs text-muted-foreground">
        These classes have happened but aren&rsquo;t counted yet — an unmarked
        class isn&rsquo;t an absence, it&rsquo;s a gap in the number.
      </p>
      <ul>
        {sessions.map((s) => (
          <Row key={s.id} session={s} />
        ))}
      </ul>
    </Panel>
  )
}
