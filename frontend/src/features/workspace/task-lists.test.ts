import { describe, expect, it } from "vitest"
import type { Task } from "./model"
import {
  emptyStore,
  listOf,
  PERSONAL,
  sectionOf,
  sortTasks,
  type Sort,
} from "./task-lists"

const task: Task = {
  id: "t",
  title: "x",
  priority: "MEDIUM",
  completed: false,
}
const store = {
  ...emptyStore,
  lists: [{ id: "l", name: "Club" }],
  sections: { l: [{ id: "s", name: "Event" }] },
  place: { t: { list: "l", section: "s" } },
}

describe("task lists", () => {
  it("puts a task in its list and section", () => {
    expect(listOf(task, store, new Set())).toBe("l")
    expect(sectionOf(task, store, "l")).toBe("s")
  })
  it("prefers the subject and falls back to Personal", () => {
    expect(listOf({ ...task, subjectId: "m" }, store, new Set(["m"]))).toBe("m")
    expect(listOf(task, { ...store, lists: [] }, new Set())).toBe(PERSONAL)
  })
})

describe("sortTasks", () => {
  const rows = [
    { ...task, id: "b", title: "Beta" },
    { ...task, id: "a", title: "Alpha", dueAt: "2026-12-01T00:00:00Z" },
  ]
  const ids = (sort: Sort, starred: string[] = []) =>
    sortTasks(rows, sort, starred).map((t) => t.id)
  it("sorts by title, date and latest star", () => {
    expect(ids("order")).toEqual(["b", "a"])
    expect(ids("title")).toEqual(["a", "b"])
    expect(ids("date")).toEqual(["a", "b"])
    expect(ids("starred", ["a", "b"])).toEqual(["b", "a"])
  })
})
