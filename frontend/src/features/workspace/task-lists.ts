import type { Task } from "./model"

export type Named = { id: string; name: string }
/** Lists and sections have no backend yet, so they live on this device. */
export type CustomTable = {
  id: string
  name: string
  columns: string[]
  rows: string[][]
}

export type ListStore = {
  /** The student's own timetables: study plans, exam dates and so on. */
  tables: CustomTable[]
  lists: Named[]
  sections: Record<string, Named[]>
  /** Which custom list and section a task was added to. */
  place: Record<string, { list: string; section?: string; parent?: string }>
  hidden: string[]
  starred: string[]
  /** The "Lists" group is folded. */
  folded: boolean
  /** The whole lists panel is hidden. */
  closed: boolean
  sort: Record<string, Sort>
  /** Lists moved to the front, newest first. */
  front: string[]
  /** Rule for the task that is currently open in a repeating series. */
  repeat: Record<string, Repeat>
}

export const PERSONAL = "personal"
export type Repeat = "daily" | "weekly" | "monthly"

/** The same time on the next day, week or month; month ends are clamped. */
export function nextDue(due: string, repeat: Repeat) {
  const d = new Date(due)
  if (repeat === "daily") d.setDate(d.getDate() + 1)
  else if (repeat === "weekly") d.setDate(d.getDate() + 7)
  else {
    const day = d.getDate()
    d.setDate(1)
    d.setMonth(d.getMonth() + 1)
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    d.setDate(Math.min(day, last))
  }
  return d.toISOString()
}

/** Move `id` to where `over` is. */
export function moveBefore(order: string[], id: string, over: string) {
  const from = order.indexOf(id)
  const to = order.indexOf(over)
  if (from < 0 || to < 0 || from === to) return order
  const next = [...order]
  next.splice(from, 1)
  next.splice(to, 0, id)
  return next
}

export const SORTS = [
  ["order", "My order"],
  ["date", "Date"],
  ["starred", "Starred recently"],
  ["title", "Title"],
] as const
export type Sort = (typeof SORTS)[number][0]

/** `starred` is in the order stars were given; undated tasks sort last. */
export function sortTasks(tasks: Task[], sort: Sort, starred: string[]) {
  if (sort === "order") return tasks
  const due = (t: Task) => (t.dueAt ? Date.parse(t.dueAt) : Infinity)
  return [...tasks].sort((a, b) => {
    if (sort === "title") return a.title.localeCompare(b.title)
    if (sort === "starred") return starred.indexOf(b.id) - starred.indexOf(a.id)
    return due(a) === due(b) ? 0 : due(a) - due(b)
  })
}
export const emptyStore: ListStore = {
  tables: [],
  lists: [],
  sections: {},
  place: {},
  hidden: [],
  starred: [],
  folded: false,
  closed: false,
  sort: {},
  front: [],
  repeat: {},
}

/** A deleted list or subject drops its tasks back into Personal. */
export function listOf(task: Task, store: ListStore, subjects: Set<string>) {
  if (task.subjectId && subjects.has(task.subjectId)) return task.subjectId
  const placed = store.place[task.id]?.list
  return store.lists.some((l) => l.id === placed) ? placed! : PERSONAL
}

/** One level of subtasks; a missing parent leaves the task on its own. */
export function parentOf(task: Task, store: ListStore, siblings: Task[]) {
  const id = store.place[task.id]?.parent
  return siblings.some((t) => t.id === id) ? id : undefined
}

export function sectionOf(task: Task, store: ListStore, list: string) {
  const id = store.place[task.id]?.section
  return store.sections[list]?.some((s) => s.id === id) ? id : undefined
}
