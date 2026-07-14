"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"

export type ClassSlot = {
  id: string
  day: DayOfWeek
  startTime: string // "HH:MM"
  endTime: string // "HH:MM"
  room: string | null
  subject: {
    id: string
    name: string
    color: string | null
  }
}

export type ClassSlotInput = {
  subjectId: string
  day: DayOfWeek
  startTime: string
  endTime: string
  room?: string | null
}

async function fetchClassSlots(): Promise<ClassSlot[]> {
  const res = await fetch("/api/class-slots")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load timetable")
  return res.json()
}

export function useClassSlots() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["class-slots", user?.id],
    queryFn: fetchClassSlots,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useCreateClassSlot() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: ClassSlotInput) => {
      const res = await fetch("/api/class-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to add class")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["class-slots", user?.id] }),
  })
}

export function useUpdateClassSlot() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: Partial<ClassSlotInput> & { id: string }) => {
      const res = await fetch(`/api/class-slots/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update class")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["class-slots", user?.id] }),
  })
}

export function useDeleteClassSlot() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/class-slots/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete class")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["class-slots", user?.id] }),
  })
}
