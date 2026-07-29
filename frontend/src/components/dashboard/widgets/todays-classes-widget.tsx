import Link from "next/link"
import { Clock } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import type { ClassSlot } from "@/hooks/use-class-slots"

export function TodaysClassesWidget({
  loading,
  classes,
}: {
  loading: boolean
  classes: ClassSlot[]
}) {
  return (
    <Panel
      title="Today's classes"
      headerRight={
        <Link
          href="/timetable"
          className="text-xs font-medium text-primary hover:underline"
        >
          Timetable
        </Link>
      }
      bodyClassName="p-2 pt-3"
    >
      {loading ? (
        <div className="flex flex-col gap-3 p-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-2/3" />
        </div>
      ) : classes.length > 0 ? (
        <ul>
          {classes.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60"
            >
              {/* Appending "1a" only works on hex — on the hsl() fallback it
                  produced invalid CSS and a transparent tile. Branch instead. */}
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                style={
                  c.subject.color
                    ? {
                        backgroundColor: `${c.subject.color}1a`,
                        color: c.subject.color,
                      }
                    : {
                        backgroundColor: "hsl(var(--primary) / 0.1)",
                        color: "hsl(var(--primary))",
                      }
                }
              >
                <Clock className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {c.subject.name}
                </span>
                {c.room ? (
                  <span className="text-xs text-muted-foreground">
                    {c.room}
                  </span>
                ) : null}
              </span>
              <span className="readout text-xs text-muted-foreground">
                {c.startTime}–{c.endTime}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3 py-8 text-center text-sm text-muted-foreground">
          No classes today. Add your timetable to see them here.
        </p>
      )}
    </Panel>
  )
}
