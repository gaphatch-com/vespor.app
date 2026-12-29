"use client"
import { useEffect, useState } from "react"
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  NotebookPen,
  Plus,
  X,
} from "lucide-react"
import { AppsDialog } from "./apps-dialog"
import { Empty, TaskRow } from "./components"
import type { Page } from "./model"
import type { GoogleCalendar } from "./use-google-calendar"
import type { Workspace } from "./use-workspace"

const TOOLS = [
  { name: "Tasks", Icon: ListChecks },
  { name: "Notes", Icon: NotebookPen },
  { name: "Subjects", Icon: BookOpen },
] as const

type Tool = (typeof TOOLS)[number]["name"]

/** Quick panel beside the calendar: tasks, notes, subjects and apps. */
export function SideRail({
  w,
  google,
  onNavigate,
}: {
  w: Workspace
  google: GoogleCalendar
  onNavigate: (page: Page) => void
}) {
  const [tool, setTool] = useState<Tool | null>(null)
  const [apps, setApps] = useState(false)
  const [hidden, setHidden] = useState(false)
  // Read after mount: the server has no localStorage.
  useEffect(() => {
    setHidden(localStorage.getItem("vespor-rail") === "closed")
  }, [])
  // Back from Google's consent screen: show how it went.
  const [result, setResult] = useState<string | null>(null)
  useEffect(() => {
    const url = new URL(window.location.href)
    const value = url.searchParams.get("google")
    if (!value) return
    url.searchParams.delete("google")
    window.history.replaceState(null, "", url)
    setResult(value)
    setApps(true)
  }, [])
  function toggle() {
    localStorage.setItem("vespor-rail", hidden ? "open" : "closed")
    setTool(null)
    setHidden(!hidden)
  }
  const open = w.data.tasks.filter((t) => !t.completed)
  const items = tool === "Notes" ? w.data.notes : w.data.subjects

  return (
    <aside
      className={`cal-rail ${tool ? "has-panel" : ""} ${hidden ? "is-hidden" : ""}`}
      aria-label="Quick panel"
    >
      {tool && (
        <div className="cal-panel">
          <header>
            <h2>{tool}</h2>
            <button
              type="button"
              className="dw-icon"
              aria-label="Close panel"
              onClick={() => setTool(null)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <div className="cal-panel-list">
            {tool === "Tasks" ? (
              open.map((t) => <TaskRow key={t.id} task={t} w={w} />)
            ) : (
              <>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="cal-panel-row"
                    onClick={() => onNavigate(tool)}
                  >
                    {"title" in item ? item.title : item.name}
                  </button>
                ))}
              </>
            )}
            {!(tool === "Tasks" ? open : items).length && (
              <Empty>Nothing here yet.</Empty>
            )}
          </div>
        </div>
      )}
      <nav className="cal-rail-icons">
        {!hidden && (
          <>
            {TOOLS.map(({ name, Icon }) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={tool === name}
                onClick={() => setTool(tool === name ? null : name)}
              >
                <Icon size={20} aria-hidden="true" />
              </button>
            ))}
            {google.enabled && (
              <>
                <hr />
                <button
                  type="button"
                  aria-label="Connect apps"
                  title="Connect apps"
                  onClick={() => setApps(true)}
                >
                  <Plus size={20} aria-hidden="true" />
                </button>
              </>
            )}
          </>
        )}
        <button
          type="button"
          className="cal-rail-toggle"
          aria-label={hidden ? "Show quick panel" : "Hide quick panel"}
          onClick={toggle}
        >
          {hidden ? (
            <ChevronLeft size={20} aria-hidden="true" />
          ) : (
            <ChevronRight size={20} aria-hidden="true" />
          )}
        </button>
      </nav>
      {apps && google.enabled && (
        <AppsDialog
          google={google}
          failed={result === "failed"}
          onClose={() => {
            setApps(false)
            setResult(null)
          }}
        />
      )}
    </aside>
  )
}
