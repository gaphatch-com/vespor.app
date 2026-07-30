import {
  BookOpen,
  CalendarCheck,
  CheckSquare,
  FileText,
  Timer,
  type LucideIcon,
} from "lucide-react"
import type { QueryClient } from "@tanstack/react-query"
import type { useRouter } from "next/navigation"
import {
  openNewSubject,
  openNewTask,
} from "@/components/shared/global-actions-host"

export type CommandActionContext = {
  router: ReturnType<typeof useRouter>
  queryClient: QueryClient
}

export type CommandAction = {
  id: string
  label: string
  icon: LucideIcon
  /** Lowercase match terms, checked alongside `label`. */
  keywords: string[]
  run: (ctx: CommandActionContext) => void | Promise<void>
}

/** Static registry — actions are few and global; there is no runtime
 *  register() API. New actions are added here and only here. */
export const commandActions: CommandAction[] = [
  {
    id: "mark-attendance",
    label: "Mark today's classes",
    icon: CalendarCheck,
    keywords: ["attendance", "present", "absent", "bunk", "mark"],
    run: ({ router }) => router.push("/dashboard#today-classes"),
  },
  {
    id: "new-task",
    label: "New task",
    icon: CheckSquare,
    keywords: ["task", "todo", "deadline", "add", "create"],
    run: () => openNewTask(),
  },
  {
    id: "new-note",
    label: "New note",
    icon: FileText,
    keywords: ["note", "write", "add", "create"],
    run: async ({ router, queryClient }) => {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
      if (!res.ok) return
      const note = (await res.json()) as { id: string }
      await queryClient.invalidateQueries({ queryKey: ["notes"] })
      router.push(`/notes/${note.id}`)
    },
  },
  {
    id: "start-focus",
    label: "Start focus session",
    icon: Timer,
    keywords: ["focus", "pomodoro", "timer", "study session"],
    run: ({ router }) => router.push("/focus?autostart=1"),
  },
  {
    id: "add-subject",
    label: "Add subject",
    icon: BookOpen,
    keywords: ["subject", "course", "class", "add", "create"],
    run: () => openNewSubject(),
  },
]
