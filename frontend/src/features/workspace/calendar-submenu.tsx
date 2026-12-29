import { CalendarDays, CircleCheck, Table2 } from "lucide-react"
import type { CalendarMode } from "./calendar-view"
import "./calendar-submenu.css"

const ITEMS = [
  {
    mode: "calendar",
    label: "Calendar",
    hint: "Day, week & month",
    Icon: CalendarDays,
  },
  {
    mode: "tasks",
    label: "Tasks",
    hint: "Homework & study",
    Icon: CircleCheck,
  },
  {
    mode: "timetable",
    label: "Timetable",
    hint: "Classes & tables",
    Icon: Table2,
  },
] as const

/** The calendar's views, listed under it in the open sidebar. */
export function CalendarSubmenu({
  mode,
  onMode,
}: {
  mode: CalendarMode
  onMode: (mode: CalendarMode) => void
}) {
  return (
    <div className="cal-sub" role="group" aria-label="Schedule sections">
      {ITEMS.map(({ mode: id, label, hint, Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          title={label}
          className={mode === id ? "active" : ""}
          aria-current={mode === id ? "true" : undefined}
          onClick={() => onMode(id)}
        >
          <Icon size={17} aria-hidden="true" />
          <span>
            <strong>{label}</strong>
            <small>{hint}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
