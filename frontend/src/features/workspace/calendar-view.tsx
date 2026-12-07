"use client"
import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { dayKey } from "./model"
import type { Workspace } from "./use-workspace"
import {
  addDays,
  eventsOn,
  monthGrid,
  rangeLabel,
  startOfWeek,
  stepDate,
  type CalEvent,
  type CalView,
} from "./calendar"
import "./calendar-view.css"

const VIEWS: CalView[] = ["Day", "Week", "Month"]
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function when(e: CalEvent) {
  if (!e.start) return e.kind === "task" ? "Due" : ""
  return e.end ? `${e.start} – ${e.end}` : e.start
}

function Chip({ e }: { e: CalEvent }) {
  return (
    <div className={`cal-chip is-${e.kind} ${e.done ? "is-done" : ""}`}>
      {e.start && <small>{e.start}</small>}
      <span>{e.title}</span>
    </div>
  )
}

export function CalendarView({ w }: { w: Workspace }) {
  const [view, setView] = useState<CalView>("Week")
  const [anchor, setAnchor] = useState(() => new Date())
  const today = dayKey()
  const subject = (id?: string | null) =>
    w.data.subjects.find((s) => s.id === id)?.name

  function openDay(d: Date) {
    setAnchor(d)
    setView("Day")
  }

  return (
    <section className="cal" aria-label="Calendar">
      <header className="cal-bar">
        <div className="cal-title">
          <h1>Calendar</h1>
          <p aria-live="polite">{rangeLabel(anchor, view)}</p>
        </div>
        <div className="cal-controls">
          <button
            type="button"
            className="cal-today"
            onClick={() => setAnchor(new Date())}
          >
            Today
          </button>
          <button
            type="button"
            className="cal-step"
            aria-label={`Previous ${view.toLowerCase()}`}
            onClick={() => setAnchor((a) => stepDate(a, view, -1))}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="cal-step"
            aria-label={`Next ${view.toLowerCase()}`}
            onClick={() => setAnchor((a) => stepDate(a, view, 1))}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <div className="cal-views" role="tablist" aria-label="Calendar view">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                className={view === v ? "active" : ""}
                onClick={() => setView(v)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </header>

      {view === "Day" && (
        <div className="cal-day">
          {(() => {
            const events = eventsOn(w.data, anchor)
            if (!events.length)
              return <p className="cal-empty">Nothing planned for this day.</p>
            return events.map((e) => (
              <article key={e.id} className={`cal-row is-${e.kind}`}>
                <time>{when(e)}</time>
                <div className={e.done ? "is-done" : ""}>
                  <strong>{e.title}</strong>
                  <span>
                    {[
                      e.kind === "class"
                        ? "Class"
                        : e.kind === "exam"
                          ? "Assessment"
                          : "Task",
                      e.kind !== "class" ? subject(e.subjectId) : e.room,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              </article>
            ))
          })()}
        </div>
      )}

      {view === "Week" && (
        <div className="cal-week">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(startOfWeek(anchor), i)
            const key = dayKey(d)
            const events = eventsOn(w.data, d)
            return (
              <div
                key={key}
                className={`cal-col ${key === today ? "is-today" : ""}`}
              >
                <button
                  type="button"
                  className="cal-col-head"
                  onClick={() => openDay(d)}
                  aria-label={`Open ${d.toDateString()}`}
                >
                  <small>{WEEKDAYS[i]}</small>
                  <b>{d.getDate()}</b>
                </button>
                <div className="cal-col-body">
                  {events.length ? (
                    events.map((e) => <Chip key={e.id} e={e} />)
                  ) : (
                    <p className="cal-none">—</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {view === "Month" && (
        <div className="cal-month">
          {WEEKDAYS.map((d) => (
            <span key={d} className="cal-dow">
              {d}
            </span>
          ))}
          {monthGrid(anchor).map((d) => {
            const key = dayKey(d)
            const events = eventsOn(w.data, d)
            const outside = d.getMonth() !== anchor.getMonth()
            return (
              <button
                key={key}
                type="button"
                className={`cal-cell ${outside ? "is-outside" : ""} ${key === today ? "is-today" : ""}`}
                onClick={() => openDay(d)}
                aria-label={`${d.toDateString()}, ${events.length} items`}
              >
                <b>{d.getDate()}</b>
                {events.slice(0, 3).map((e) => (
                  <Chip key={e.id} e={e} />
                ))}
                {events.length > 3 && (
                  <small className="cal-more">+{events.length - 3} more</small>
                )}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
