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
import { overallAttendance } from "./dashboard"
import type { Workspace } from "./use-workspace"
import "./subjects-view.css"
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

/** Overall attendance with fanned cards: the foot of the right-hand column. */
export function RailSummary({ w }: { w: Workspace }) {
  const { subjects, tasks } = w.data
  const overall = overallAttendance(subjects)
  const credits = subjects.reduce((n, s) => n + (s.creditHours ?? 0), 0)
  const open = tasks.filter((t) => t.subjectId && !t.completed).length
  return (
    <section className="sv-summary">
      <small>Overall attendance</small>
      <strong>{overall === null ? "—" : `${Math.round(overall)}%`}</strong>
      <span className="td-bar" aria-hidden="true">
        <i style={{ width: `${Math.min(100, overall ?? 0)}%` }} />
      </span>
      <span className="sv-fan" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <ul>
        <li>
          <b>{subjects.length}</b> subjects
        </li>
        <li>
          <b>{credits}</b> credits
        </li>
        <li>
          <b>{open}</b> open tasks
        </li>
      </ul>
    </section>
  )
}

/** Bento frame for the pages filed under Subjects: the page on the left,
 *  section cards and the summary stacked on the right. */
export function SubjectShell({
  page,
  w,
  navigate,
  children,
}: {
  page: Page
  w: Workspace
  navigate: (p: Page) => unknown
  children: React.ReactNode
}) {
  return (
    <div className="sv sv-shell">
      <aside className="sv-rail" aria-label="Study sections">
        <SubjectTabs page={page} w={w} navigate={navigate} stacked />
        <RailSummary w={w} />
      </aside>
      <div className="sv-main">{children}</div>
    </div>
  )
}
