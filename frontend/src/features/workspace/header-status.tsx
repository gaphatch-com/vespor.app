"use client"
import { useEffect, useState } from "react"
import { Bell, X } from "lucide-react"
import type { Task } from "./model"

export function HeaderStatus({
  tasks,
  onTasks,
}: {
  tasks: Task[]
  onTasks: () => void
}) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", escape)
    return () => window.removeEventListener("keydown", escape)
  }, [open])
  const pending = tasks.filter((t) => !t.completed)
  return (
    <div className="dw-header-status">
      <div className="dw-header-alerts">
        <button
          className="dw-header-bell"
          aria-label={`Task reminders, ${pending.length} open tasks`}
          aria-expanded={open}
          aria-controls="header-task-reminders"
          onClick={() => setOpen(!open)}
        >
          <Bell size={20} />
          {pending.length > 0 && <i />}
        </button>
        {open && (
          <section
            className="dw-reminders-popover"
            id="header-task-reminders"
            aria-label="Task reminders"
          >
            <header>
              <strong>Task reminders</strong>
              <button
                aria-label="Close reminders"
                onClick={() => setOpen(false)}
              >
                <X size={16} />
              </button>
            </header>
            {pending.length ? (
              pending.slice(0, 3).map((t) => <p key={t.id}>{t.title}</p>)
            ) : (
              <p>No open tasks. You’re all caught up.</p>
            )}
            <button
              onClick={() => {
                setOpen(false)
                onTasks()
              }}
            >
              View all tasks
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
