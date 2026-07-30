"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { HabitFrequency, DayOfWeek } from "@/lib/habit-tracker"
import { fetchDegradable, type Degradable } from "@/lib/degraded"

export type Habit = {
  id: string
  title: string
  icon: string | null
  frequencyType: HabitFrequency
  daysOfWeek: DayOfWeek[]
  timesPerWeek: number | null
  archived: boolean
  createdAt: string
  updatedAt: string
  /** Flattened YYYY-MM-DD strings — feed straight into `new Set(...)` for lib/habit-tracker.ts. */
  logDates: string[]
}

export type HabitInput = {
  title: string
  icon?: string | null
  frequencyType?: HabitFrequency
  daysOfWeek?: DayOfWeek[]
  timesPerWeek?: number | null
}

async function fetchHabits() {
  return fetchDegradable<Habit[]>("/api/habits", [])
}

export function useHabits() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["habits", user?.id],
    queryFn: fetchHabits,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateHabit() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: HabitInput) => {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to create habit")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits", user?.id] }),
  })
}

export function useUpdateHabit() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: Partial<HabitInput> & { id: string; archived?: boolean }) => {
      const res = await fetch(`/api/habits/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update habit")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits", user?.id] }),
  })
}

export function useDeleteHabit() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/habits/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete habit")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits", user?.id] }),
  })
}

// Optimistic: the tick strip must feel instant, so onMutate flips logDates
// locally before the request round-trips, and rolls back on error.
export function useToggleHabitLog() {
  const qc = useQueryClient()
  const { user } = useUser()
  const queryKey = ["habits", user?.id]

  return useMutation({
    mutationFn: async ({
      habitId,
      date,
      done,
    }: {
      habitId: string
      date: string
      done: boolean
    }) => {
      const res = await fetch(`/api/habits/${habitId}/log/${date}`, {
        method: done ? "POST" : "DELETE",
      })
      if (!res.ok) throw new Error("Failed to update habit log")
      return res.json()
    },
    onMutate: async ({ habitId, date, done }) => {
      await qc.cancelQueries({ queryKey })
      // The cached value is a Degradable envelope, so the optimistic write
      // has to patch `.data` inside it rather than replace the whole entry.
      const previous = qc.getQueryData<Degradable<Habit[]>>(queryKey)
      qc.setQueryData<Degradable<Habit[]>>(queryKey, (old) =>
        !old
          ? old
          : {
              ...old,
              data: old.data.map((h) =>
                h.id !== habitId
                  ? h
                  : {
                      ...h,
                      logDates: done
                        ? [...h.logDates, date]
                        : h.logDates.filter((d) => d !== date),
                    }
              ),
            }
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(queryKey, context.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey }),
  })
}
