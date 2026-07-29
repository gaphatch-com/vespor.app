import Link from "next/link"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { MasteryRing } from "@/components/shared/mastery-ring"
import type { Subject } from "@/hooks/use-subjects"
import type { AttendanceSummary } from "@/hooks/use-attendance"

export function SubjectsWidget({
  loading,
  subjects,
  summaryBySubject,
}: {
  loading: boolean
  subjects: Subject[]
  summaryBySubject: Map<string, AttendanceSummary>
}) {
  return (
    <Panel
      title="Subjects"
      headerRight={
        <Link
          href="/subjects"
          className="text-xs font-medium text-primary hover:underline"
        >
          All
        </Link>
      }
      bodyClassName="p-2 pt-3"
    >
      {loading ? (
        <div className="flex flex-col gap-3 p-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-5/6" />
          <Skeleton className="h-8 w-2/3" />
        </div>
      ) : subjects.length > 0 ? (
        <ul>
          {/* Two different metrics sit on one row — say which is which. */}
          <li className="px-3 pb-1 text-xs text-muted-foreground">
            Ring shows mastery · number shows attendance
          </li>
          {subjects.map((subject) => {
            const att = summaryBySubject.get(subject.id)
            const mastery = Math.round(subject.masteryScore)
            return (
              <li
                key={subject.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-muted/60"
              >
                <span title={`Mastery ${mastery}%`} className="flex shrink-0">
                  <MasteryRing
                    percent={mastery}
                    color={subject.color ?? "hsl(var(--primary))"}
                    size={26}
                  />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {subject.name}
                </span>
                {att && att.percentage !== null ? (
                  <span
                    className="readout text-xs font-medium"
                    title={att.margin}
                    style={{
                      color:
                        att.state === "critical"
                          ? "hsl(var(--critical))"
                          : att.state === "caution"
                            ? "hsl(var(--caution))"
                            : att.state === "safe"
                              ? "hsl(var(--safe))"
                              : "hsl(var(--muted-foreground))",
                    }}
                  >
                    {Math.round(att.percentage)}%
                  </span>
                ) : (
                  <span className="readout text-xs text-muted-foreground">—</span>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="px-3 py-10 text-center text-sm text-muted-foreground">
          Add subjects to see them here.
        </p>
      )}
    </Panel>
  )
}
