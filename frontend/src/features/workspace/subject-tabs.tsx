"use client"
import {
  BookOpen,
  CalendarDays,
  Folder,
  GraduationCap,
  ListTodo,
  NotebookPen,
  type LucideIcon,
} from "lucide-react"
import type { Page } from "./model"
import { filesAndAiEnabled } from "@/lib/beta-scope"

const SECTIONS: { name: Page; icon: LucideIcon }[] = [
  { name: "Subjects", icon: BookOpen },
  { name: "Plan", icon: CalendarDays },
  { name: "Tasks", icon: ListTodo },
  { name: "Notes", icon: NotebookPen },
  { name: "Files", icon: Folder },
  { name: "Marks", icon: GraduationCap },
]

/** Pages that live under the Subjects entry in the navigation. */
export function inSubjectsGroup(page: Page) {
  return SECTIONS.some((s) => s.name === page)
}

/** Sub-navigation shown at the top of every page in the Subjects group. */
export function SubjectTabs({
  page,
  openTasks,
  navigate,
}: {
  page: Page
  openTasks: number
  navigate: (p: Page) => boolean
}) {
  return (
    <div className="dw-subtabs" role="tablist" aria-label="Study sections">
      {SECTIONS.filter((s) => s.name !== "Files" || filesAndAiEnabled()).map(
        ({ name, icon: Icon }) => (
          <button
            key={name}
            role="tab"
            aria-selected={page === name}
            className={page === name ? "active" : ""}
            onClick={() => navigate(name)}
          >
            <Icon size={16} aria-hidden="true" />
            {name}
            {name === "Tasks" && openTasks > 0 && <small>{openTasks}</small>}
          </button>
        )
      )}
    </div>
  )
}
