"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE"

export type AttendanceRecord = {
  id: string
  subjectId: string
  status: AttendanceStatus
  date: string
  note: string | null
}

export type AttendanceData = {
  records: AttendanceRecord[]
  threshold: number
}

export type AttendanceSummary = {
  subjectId: string
  subjectName: string
  percentage: number
  threshold: number
  total: number
  attended: number
  isSafe: boolean
  canBunk: number
  mustAttend: number
}

async function fetchAttendance(subjectId: string): Promise<AttendanceData> {
  const res = await fetch(`/api/attendance?subjectId=${subjectId}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return { records: [], threshold: 75 }
  }
  if (!res.ok) throw new Error("Failed to load attendance")
  return res.json()
}

async function fetchAttendanceSummary(): Promise<AttendanceSummary[]> {
  const res = await fetch("/api/attendance/summary")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load attendance summary")
  return res.json()
}

export function useAttendance(subjectId: string | null) {
  const { user } = useUser()

  return useQuery({
    queryKey: ["attendance", user?.id, subjectId],
    queryFn: () => fetchAttendance(subjectId as string),
    enabled: Boolean(subjectId),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

/// Batch endpoint — fetches attendance % + bunk stats for ALL subjects in
/// a single round-trip.  Use this for overview/list views to avoid N+1.
export function useAttendanceSummary() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["attendance", user?.id, "summary"],
    queryFn: fetchAttendanceSummary,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useMarkAttendance() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      subjectId: string
      status: AttendanceStatus
      date?: string
    }) => {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to mark attendance")
      return res.json()
    },
    onSuccess: (_d, vars) =>
      qc.invalidateQueries({
        queryKey: ["attendance", user?.id, vars.subjectId],
      }),
  })
}

export function useDeleteAttendance(subjectId: string | null) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/attendance/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete record")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["attendance", user?.id, subjectId] }),
  })
}

export function useSetThreshold() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: { subjectId: string; minThreshold: number }) => {
      const res = await fetch("/api/attendance/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to save threshold")
      return res.json()
    },
    onSuccess: (_d, vars) =>
      qc.invalidateQueries({
        queryKey: ["attendance", user?.id, vars.subjectId],
      }),
  })
}
