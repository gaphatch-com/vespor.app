"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/control/panel"
import { useCreateHabit, useUpdateHabit, type Habit } from "@/features/habits/hooks/use-habits"
import type { DayOfWeek, HabitFrequency } from "@/features/habits/habit-tracker"
import { fieldClass } from "@/lib/field"

const FREQUENCIES: { key: HabitFrequency; label: string }[] = [
  { key: "DAILY", label: "Daily" },
  { key: "WEEKDAYS", label: "Specific days" },
  { key: "TIMES_PER_WEEK", label: "X times a week" },
]

const DAYS: { key: DayOfWeek; label: string }[] = [
  { key: "MON", label: "Mon" },
  { key: "TUE", label: "Tue" },
  { key: "WED", label: "Wed" },
  { key: "THU", label: "Thu" },
  { key: "FRI", label: "Fri" },
  { key: "SAT", label: "Sat" },
  { key: "SUN", label: "Sun" },
]


export function HabitDialog({
  open,
  onOpenChange,
  habit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  habit?: Habit | null
}) {
  const isEdit = Boolean(habit)
  const create = useCreateHabit()
  const update = useUpdateHabit()

  const [title, setTitle] = useState("")
  const [icon, setIcon] = useState("")
  const [frequencyType, setFrequencyType] = useState<HabitFrequency>("DAILY")
  const [daysOfWeek, setDaysOfWeek] = useState<DayOfWeek[]>([])
  const [timesPerWeek, setTimesPerWeek] = useState(3)

  useEffect(() => {
    if (open) {
      setTitle(habit?.title ?? "")
      setIcon(habit?.icon ?? "")
      setFrequencyType(habit?.frequencyType ?? "DAILY")
      setDaysOfWeek(habit?.daysOfWeek ?? [])
      setTimesPerWeek(habit?.timesPerWeek ?? 3)
    }
  }, [open, habit])

  const pending = create.isPending || update.isPending

  function toggleDay(day: DayOfWeek) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  async function onSubmit() {
    if (!title.trim()) {
      toast.error("Habit title is required")
      return
    }
    if (frequencyType === "WEEKDAYS" && daysOfWeek.length === 0) {
      toast.error("Select at least one day")
      return
    }
    if (
      frequencyType === "TIMES_PER_WEEK" &&
      (!timesPerWeek || timesPerWeek < 1)
    ) {
      toast.error("Set a weekly target")
      return
    }
    const input = {
      title: title.trim(),
      icon: icon.trim() || null,
      frequencyType,
      daysOfWeek: frequencyType === "WEEKDAYS" ? daysOfWeek : [],
      timesPerWeek: frequencyType === "TIMES_PER_WEEK" ? timesPerWeek : null,
    }
    try {
      if (isEdit && habit) {
        await update.mutateAsync({ id: habit.id, ...input })
        toast.success("Habit updated")
      } else {
        await create.mutateAsync(input)
        toast.success("Habit added")
      }
      onOpenChange(false)
    } catch {
      toast.error("Something went wrong. Please try again.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit habit" : "Add habit"}</DialogTitle>
        </DialogHeader>

        <Panel bodyClassName="p-4">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-[1fr_auto] gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="habit-title" className="label-mono">
                  Title
                </label>
                <Input
                  id="habit-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Read 20 minutes"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="habit-icon" className="label-mono">
                  Icon
                </label>
                <Input
                  id="habit-icon"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  placeholder="📚"
                  maxLength={4}
                  className="w-16 text-center"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Frequency</label>
              <div className="flex flex-wrap gap-2">
                {FREQUENCIES.map((f) => {
                  const active = frequencyType === f.key
                  return (
                    <Button
                      key={f.key}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "secondary"}
                      onClick={() => setFrequencyType(f.key)}
                      className="pressable text-xs"
                    >
                      {f.label}
                    </Button>
                  )
                })}
              </div>
            </div>

            {frequencyType === "WEEKDAYS" ? (
              <div className="flex flex-col gap-1.5">
                <label className="label-mono">Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => {
                    const active = daysOfWeek.includes(d.key)
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => toggleDay(d.key)}
                        className={`pressable rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {d.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {frequencyType === "TIMES_PER_WEEK" ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="habit-times" className="label-mono">
                  Times per week
                </label>
                <input
                  id="habit-times"
                  type="number"
                  min={1}
                  max={7}
                  value={timesPerWeek}
                  onChange={(e) =>
                    setTimesPerWeek(
                      Math.min(7, Math.max(1, Number(e.target.value) || 1))
                    )
                  }
                  className={fieldClass}
                />
              </div>
            ) : null}
          </div>
        </Panel>

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={pending}
            className="pressable"
          >
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={pending} className="pressable">
            {pending ? "Saving…" : isEdit ? "Save" : "Add habit"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
