"use client"

import { useState } from "react"
import {
  CalendarDays,
  CheckSquare,
  Columns3,
  Flame,
  List,
  Plus,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TaskItem } from "@/components/tasks/task-item"
import { TaskDialog } from "@/components/tasks/task-dialog"
import { TaskBoard } from "@/components/tasks/task-board"
import { TaskCalendar } from "@/components/tasks/task-calendar"
import { HabitsView } from "@/components/habits/habits-view"
import { HabitDialog } from "@/components/habits/habit-dialog"
import { Panel } from "@/components/control/panel"
import {
  useTasks,
  useUpdateTask,
  useDeleteTask,
  type Task,
  type TaskPriority,
} from "@/hooks/use-tasks"
import {
  useHabits,
  useDeleteHabit,
  useToggleHabitLog,
  type Habit,
} from "@/hooks/use-habits"

type View = "list" | "board" | "calendar" | "habits"

const VIEWS: { key: View; label: string; icon: typeof List }[] = [
  { key: "list", label: "List", icon: List },
  { key: "board", label: "Board", icon: Columns3 },
  { key: "calendar", label: "Calendar", icon: CalendarDays },
  { key: "habits", label: "Habits", icon: Flame },
]

export default function TasksPage() {
  const { data: tasks, isLoading } = useTasks()
  const update = useUpdateTask()
  const del = useDeleteTask()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [view, setView] = useState<View>("list")

  const { data: habits, isLoading: habitsLoading } = useHabits()
  const toggleHabit = useToggleHabitLog()
  const deleteHabit = useDeleteHabit()
  const [habitDialogOpen, setHabitDialogOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(task: Task) {
    setEditing(task)
    setDialogOpen(true)
  }

  function openHabitCreate() {
    setEditingHabit(null)
    setHabitDialogOpen(true)
  }

  function openHabitEdit(habit: Habit) {
    setEditingHabit(habit)
    setHabitDialogOpen(true)
  }

  // The toggle is optimistic in the hook, so the only thing left to do here is
  // surface a failure — the rollback has already happened by the time we land
  // in catch.
  async function onToggleHabit(habit: Habit, date: string, done: boolean) {
    try {
      await toggleHabit.mutateAsync({ habitId: habit.id, date, done })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  async function onDeleteHabit(habit: Habit) {
    try {
      await deleteHabit.mutateAsync(habit.id)
      toast.success("Habit deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  async function onToggle(task: Task) {
    try {
      await update.mutateAsync({ id: task.id, completed: !task.completed })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  async function onDelete(task: Task) {
    try {
      await del.mutateAsync(task.id)
      toast.success("Task deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  async function onMove(task: Task, priority: TaskPriority) {
    try {
      await update.mutateAsync({ id: task.id, priority })
    } catch {
      toast.error("Couldn't move. Try again.")
    }
  }

  const allTasks = tasks ?? []
  const open = allTasks.filter((t) => !t.completed)
  const done = allTasks.filter((t) => t.completed)

  const today = new Date()
  const allHabits = habits ?? []
  const isHabits = view === "habits"

  return (
    <div
      className={`cr-boot mx-auto flex flex-col gap-6 ${
        view === "list" || isHabits ? "max-w-3xl" : "max-w-5xl"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isHabits
              ? habits
                ? `${allHabits.length} habit${allHabits.length === 1 ? "" : "s"} tracked.`
                : "The things you're trying to do every day."
              : tasks
                ? `${open.length} open assignment${open.length === 1 ? "" : "s"}.`
                : "Assignments, deadlines, and to-dos."}
          </p>
        </div>
        <Button onClick={isHabits ? openHabitCreate : openCreate} size="sm">
          <Plus className="h-4 w-4" />
          {isHabits ? "Add habit" : "Add task"}
        </Button>
      </div>

      <div className="panel flex w-fit gap-1 rounded-xl p-1">
        {VIEWS.map((v) => {
          const Icon = v.icon
          const active = view === v.key
          return (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors duration-150 ${
                active
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {v.label}
            </button>
          )
        })}
      </div>

      {isHabits ? (
        // HabitsView owns its own loading and empty states, so it sits above
        // the task-view ternary rather than inside it.
        <HabitsView
          habits={allHabits}
          isLoading={habitsLoading}
          today={today}
          onAddClick={openHabitCreate}
          onToggle={onToggleHabit}
          onEdit={openHabitEdit}
          onDelete={onDeleteHabit}
        />
      ) : isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : allTasks.length > 0 ? (
        view === "board" ? (
          <TaskBoard
            tasks={allTasks}
            onToggle={onToggle}
            onEdit={openEdit}
            onMove={onMove}
          />
        ) : view === "calendar" ? (
          <TaskCalendar tasks={allTasks} onEdit={openEdit} />
        ) : (
          <div className="flex flex-col gap-4">
            <Panel
              title="Open"
              headerRight={
                <span className="readout text-xs text-muted-foreground">
                  {open.length}
                </span>
              }
              bodyClassName="flex flex-col gap-1 p-2 pt-3"
            >
              {open.length > 0 ? (
                open.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={() => onToggle(task)}
                    onEdit={() => openEdit(task)}
                    onDelete={() => onDelete(task)}
                  />
                ))
              ) : (
                <p className="px-3 py-3 text-sm text-muted-foreground">
                  All done — nice work.
                </p>
              )}
            </Panel>

            {done.length > 0 ? (
              <Panel
                title="Completed"
                headerRight={
                  <span className="readout text-xs text-muted-foreground">
                    {done.length}
                  </span>
                }
                bodyClassName="flex flex-col gap-1 p-2 pt-3"
              >
                {done.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={() => onToggle(task)}
                    onEdit={() => openEdit(task)}
                    onDelete={() => onDelete(task)}
                  />
                ))}
              </Panel>
            ) : null}
          </div>
        )
      ) : (
        <div className="panel flex flex-col items-center gap-3 rounded-xl px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
            <CheckSquare className="h-6 w-6" />
          </span>
          <h3 className="font-display text-lg font-semibold text-foreground">
            Add your first deadline
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Track assignments, deadlines, and to-dos in one queue.
          </p>
          <Button onClick={openCreate} className="mt-2">
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>
      )}

      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editing}
      />

      <HabitDialog
        open={habitDialogOpen}
        onOpenChange={setHabitDialogOpen}
        habit={editingHabit}
      />
    </div>
  )
}
