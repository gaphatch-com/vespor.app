"use client"
import { useState } from "react"
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react"
import { dayKey } from "./model"
import type { Workspace } from "./use-workspace"

export function StudyCalendar({ w }: { w: Workspace }) {
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  )
  const [selected, setSelected] = useState(dayKey())
  const start = (month.getDay() + 6) % 7
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const minutes = (date: string) =>
    w.data.sessions
      .filter((s) => s.date.slice(0, 10) === date)
      .reduce((sum, s) => sum + s.minutes, 0)
  const monthLabel = month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  })
  return (
    <section className="dw-study-calendar" aria-label="Study history calendar">
      <header>
        <span className="dw-calendar-icon">
          <CalendarDays size={20} />
        </span>
        <div>
          <h2>Study history</h2>
          <p>Your focused days</p>
        </div>
      </header>
      <div className="dw-calendar-legend">
        <span>
          <i /> Studied
        </span>
        <span>
          <i /> No session
        </span>
      </div>
      <div className="dw-calendar-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span className="dw-calendar-weekday" key={i}>
            {d}
          </span>
        ))}
        {Array.from({ length: start }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = dayKey(
            new Date(month.getFullYear(), month.getMonth(), i + 1)
          )
          const total = minutes(date)
          return (
            <button
              key={date}
              className={`${total > 0 ? "studied" : ""} ${selected === date ? "selected" : ""} ${date === dayKey() ? "is-today" : ""}`}
              aria-label={`${date}: ${total} minutes${date === dayKey() ? ", today" : ""}`}
              aria-pressed={selected === date}
              onClick={() => setSelected(date)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <footer>
        <button
          aria-label="Previous month"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
          }
        >
          <ArrowLeft size={17} />
        </button>
        <strong>{monthLabel}</strong>
        <button
          aria-label="Next month"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
          }
        >
          <ArrowRight size={17} />
        </button>
      </footer>
      <p className="dw-calendar-detail" aria-live="polite">
        {new Date(`${selected}T12:00:00`).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        })}{" "}
        · {minutes(selected)} minutes focused
      </p>
    </section>
  )
}
