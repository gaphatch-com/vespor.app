"use client"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import {
  CalendarDays,
  Table2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Plus,
  X,
} from "lucide-react"
import { dayKey, type Page } from "./model"
import { ClassDialog } from "./class-dialog"
import { CustomTables } from "./custom-tables"
import { TimetableGrid } from "./timetable-grid"
import { SideRail } from "./side-rail"
import { TasksBoard } from "./tasks-board"
import type { Workspace } from "./use-workspace"
import {
  addDays,
  eventsOn,
  minutes,
  monthGrid,
  placeTimed,
  rangeLabel,
  startOfWeek,
  stepDate,
  weekNumber,
  type CalEvent,
  type CalView,
} from "./calendar"
import { allowDrop, dragProps, drop, startResize } from "./calendar-drag"
import { AddPopover, type Draft } from "./add-popover"
import { usePopover } from "./use-popover"
import { EventDialog } from "./event-dialog"
import { GoogleEventDialog } from "./google-event-dialog"
import {
  useGoogleEvents,
  visibleRange,
  type GoogleCalendar,
} from "./use-google-calendar"
import "./calendar-view.css"

const VIEWS: CalView[] = ["Day", "Week", "Month"]
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function Chip({
  e,
  onOpen,
}: {
  e: CalEvent
  onOpen: (el: HTMLElement) => void
}) {
  return (
    <button
      type="button"
      {...dragProps(e)}
      onClick={(ev) => onOpen(ev.currentTarget)}
      className={`cal-chip is-${e.kind} ${e.done ? "is-done" : ""}`}
    >
      {(e.start || e.due) && <small>{e.start || e.due}</small>}
      <span>{e.title}</span>
    </button>
  )
}

const HOUR = 56

/** A one-hour draft starting `at` minutes past midnight. */
function draftAt(date: string, at: number, anchor: DOMRect): Draft {
  const time = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
  return {
    date,
    start: time(at),
    end: time(Math.min(at + 60, 23 * 60 + 59)),
    anchor,
  }
}

