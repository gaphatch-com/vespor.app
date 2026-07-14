"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarCheck, Check, Clock, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { NotchCard } from "@/components/ui/notch-card"
import { EmptyState } from "@/components/shared/empty-state"
import { BunkCalculator } from "@/components/attendance/bunk-calculator"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useAttendance,
  useMarkAttendance,
  useDeleteAttendance,
  useSetThreshold,
  type AttendanceStatus,
} from "@/hooks/use-attendance"

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; className: string }
> = {
  PRESENT: { label: "Present", className: "bg-tertiary/15 text-tertiary" },
  ABSENT: { label: "Absent", className: "bg-destructive/15 text-destructive" },
  LATE: { label: "Late", className: "bg-secondary/15 text-secondary" },
}

export default function AttendancePage() {
  const router = useRouter()
  const { data: subjects } = useSubjects()
  const [picked, setPicked] = useState<string | null>(null)
  const activeId = picked ?? subjects?.[0]?.id ?? null

  const { data, isLoading } = useAttendance(activeId)
  const mark = useMarkAttendance()
  const del = useDeleteAttendance(activeId)
  const setThreshold = useSetThreshold()

  const records = data?.records ?? []
  const threshold = data?.threshold ?? 75
  const total = records.length
  const attended = records.filter((r) => r.status !== "ABSENT").length

  async function onMark(status: AttendanceStatus) {
    if (!activeId) return
    try {
      await mark.mutateAsync({ subjectId: activeId, status })
      toast.success(`Marked ${STATUS_META[status].label.toLowerCase()}`)
    } catch {
      toast.error("Couldn't save. Try again.")
    }
  }

  async function onDelete(id: string) {
    try {
      await del.mutateAsync(id)
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  if (!subjects || subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Attendance
        </h1>
        <EmptyState
          icon={CalendarCheck}
          title="No subjects yet"
          description="Add a subject first, then track its attendance here."
          action={{
            label: "Add a subject",
            onClick: () => router.push("/subjects"),
          }}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Attendance
        </h1>
        <p className="text-sm text-muted-foreground">
          Mark each class and know exactly when you can bunk.
        </p>
      </div>

      {/* Subject selector */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s.id}
            onClick={() => setPicked(s.id)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              s.id === activeId
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted"
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left: mark + history */}
        <NotchCard>
          <CardHeader>
            <CardTitle className="text-base">Mark today</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="secondary"
                className="flex-col gap-1 bg-tertiary/10 py-6 text-tertiary hover:bg-tertiary/20"
                onClick={() => onMark("PRESENT")}
                disabled={mark.isPending}
              >
                <Check className="h-5 w-5" />
                Present
              </Button>
              <Button
                variant="secondary"
                className="flex-col gap-1 bg-secondary/10 py-6 text-secondary hover:bg-secondary/20"
                onClick={() => onMark("LATE")}
                disabled={mark.isPending}
              >
                <Clock className="h-5 w-5" />
                Late
              </Button>
              <Button
                variant="secondary"
                className="flex-col gap-1 bg-destructive/10 py-6 text-destructive hover:bg-destructive/20"
                onClick={() => onMark("ABSENT")}
                disabled={mark.isPending}
              >
                <X className="h-5 w-5" />
                Absent
              </Button>
            </div>

            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                History
              </p>
              {isLoading ? (
                <Skeleton className="h-24 w-full rounded-lg" />
              ) : records.length > 0 ? (
                <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
                  {records.map((r) => (
                    <div
                      key={r.id}
                      className="group flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                    >
                      <span className="text-foreground">
                        {new Date(r.date).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${STATUS_META[r.status].className}`}
                        >
                          {STATUS_META[r.status].label}
                        </span>
                        <button
                          onClick={() => onDelete(r.id)}
                          aria-label="Delete record"
                          className="text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No classes marked yet.
                </p>
              )}
            </div>
          </CardContent>
        </NotchCard>

        {/* Right: bunk calculator */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bunk calculator</CardTitle>
          </CardHeader>
          <CardContent>
            <BunkCalculator
              attended={attended}
              total={total}
              threshold={threshold}
              onThresholdCommit={(value) =>
                activeId &&
                setThreshold.mutate({
                  subjectId: activeId,
                  minThreshold: value,
                })
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
