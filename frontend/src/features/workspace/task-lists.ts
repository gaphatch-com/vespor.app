import type { Task } from "./model"

export type Named = { id: string; name: string }
/** Lists and sections have no backend yet, so they live on this device. */
export type ListStore = {
  lists: Named[]
  sections: Record<string, Named[]>
  /** Which custom list and section a task was added to. */
  place: Record<string, { list: string; section?: string }>
  hidden: string[]
  starred: string[]
  /** The "Lists" group is folded. */
  folded: boolean
  /** The whole lists panel is hidden. */
  closed: boolean
}

export const PERSONAL = "personal"
export const emptyStore: ListStore = {
  lists: [],
  sections: {},
  place: {},
  hidden: [],
  starred: [],
  folded: false,
  closed: false,
}

/** A deleted list or subject drops its tasks back into Personal. */
export function listOf(task: Task, store: ListStore, subjects: Set<string>) {
  if (task.subjectId && subjects.has(task.subjectId)) return task.subjectId
  const placed = store.place[task.id]?.list
  return store.lists.some((l) => l.id === placed) ? placed! : PERSONAL
}

export function sectionOf(task: Task, store: ListStore, list: string) {
  const id = store.place[task.id]?.section
  return store.sections[list]?.some((s) => s.id === id) ? id : undefined
}