function TimeGrid({
  days,
  w,
  on,
  today,
  onOpenDay,
  onOpen,
  onAdd,
  draft,
  subject,
}: {
  days: Date[]
  w: Workspace
  /** Everything on one day. */
  on: (date: Date) => CalEvent[]
  today: string
  onOpenDay?: (d: Date) => void
  onOpen: (e: CalEvent, anchor: DOMRect) => void
  onAdd: (draft: Draft) => void
  draft: Draft | null
  subject: (id?: string | null) => string | undefined
}) {
  const perDay = days.map(on)
  const untimed = perDay.map((evs) => evs.filter((e) => !e.start))
  const foldable = untimed.some((evs) => evs.length > 1)
  const [expanded, setExpanded] = useState(false)
  const from = 0
  const to = 24
  const bodyRef = useRef<HTMLDivElement>(null)
  // Open at the morning (or an hour before now when today is shown).
  useEffect(() => {
    const t = new Date()
    const showsToday = days.some((d) => dayKey(d) === today)
    const hour = showsToday ? Math.max(t.getHours() - 1, 0) : 7
    if (bodyRef.current) bodyRef.current.scrollTop = hour * HOUR
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length])
  const hours = Array.from({ length: to - from }, (_, i) => from + i)
  const now = new Date()
  const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 60 - from) * HOUR
  const cols = `56px repeat(${days.length}, minmax(0, 1fr))`
  return (
    <div className="cal-grid" role="grid" aria-label="Schedule">
      <div className="cal-grid-head" style={{ gridTemplateColumns: cols }}>
        <span />
        {days.map((d) => {
          const key = dayKey(d)
          return (
            <button
              key={key}
              type="button"
              className={`cal-day-head ${key === today ? "is-today" : ""}`}
              onClick={onOpenDay ? () => onOpenDay(d) : undefined}
              disabled={!onOpenDay}
              aria-label={d.toDateString()}
            >
              <small>{WEEKDAYS[(d.getDay() + 6) % 7]}</small>
              <b>{d.getDate()}</b>
            </button>
          )
        })}
      </div>
      {untimed.some((evs) => evs.length > 0) && (
        <div className="cal-allday" style={{ gridTemplateColumns: cols }}>
          <div className="cal-due">
            <small>Due</small>
            {foldable && (
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={expanded ? "Show fewer" : "Show all due items"}
                onClick={() => setExpanded((v) => !v)}
              >
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {untimed.map((evs, i) => (
            <div
              key={i}
              onDragOver={allowDrop}
              onDrop={(ev) => drop(ev, w, dayKey(days[i]))}
            >
              {(expanded ? evs : evs.slice(0, 1)).map((e) => (
                <Chip
                  key={e.id}
                  e={e}
                  onOpen={(el) => onOpen(e, el.getBoundingClientRect())}
                />
              ))}
              {!expanded && evs.length > 1 && (
                <button
                  type="button"
                  className="cal-fold"
                  onClick={() => setExpanded(true)}
                >
                  +{evs.length - 1}
                  <span className="cal-word"> more</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <div
        className="cal-body"
        ref={bodyRef}
        style={{ gridTemplateColumns: cols }}
      >
        <div className="cal-hours">
          {hours.map((h) => (
            <span key={h} style={{ height: HOUR }}>
              {`${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`}
            </span>
          ))}
        </div>
        {days.map((d, i) => {
          const key = dayKey(d)
          return (
            <div
              key={key}
              className={`cal-lane ${key === today ? "is-today" : ""}`}
              style={{ height: hours.length * HOUR }}
              onDragOver={allowDrop}
              onDrop={(ev) => {
                const box = ev.currentTarget.getBoundingClientRect()
                drop(ev, w, key, (grab) => {
                  // Snap to the half hour nearest the card's top edge.
                  const half = Math.round(
                    (ev.clientY - grab - box.top) / (HOUR / 2)
                  )
                  return Math.min(Math.max(half, 0), 47) * 30
                })
              }}
              onClick={(ev) => {
                // Empty space only: cards open their own details.
                if ((ev.target as HTMLElement).closest("button")) return
                const box = ev.currentTarget.getBoundingClientRect()
                const half = Math.floor((ev.clientY - box.top) / (HOUR / 2))
                const at = Math.min(Math.max(half, 0), 47) * 30
                onAdd(
                  draftAt(
                    key,
                    at,
                    new DOMRect(
                      box.left,
                      box.top + (at / 60) * HOUR,
                      box.width,
                      HOUR
                    )
                  )
                )
              }}
            >
              {draft?.date === key && (
                <span
                  className="cal-draft"
                  style={{
                    top: (minutes(draft.start) / 60) * HOUR,
                    height: HOUR - 2,
                  }}
                />
              )}
              {hours.map((h) => (
                <i key={h} style={{ top: (h - from) * HOUR }} />
              ))}
              {key === today &&
                nowTop >= 0 &&
                nowTop <= hours.length * HOUR && (
                  <em className="cal-now" style={{ top: nowTop }} />
                )}
              {placeTimed(perDay[i]).map((e) => (
                <button
                  key={e.id}
                  type="button"
                  {...dragProps(e)}
                  onClick={(ev) =>
                    onOpen(e, ev.currentTarget.getBoundingClientRect())
                  }
                  className={`cal-event is-${e.kind}`}
                  style={{
                    top: (e.from / 60 - from) * HOUR,
                    height: Math.max(((e.to - e.from) / 60) * HOUR - 2, 22),
                    left: `${(e.lane / e.lanes) * 100}%`,
                    width: `calc(${100 / e.lanes}% - 3px)`,
                  }}
                  title={`${e.title} ${e.start}${e.end ? ` – ${e.end}` : ""}`}
                >
                  <strong>{e.title}</strong>
                  <small>
                    {e.start}
                    {e.end ? ` – ${e.end}` : ""}
                    {e.room ? ` · ${e.room}` : ""}
                    {!e.room && e.kind !== "class" && subject(e.subjectId)
                      ? ` · ${subject(e.subjectId)}`
                      : ""}
                  </small>
                  {e.kind === "class" &&
                    (["start", "end"] as const).map((edge) => (
                      <span
                        key={edge}
                        className={`cal-resize is-${edge}`}
                        aria-hidden="true"
                        onPointerDown={(ev) =>
                          startResize(ev, w, e.id, edge, HOUR)
                        }
                        onMouseDown={(ev) => ev.preventDefault()}
                        onClick={(ev) => ev.stopPropagation()}
                      />
                    ))}
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** How many cards fit in one of the month's six rows. */
function useCardsPerCell() {
  const [fit, setFit] = useState(3)
  const ref = useCallback((grid: HTMLDivElement | null) => {
    if (!grid) return
    const observer = new ResizeObserver(() => {
      const cell = grid.querySelector(".cal-cell")
      // 49px is the day number, "+N more" and padding; a card is 24px.
      if (cell && window.innerWidth >= 801)
        setFit(
          Math.max(1, Math.min(4, Math.floor((cell.clientHeight - 49) / 24)))
        )
      else setFit(3)
    })
    observer.observe(grid)
    return () => observer.disconnect()
  }, [])
  return [ref, fit] as const
}

/** Every item on one day, opened from a month cell's "+N more". */
function DayList({
  date,
  anchor,
  events,
  onOpen,
  onClose,
}: {
  date: Date
  anchor: DOMRect
  events: CalEvent[]
  onOpen: (e: CalEvent, anchor: DOMRect) => void
  onClose: () => void
}) {
  const ref = usePopover(anchor)
  return (
    <dialog
      ref={ref}
      className="dw-dialog cal-pop cal-daylist"
      aria-label={date.toDateString()}
      onCancel={(ev) => {
        ev.preventDefault()
        onClose()
      }}
      onClick={(ev) => ev.target === ref.current && onClose()}
    >
      <div className="cal-pop-body">
        <header>
          <small>{WEEKDAYS[(date.getDay() + 6) % 7]}</small>
          <b>{date.getDate()}</b>
          <button
            type="button"
            className="dw-icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="cal-daylist-items">
          {events.map((e) => (
            <Chip
              key={e.id}
              e={e}
              onOpen={(el) => onOpen(e, el.getBoundingClientRect())}
            />
          ))}
        </div>
      </div>
    </dialog>
  )
}

export type CalendarMode = "calendar" | "tasks" | "timetable"

export function CalendarView({
  w,
  google,
  corner,
  onNavigate,
  mode,
  onMode: setMode,
}: {
  mode: CalendarMode
  onMode: (mode: CalendarMode) => void
  w: Workspace
  google: GoogleCalendar
  onNavigate: (page: Page) => void
  /** Search and reminders, shown at the end of the calendar's own bar. */
  corner?: ReactNode
}) {
  const [view, setView] = useState<CalView>("Week")
  const [addingClass, setAddingClass] = useState(false)
  const [monthRef, fit] = useCardsPerCell()
  const [anchor, setAnchor] = useState(() => new Date())
  const today = dayKey()
  const [open, setOpen] = useState<{
    id: string
    date: string
    anchor: DOMRect
  } | null>(null)
  const { events: googleEvents, error: googleError } = useGoogleEvents(
    google,
    mode === "calendar" ? visibleRange(anchor, view) : null
  )
  const on = (d: Date) => eventsOn(w.data, d, googleEvents)
  // Read from live data so the popup follows edits and closes after delete.
  const openEvent =
    open && on(new Date(`${open.date}T00:00:00`)).find((e) => e.id === open.id)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [more, setMore] = useState<{ date: Date; anchor: DOMRect } | null>(null)
  const subject = (id?: string | null) =>
    w.data.subjects.find((s) => s.id === id)?.name

  function openDay(d: Date) {
    setAnchor(d)
    setView("Day")
  }

  return (
    <section className="cal" aria-label="Calendar">
      <header className="cal-bar">
        <h1>
          {mode === "tasks"
            ? "Tasks"
            : mode === "timetable"
              ? "Timetable"
              : "Calendar"}
        </h1>
        {mode === "timetable" && (
          <button
            type="button"
            className="cal-today cal-add"
            onClick={() => setAddingClass(true)}
          >
            <Plus size={16} aria-hidden="true" />
            Add class
          </button>
        )}
        {mode === "calendar" && (
          <>
            <button
              type="button"
              className="cal-today"
              onClick={() => setAnchor(new Date())}
            >
              Today
            </button>
            <div className="cal-steps">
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
            </div>
            <p className="cal-range" aria-live="polite">
              {rangeLabel(anchor, view)}
            </p>
            {view !== "Month" && (
              <span className="cal-weekno">Week {weekNumber(anchor)}</span>
            )}
            <button
              type="button"
              className="cal-today cal-add"
              onClick={(ev) =>
                setDraft(
                  draftAt(
                    dayKey(anchor),
                    9 * 60,
                    ev.currentTarget.getBoundingClientRect()
                  )
                )
              }
            >
              <Plus size={16} aria-hidden="true" />
              Add
            </button>
            <div className="cal-views" role="group" aria-label="Calendar range">
              {VIEWS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={view === v ? "active" : ""}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="cal-views cal-mode" role="group" aria-label="Show">
          {(
            [
              ["calendar", "Calendar view", CalendarDays],
              ["tasks", "Tasks view", CircleCheck],
              ["timetable", "Timetable view", Table2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={mode === id ? "active" : ""}
              aria-label={label}
              title={label}
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              <Icon size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
        {corner && <div className="cal-corner">{corner}</div>}
      </header>

      {mode === "tasks" && <TasksBoard w={w} />}

      {mode === "calendar" && googleError && (
        <p className="cal-google-error" role="alert">
          {googleError}
        </p>
      )}

      {mode === "timetable" && (
        <div className="cal-timetable">
          <TimetableGrid w={w} />
          <CustomTables w={w} />
        </div>
      )}
      {addingClass && (
        <ClassDialog
          draft={{ day: "MON", startTime: "09:00", endTime: "10:00" }}
          w={w}
          onClose={() => setAddingClass(false)}
        />
      )}

      {mode === "calendar" && view !== "Month" && (
        <TimeGrid
          days={
            view === "Day"
              ? [anchor]
              : Array.from({ length: 7 }, (_, i) =>
                  addDays(startOfWeek(anchor), i)
                )
          }
          w={w}
          on={on}
          today={today}
          onOpenDay={view === "Week" ? openDay : undefined}
          subject={subject}
          onAdd={setDraft}
          draft={draft}
          onOpen={(e, anchor) => setOpen({ id: e.id, date: e.date, anchor })}
        />
      )}

      {mode === "calendar" && view === "Month" && (
        <div className="cal-month" ref={monthRef}>
          {WEEKDAYS.map((d) => (
            <span key={d} className="cal-dow">
              {d}
            </span>
          ))}
          {monthGrid(anchor).map((d) => {
            const key = dayKey(d)
            const events = on(d)
            const outside = d.getMonth() !== anchor.getMonth()
            return (
              <div
                key={key}
                className={`cal-cell ${outside ? "is-outside" : ""} ${key === today ? "is-today" : ""}`}
                onDragOver={allowDrop}
                onDrop={(ev) => drop(ev, w, key)}
                onClick={(ev) => {
                  if (!(ev.target as HTMLElement).closest("button")) openDay(d)
                }}
              >
                <button
                  type="button"
                  className="cal-num"
                  onClick={() => openDay(d)}
                  aria-label={`${d.toDateString()}, ${events.length} items`}
                >
                  <b>{d.getDate()}</b>
                </button>
                {events.slice(0, fit).map((e) => (
                  <Chip
                    key={e.id}
                    e={e}
                    onOpen={(el) =>
                      setOpen({
                        id: e.id,
                        date: e.date,
                        anchor: el.getBoundingClientRect(),
                      })
                    }
                  />
                ))}
                {events.length > fit && (
                  <button
                    type="button"
                    className="cal-more"
                    onClick={(ev) => {
                      const cell = ev.currentTarget.parentElement!
                      const box = cell.getBoundingClientRect()
                      // Zero-width anchor, so the list opens over its day.
                      setMore({
                        date: d,
                        anchor: new DOMRect(box.left - 8, box.top, 0, 0),
                      })
                    }}
                  >
                    +{events.length - fit} more
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
      <SideRail w={w} google={google} onNavigate={onNavigate} />
      {draft && (
        <AddPopover draft={draft} w={w} onClose={() => setDraft(null)} />
      )}
      {more && (
        <DayList
          date={more.date}
          anchor={more.anchor}
          events={on(more.date)}
          // The list stays open; details stack beside it, as in Google.
          onOpen={(e, anchor) => setOpen({ id: e.id, date: e.date, anchor })}
          onClose={() => setMore(null)}
        />
      )}
      {openEvent && openEvent.kind === "google" && (
        <GoogleEventDialog
          key={openEvent.id}
          anchor={open.anchor}
          event={openEvent}
          onClose={() => setOpen(null)}
        />
      )}
      {openEvent && openEvent.kind !== "google" && (
        <EventDialog
          key={openEvent.id}
          anchor={open.anchor}
          event={openEvent}
          w={w}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  )
}
