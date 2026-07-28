import Link from "next/link"
import { Panel } from "@/components/control/panel"
import type { Task } from "@/hooks/use-tasks"
import type { Subject } from "@/hooks/use-subjects"

function dueLabel(iso: string): { text: string; overdue: boolean } {
  const due = new Date(iso)
  const now = new Date()
  const days = Math.round((due.getTime() - now.getTime()) / 86_400_000)
  if (days < 0) return { text: `${Math.abs(days)}d overdue`, overdue: true }
  if (days === 0) return { text: "Due today", overdue: false }
  if (days === 1) return { text: "Due tomorrow", overdue: false }
  return { text: `In ${days} days`, overdue: false }
}

export function AgendaWidget({
  agenda,
  subjectById,
}: {
  agenda: Task[]
  subjectById: Map<string, Subject>
}) {
  return (
    <Panel
      title="Today's agenda"
      headerRight={
        <Link
          href="/tasks"
          className="text-xs font-medium text-primary hover:underline"
        >
          All tasks
        </Link>
      }
      bodyClassName="p-2 pt-3"
    >
      {agenda.length > 0 ? (
        <ul>
          {agenda.map((task) => {
            const due = dueLabel(task.dueAt as string)
            const subj = task.subjectId ? subjectById.get(task.subjectId) : null
            return (
              <li
                key={task.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {task.title}
                  </span>
                  {subj ? (
                    <span className="text-xs text-muted-foreground">
                      {subj.name}
                    </span>
                  ) : null}
                </span>
                <span
                  className={
                    due.overdue
                      ? "readout text-xs font-medium text-destructive"
                      : "readout text-xs text-muted-foreground"
                  }
                >
                  {due.text}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="px-3 py-10 text-center text-sm text-muted-foreground">
          Nothing due. Add a task to see it here.
        </p>
      )}
    </Panel>
  )
}
