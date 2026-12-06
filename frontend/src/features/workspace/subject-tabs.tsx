"use client"
import { Fragment } from "react"
import {
  BookOpen,
  CalendarDays,
  CircleCheck,
  Folder,
  GraduationCap,
  type LucideIcon,
} from "lucide-react"
import type { Page } from "./model"
import { attendanceBySubject, overallAttendance } from "./dashboard"
import type { Workspace } from "./use-workspace"
import "./subjects-view.css"
import { filesAndAiEnabled } from "@/lib/beta-scope"

/** The cards beside the subject list. Tasks, notes and marks live inside each
 *  subject's own tabs; Study is the whole-semester view of the same work. */
type Section = {
  label: string
  page: Page
  icon: LucideIcon
  /** Pages that keep this card lit. */
  on: Page[]
}
const SECTIONS: Section[] = [
  { label: "Subjects", page: "Subjects", icon: BookOpen, on: ["Subjects"] },
  { label: "Timetable", page: "Plan", icon: CalendarDays, on: ["Plan"] },
  {
    label: "Study",
    page: "Tasks",
    icon: GraduationCap,
    on: ["Tasks", "Notes", "Marks"],
  },
  // Attendance lives in each subject's overview: open Subjects and bring the
  // attendance ring into view.
  { label: "Attendance", page: "Subjects", icon: CircleCheck, on: [] },
  { label: "Files", page: "Files", icon: Folder, on: ["Files"] },
]

/** Pages that live under the Subjects entry in the navigation. */
export function inSubjectsGroup(page: Page) {
  return SECTIONS.some((s) => s.on.includes(page))
}

type Tone = "mint" | "butter" | "sky" | "coral"

/** Section cards at the top of every page in the Subjects group: each one
 *  names the section and gives a one-line summary of what is inside. */
export function SubjectTabs({
  page,
  w,
  navigate,
  stacked = false,
  selectedId,
  onPick,
}: {
  stacked?: boolean
  selectedId?: string
  onPick?: (id: string) => void
  page: Page
  w: Workspace
  navigate: (p: Page) => unknown
}) {
  const { subjects, slots, tasks } = w.data
  const open = tasks.filter((t) => !t.completed).length
  const overall = overallAttendance(subjects)
  const summary: Record<string, { tone: Tone; value: string; note: string }> = {
    Subjects: {
      tone: "mint",
      value: `${subjects.length}`,
      note: subjects.length === 1 ? "subject" : "subjects",
    },
    Timetable: {
      tone: "sky",
      value: `${slots.length}`,
      note: "classes a week",
    },
    Study: { tone: "butter", value: `${open}`, note: "open tasks" },
    Attendance: {
      tone: "coral",
      value: overall === null ? "—" : `${Math.round(overall)}%`,
      note: "overall",
    },
    Files: { tone: "sky", value: "", note: "your files" },
  }
  return (
    <div
      className={`dw-subtabs ${stacked ? "stacked" : ""}`}
      role="tablist"
      aria-label="Study sections"
    >
      {SECTIONS.filter((s) => s.label !== "Files" || filesAndAiEnabled()).map(
        ({ label, page: target, icon: Icon, on: lit }) => {
          const info = summary[label]
          const active = lit.includes(page)
          return (
            <Fragment key={label}>
              <button
                role="tab"
                aria-selected={active}
                className={`td-tone-${info.tone} ${active ? "active" : ""}`}
                onClick={() => {
                  navigate(target)
                  if (label === "Attendance")
                    window.setTimeout(
                      () =>
                        document.querySelector(".sv-ring")?.scrollIntoView({
                          block: "center",
                          behavior: "smooth",
                        }),
                      120
                    )
                }}
              >
                <span className="dw-subtab-icon">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <span className="dw-subtab-name">{label}</span>
                <span className="dw-subtab-sum">
                  {info.value && <b>{info.value}</b>} {info.note}
                </span>
              </button>
              {label === "Subjects" && active && stacked && onPick && (
                <div
                  className="dw-subtab-list td-tone-mint"
                  role="group"
                  aria-label="Subject list"
                >
                  {subjects
                    .map((subject) => ({
                      subject,
                      summary: attendanceBySubject([subject])[0].summary,
                    }))
                    .map(({ subject, summary }) => (
                      <button
                        key={subject.id}
                        aria-pressed={selectedId === subject.id}
                        className={
                          summary.state === "critical" ? "is-critical" : ""
                        }
                        onClick={() => {
                          onPick?.(subject.id)
                        }}
                      >
                        <span>{subject.name}</span>
                        <b>
                          {summary.percentage === null
                            ? "—"
                            : `${Math.round(summary.percentage)}%`}
                        </b>
                      </button>
                    ))}
                </div>
              )}
            </Fragment>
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
