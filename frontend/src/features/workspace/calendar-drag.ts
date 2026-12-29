import type { DragEvent, PointerEvent as ReactPointerEvent } from "react"
import { minutes, type CalEvent } from "./calendar"
import { DAYS } from "./model"
import type { Workspace } from "./use-workspace"

const TYPE = "text/x-vespor-event"

const clock = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`

/** Exams have no update path yet, and Google events are read-only. */
export const movable = (e: CalEvent) => e.kind !== "exam" && e.kind !== "google"

export function dragProps(e: CalEvent) {
  if (!movable(e)) return {}
  return {
    draggable: true,
    onDragStart: (ev: DragEvent<HTMLElement>) => {
      const grab = ev.clientY - ev.currentTarget.getBoundingClientRect().top
      ev.dataTransfer.setData(TYPE, JSON.stringify({ id: e.id, grab }))
      ev.dataTransfer.effectAllowed = "move"
    },
  }
}

export function allowDrop(ev: DragEvent) {
  if (ev.dataTransfer.types.includes(TYPE)) ev.preventDefault()
}

/**
 * Move the dragged item to `date`. `timeAt` turns the grab offset into
 * minutes past midnight when it was dropped on the time grid.
 */
export function drop(
  ev: DragEvent,
  w: Workspace,
  date: string,
  timeAt?: (grab: number) => number
) {
  const raw = ev.dataTransfer.getData(TYPE)
  if (!raw || w.busy) return
  ev.preventDefault()
  const { id, grab } = JSON.parse(raw) as { id: string; grab: number }
  const kind = id.slice(0, id.indexOf("-"))
  const key = id.slice(kind.length + 1)
  const at = timeAt?.(grab)
  const day = new Date(`${date}T00:00:00`)

  if (kind === "holiday") void w.update("holidays", key, { date })

  if (kind === "task") {
    const task = w.data.tasks.find((t) => t.id === key)
    if (!task?.dueAt) return
    const old = new Date(task.dueAt)
    const m = at ?? old.getHours() * 60 + old.getMinutes()
    day.setHours(Math.floor(m / 60), m % 60)
    if (day.getTime() !== old.getTime())
      void w.update("tasks", key, { dueAt: day.toISOString() })
  }

  // A class repeats weekly, so this moves every week of it.
  if (kind === "slot") {
    const slot = w.data.slots.find((s) => s.id === key)
    if (!slot) return
    const length = minutes(slot.endTime) - minutes(slot.startTime)
    const start =
      at === undefined
        ? minutes(slot.startTime)
        : Math.min(at, 24 * 60 - 1 - length)
    const next = {
      day: DAYS[(day.getDay() + 6) % 7],
      startTime: clock(start),
      endTime: clock(start + length),
    }
    if (next.day !== slot.day || next.startTime !== slot.startTime)
      void w.update("slots", key, next)
  }
}

/**
 * Drag a class card's top or bottom edge to change when it starts or ends,
 * in quarter hours. A class repeats weekly, so every week changes.
 */
export function startResize(
  ev: ReactPointerEvent<HTMLElement>,
  w: Workspace,
  id: string,
  edge: "start" | "end",
  hourHeight: number
) {
  ev.preventDefault()
  ev.stopPropagation()
  const handle = ev.currentTarget
  const card = handle.parentElement
  const key = id.slice("slot-".length)
  const slot = w.data.slots.find((s) => s.id === key)
  if (!card || !slot || w.busy || ev.button !== 0) return
  const from = minutes(slot.startTime)
  const to = minutes(slot.endTime)
  const { top, height } = card.style
  const y = ev.clientY
  let next = { from, to }
  handle.setPointerCapture(ev.pointerId)

  const move = (m: PointerEvent) => {
    const delta = Math.round((((m.clientY - y) / hourHeight) * 60) / 15) * 15
    next =
      edge === "start"
        ? { from: Math.min(Math.max(from + delta, 0), to - 15), to }
        : { from, to: Math.max(Math.min(to + delta, 24 * 60 - 1), from + 15) }
    card.style.top = `${(next.from / 60) * hourHeight}px`
    card.style.height = `${((next.to - next.from) / 60) * hourHeight - 2}px`
  }
  const stop = (end: PointerEvent) => {
    handle.removeEventListener("pointermove", move)
    handle.removeEventListener("pointerup", stop)
    handle.removeEventListener("pointercancel", stop)
    Object.assign(card.style, { top, height })
    if (end.type === "pointerup" && (next.from !== from || next.to !== to))
      void w.update("slots", key, {
        day: slot.day,
        startTime: clock(next.from),
        endTime: clock(next.to),
      })
  }
  handle.addEventListener("pointermove", move)
  handle.addEventListener("pointerup", stop)
  handle.addEventListener("pointercancel", stop)
}
