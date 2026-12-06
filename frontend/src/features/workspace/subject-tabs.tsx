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
import type { Workspace } from "./use-workspace"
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

type Tone = "mint" | "butter" | "sky" | "coral"

/** Section cards at the top of every page in the Subjects group: each one
 *  names the section and gives a one-line summary of what is inside. */
export function SubjectTabs({
  page,
  w,
  navigate,
  stacked = false,
}: {
  stacked?: boolean
  page: Page
  w: Workspace
  navigate: (p: Page) => unknown
}) {
  const { subjects, tasks, notes, slots, grades } = w.data
  const open = tasks.filter((t) => !t.completed).length
  const graded = grades.filter((g) => g.result).length
  const summary: Record<string, { tone: Tone; value: string; note: string }> = {
    Subjects: {
      tone: "mint",
      value: `${subjects.length}`,
      note: subjects.length === 1 ? "subject" : "subjects",
    },
    Plan: {
      tone: "sky",
      value: `${slots.length}`,
      note: "classes a week",
    },
    Tasks: { tone: "butter", value: `${open}`, note: "open tasks" },
    Notes: {
      tone: "coral",
      value: `${notes.length}`,
      note: notes.length === 1 ? "note" : "notes",
    },
    Marks: { tone: "mint", value: `${graded}`, note: "graded" },
    Files: { tone: "sky", value: "", note: "your files" },
  }
  return (
    <div
      className={`dw-subtabs ${stacked ? "stacked" : ""}`}
      role="tablist"
      aria-label="Study sections"
    >
      {SECTIONS.filter((s) => s.name !== "Files" || filesAndAiEnabled()).map(
        ({ name, icon: Icon }) => {
          const info = summary[name]
          return (
            <button
              key={name}
              role="tab"
              aria-selected={page === name}
              className={`td-tone-${info.tone} ${page === name ? "active" : ""}`}
              onClick={() => navigate(name)}
            >
              <span className="dw-subtab-icon">
                <Icon size={17} aria-hidden="true" />
              </span>
              <span className="dw-subtab-name">{name}</span>
              <span className="dw-subtab-sum">
                {info.value && <b>{info.value}</b>} {info.note}
              </span>
            </button>
          )
        }
      )}
    </div>
  )
}
