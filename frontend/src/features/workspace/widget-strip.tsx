"use client"
import { useEffect, useState } from "react"
import {
  CalendarDays,
  ListTodo,
  Timer,
  BookOpen,
  Leaf,
  Wallet,
} from "lucide-react"
import { Modal } from "./components"
import { MetricCard } from "./metric-card"
import { AddWorkspaceControl } from "./add-workspace-control"
import { dayKey, weekday, type Data } from "./model"
const choices = [
  { id: "classes", label: "Classes today", icon: CalendarDays, tone: "mint" },
  { id: "tasks", label: "Open tasks", icon: ListTodo, tone: "butter" },
  { id: "focus", label: "Minutes focused today", icon: Timer, tone: "sky" },
  { id: "subjects", label: "Subjects", icon: BookOpen, tone: "mint" },
  { id: "habits", label: "Habits completed today", icon: Leaf, tone: "butter" },
  { id: "expenses", label: "Spent this month (₹)", icon: Wallet, tone: "sky" },
] as const
const KEY = "vespor.workspace.widgets.v1"
export function WidgetStrip({ data }: { data: Data }) {
  const [selected, setSelected] = useState<string[]>([
    "classes",
    "tasks",
    "focus",
  ])
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) ?? "null")
      if (Array.isArray(stored))
        setSelected([
          ...new Set(
            stored.filter(
              (id): id is string =>
                typeof id === "string" && choices.some((c) => c.id === id)
            )
          ),
        ])
    } catch {
      /* Keep defaults if preferences are unavailable. */
    }
    setReady(true)
  }, [])
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(KEY, JSON.stringify(selected))
      } catch {
        setError("Widget choices cannot be saved in this browser.")
      }
  }, [ready, selected])
  const values: Record<string, number> = {
    classes: data.slots.filter((s) => s.day === weekday()).length,
    tasks: data.tasks.filter((t) => !t.completed).length,
    focus: data.sessions
      .filter((s) => s.date.slice(0, 10) === dayKey())
      .reduce((n, s) => n + s.minutes, 0),
    subjects: data.subjects.length,
    habits: data.habits.filter((h) => h.logDates.includes(dayKey())).length,
    expenses: Math.round(
      data.expenses
        .filter((e) => e.date.slice(0, 7) === dayKey().slice(0, 7))
        .reduce((n, e) => n + e.amount, 0)
    ),
  }
  return (
    <>
      <div className="dw-overview dw-widget-strip">
        {selected.map((id) => {
          const choice = choices.find((c) => c.id === id)!
          const Icon = choice.icon
          return (
            <MetricCard
              key={id}
              value={values[id]}
              label={choice.label}
              tone={choice.tone}
              icon={<Icon size={20} />}
            />
          )
        })}
        <AddWorkspaceControl onAdd={() => setOpen(true)} />
      </div>
      {open && (
        <Modal title="Your widgets" onClose={() => setOpen(false)}>
          <p className="dw-widget-help">
            Choose the summaries shown at the top of your workspace. Saved on
            this device.
          </p>
          <div className="dw-widget-options">
            {choices.map((choice) => (
              <label key={choice.id}>
                <input
                  type="checkbox"
                  checked={selected.includes(choice.id)}
                  onChange={() =>
                    setSelected((old) =>
                      old.includes(choice.id)
                        ? old.filter((id) => id !== choice.id)
                        : [...old, choice.id]
                    )
                  }
                />
                <choice.icon size={19} />
                <span>{choice.label}</span>
              </label>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="dw-button" onClick={() => setOpen(false)}>
            Done
          </button>
        </Modal>
      )}
    </>
  )
}
