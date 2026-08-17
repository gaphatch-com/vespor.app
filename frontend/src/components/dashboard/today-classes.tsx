"use client"

import { type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CalendarPlus } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import {
  useAttendanceDay,
  useMarkAttendance,
  type AttendanceStatus,
  type DaySession,
} from "@/features/attendance/hooks/use-attendance"
import {
  useClassSlots,
  type ClassSlot,
  type DayOfWeek,
} from "@/features/timetable/hooks/use-class-slots"
import { subjectColorVar } from "@/lib/subject-colors"
import { cn } from "@/lib/utils"
import { istDateParts } from "@/lib/time/ist-time"

// JS getDay() order, so today's key is a direct index.
const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

/**
 * Sessions are keyed by the UTC calendar day: lib/sessions.ts materializes
 * with utcDay() and POST /api/attendance defaults to toISOString().slice(0,10).
 * Matching (and marking) must use the same key, or a mark would appear to
 * vanish. Which slots count as "today" stays local-weekday, as before.
 */
function sessionDateKey(): string {
  return new Date().toISOString().slice(0, 10)
}

const BTN =
  "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 disabled:opacity-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"

function TodayClassRow({
  slot,
  session,
}: {
  slot: ClassSlot
  session: DaySession | undefined
}) {
  const mark = useMarkAttendance()

  const marked: AttendanceStatus | "CANCELLED" | null =
    session?.sessionStatus === "CANCELLED"
      ? "CANCELLED"
      : (session?.status ?? null)

  async function onMark(next: "PRESENT" | "ABSENT" | "CANCELLED") {
    // Pressing the active state again un-marks — unknown, never an absence.
    const unmark = marked === next
    const body =
      next === "CANCELLED"
        ? {
            subjectId: slot.subject.id,
            slotId: slot.id,
            status: null,
            sessionStatus: unmark ? ("HELD" as const) : ("CANCELLED" as const),
          }
        : {
            subjectId: slot.subject.id,
            slotId: slot.id,
            status: unmark ? null : next,
            // Marking also revives a class that was cancelled earlier —
            // without HELD the row would stay void and count toward neither.
            sessionStatus: "HELD" as const,
          }
    try {
      await mark.mutateAsync(body)
    } catch {
      toast.error("Couldn't save that — try again")
    }
  }

  const cancelled = marked === "CANCELLED"

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <span
        aria-hidden
        className="h-9 w-1 shrink-0 rounded-full"
        style={{ background: subjectColorVar(slot.subject.color) }}
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium text-foreground",
            cancelled && "text-muted-foreground line-through"
          )}
        >
          {slot.subject.name}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {slot.startTime}–{slot.endTime}
          {slot.room ? ` · ${slot.room}` : ""}
          {marked === "LATE" ? " · marked late" : ""}
          {marked === "EXCUSED" ? " · marked excused" : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          aria-pressed={marked === "PRESENT"}
          aria-label={`Mark ${slot.subject.name} present`}
          disabled={mark.isPending}
          onClick={() => void onMark("PRESENT")}
          className={cn(
            BTN,
            marked === "PRESENT"
              ? "border-safe/40 bg-safe/15 text-safe"
              : "border-border bg-card text-muted-foreground hover:border-safe/40 hover:text-safe"
          )}
        >
          Present
        </button>
        <button
          type="button"
          aria-pressed={marked === "ABSENT"}
          aria-label={`Mark ${slot.subject.name} absent`}
          disabled={mark.isPending}
          onClick={() => void onMark("ABSENT")}
          className={cn(
            BTN,
            marked === "ABSENT"
              ? "border-critical/40 bg-critical/15 text-critical"
              : "border-border bg-card text-muted-foreground hover:border-critical/40 hover:text-critical"
          )}
        >
          Absent
        </button>
        <button
          type="button"
          aria-pressed={cancelled}
          aria-label={`Mark ${slot.subject.name} cancelled`}
          disabled={mark.isPending}
          onClick={() => void onMark("CANCELLED")}
          className={cn(
            BTN,
            cancelled
              ? "border-border bg-muted text-foreground"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          Cancelled
        </button>
      </div>
    </li>
  )
}

/** Wrapper renders in every branch — the ⌘K "Mark today's classes" action
 *  jumps to #today-classes (contracts §10.9). */
function Anchor({ children }: { children: ReactNode }) {
  return (
    <div id="today-classes" className="scroll-mt-24">
      {children}
    </div>
  )
}

/**
 * Prefer the row written for this exact slot; fall back to a same-day row that
 * carries no slotId (e.g. one the attendance page's manual mark button made).
 * The day endpoint already filters to one date, so only the slot has to match.
 */
function sessionFor(
  sessions: DaySession[] | undefined,
  slot: ClassSlot
): DaySession | undefined {
  if (!sessions) return undefined
  return (
    sessions.find((r) => r.slotId === slot.id) ??
    sessions.find((r) => r.slotId == null && r.startTime === slot.startTime)
  )
}

export function TodayClasses() {
  const router = useRouter()
  const { data: slots, isPending, isError, degraded, refetch } = useClassSlots()
  // One request for the whole day, not one per subject on the timetable.
  const { data: sessions } = useAttendanceDay(sessionDateKey())

  if (isPending) {
    return (
      <Anchor>
        <Panel title="Classes" bodyClassName="p-4">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-5/6" />
          </div>
        </Panel>
      </Anchor>
    )
  }

  if (isError || degraded) {
    return (
      <Anchor>
        <ErrorCard
          onRetry={() => void refetch()}
          title="Couldn't load today's classes"
        />
      </Anchor>
    )
  }

  if (!slots || slots.length === 0) {
    return (
      <Anchor>
        <EmptyState
          icon={CalendarPlus}
          title="No timetable yet"
          description="Add your weekly classes once — marking attendance then lives right here, one tap from open."
          action={{
            label: "Set up timetable",
            onClick: () => router.push("/timetable"),
          }}
        />
      </Anchor>
    )
  }

  // Weekday via IST, not `new Date().getDay()`: SSR (UTC) and the client
  // (IST) can disagree about "today" around midnight — hydration error #425.
  const todayKey = DAY_KEYS[istDateParts().weekday]
  const todays = slots
    .filter((s) => s.day === todayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  return (
    <Anchor>
      <Panel
        title="Classes"
        headerRight={
          <div className="flex items-center gap-3">
            {todays.length > 0 ? (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {todays.length} {todays.length === 1 ? "class" : "classes"}
              </span>
            ) : null}
            <Link
              href="/timetable"
              className="text-xs font-medium text-primary hover:underline"
            >
              Timetable
            </Link>
          </div>
        }
        bodyClassName="p-0"
      >
        {todays.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">
            No classes today — a free day.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {todays.map((slot) => (
              <TodayClassRow
                key={slot.id}
                slot={slot}
                session={sessionFor(sessions, slot)}
              />
            ))}
          </ul>
        )}
      </Panel>
    </Anchor>
  )
}
