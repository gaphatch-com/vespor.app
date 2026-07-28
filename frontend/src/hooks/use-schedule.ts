"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type ScheduleBlockSource = "GENERATED" | "MANUAL"

export type ScheduleBlock = {
  id: string
  label: string
  date: string
  startTime: string // "HH:MM"
  endTime: string
  completed: boolean
  source: ScheduleBlockSource
  subjectId: string | null
  taskId: string | null
  subject: { name: string; color: string | null } | null
}

export type ManualBlockInput = {
  date: string // "YYYY-MM-DD"
  label: string
  startTime: string
  endTime: string
  subjectId?: string
  taskId?: string
}

async function fetchSchedule(date: string): Promise<ScheduleBlock[]> {
  const res = await fetch(`/api/schedule?date=${date}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load schedule")
  return res.json()
}

export function useSchedule(date: string) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["schedule", user?.id, date],
    queryFn: () => fetchSchedule(date),
    staleTime: 15 * 1000,
  })
}

export function useGenerateSchedule() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      date,
      clearExisting = true,
    }: {
      date: string
      clearExisting?: boolean
    }) => {
      const res = await fetch("/api/schedule/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, clearExisting }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to generate schedule")
      }
      return res.json()
    },
    onSuccess: (_d, vars) =>
      qc.invalidateQueries({ queryKey: ["schedule", user?.id, vars.date] }),
  })
}

export function useAddScheduleBlock() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ManualBlockInput) => {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to add block")
      }
      return res.json()
    },
    onSuccess: (_d, vars) =>
      qc.invalidateQueries({ queryKey: ["schedule", user?.id, vars.date] }),
  })
}

export function useUpdateScheduleBlock(date: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: {
      id: string
      label?: string
      startTime?: string
      endTime?: string
      completed?: boolean
    }) => {
      const res = await fetch(`/api/schedule/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update block")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["schedule", user?.id, date] }),
  })
}

export function useDeleteScheduleBlock(date: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/schedule/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete block")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["schedule", user?.id, date] }),
  })
}
