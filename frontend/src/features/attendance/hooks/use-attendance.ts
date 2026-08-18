"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchDegradable } from "@/lib/degraded"

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"
export type SessionStatus = "SCHEDULED" | "HELD" | "CANCELLED"
export type AttendanceState = "safe" | "caution" | "critical" | "none"

export type AttendanceRecord = {
  id: string
  subjectId: string
  /** null = the class exists but has not been answered for yet. */
  status: AttendanceStatus | null
  sessionStatus: SessionStatus
  date: string
  startTime: string | null
  endTime: string | null
  note: string | null
}

export type AttendanceData = {
  records: AttendanceRecord[]
  threshold: number
}

export type AttendanceSummary = {
  subjectId: string
  subjectName: string
  subjectCode: string | null
  color: string | null
  /** null until at least one class has been held. */
  percentage: number | null
  /** null when no attendance requirement applies. */
  threshold: number | null
  total: number
  attended: number
  state: AttendanceState
  isSafe: boolean
  canBunk: number | null
  mustAttend: number | null
  /** The status in words — never rely on colour alone. */
  margin: string
  /** Classes carried over from before the student started using Vespor. */
  carriedAttended: number
  carriedTotal: number
}

/** One session row on a single day. Carries `slotId`, which the per-subject
 *  shape omits — the Today screen needs it to tell a lecture from a lab. */
export type DaySession = AttendanceRecord & { slotId: string | null }

/** A class that happened but has not been answered for. */
export type UnmarkedSession = {
  id: string
  subjectId: string
  subjectName: string
  subjectCode: string | null
  color: string | null
  date: string
  startTime: string | null
  endTime: string | null
}

async function fetchAttendance(subjectId: string) {
  return fetchDegradable<AttendanceData>(
    `/api/attendance?subjectId=${subjectId}`,
    { records: [], threshold: 75 }
  )
}

async function fetchAttendanceSummary() {
  return fetchDegradable<AttendanceSummary[]>("/api/attendance/summary", [])
}

async function fetchAttendanceDay(date: string) {
  return fetchDegradable<{ records: DaySession[] }>(
    `/api/attendance/day?date=${date}`,
    { records: [] }
  )
}

async function fetchUnmarked() {
  return fetchDegradable<UnmarkedSession[]>("/api/attendance/unmarked", [])
}

export function useAttendance(subjectId: string | null) {

  const query = useQuery({
    queryKey: ["attendance", subjectId],
    queryFn: () => fetchAttendance(subjectId as string),
    enabled: Boolean(subjectId),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

/**
 * Every session on one day, across all subjects, in a single request.
 *
 * Prefer this over calling useAttendance() per row: that fetches a subject's
 * whole attendance history, once per subject on the timetable, to read one
 * day out of it.
 */
export function useAttendanceDay(date: string) {
  const query = useQuery({
    queryKey: ["attendance", "day", date],
    queryFn: () => fetchAttendanceDay(date),
    enabled: Boolean(date),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data.records,
    degraded: query.data?.degraded ?? false,
  }
}

/// Batch endpoint — fetches attendance % + bunk stats for ALL subjects in
/// a single round-trip.  Use this for overview/list views to avoid N+1.
export function useAttendanceSummary() {

  const query = useQuery({
    queryKey: ["attendance", "summary"],
    queryFn: fetchAttendanceSummary,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

/** Classes that already happened and still have no answer. */
export function useUnmarkedSessions() {

  const query = useQuery({
    queryKey: ["attendance", "unmarked"],
    queryFn: fetchUnmarked,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useMarkAttendance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      subjectId: string
      status: AttendanceStatus | null
      sessionStatus?: SessionStatus
      date?: string
      /** Names one class when the subject has several on the same day. Without
       *  it the server answers the earliest still-unmarked one. */
      slotId?: string | null
    }) => {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to mark attendance")
      return res.json()
    },
    // Every attendance key, not just this subject's: the summary drives the
    // dashboard verdict and the catch-up count, and both go stale on any mark.
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["attendance"] }),
  })
}

/** Answer for one already-known session — what the catch-up strip calls. */
export function useMarkSession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      id: string
      status?: AttendanceStatus | null
      sessionStatus?: SessionStatus
    }) => {
      const { id, ...body } = input
      const res = await fetch(`/api/attendance/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error("Failed to mark session")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["attendance"] }),
  })
}

export function useDeleteAttendance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/attendance/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete record")
      return res.json()
    },
    // Whole tree, not just this subject: dropping a record moves the
    // percentage, so the summary verdict and the day view go stale too.
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }),
  })
}

export function useSetThreshold() {
  const qc = useQueryClient()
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
        queryKey: ["attendance", vars.subjectId],
      }),
  })
}

/**
 * Carry attendance over from before the student started using Vespor. The
 * two counts are added to everything derived from real records, so the whole
 * attendance tree goes stale on a change — not just this subject.
 */
export function useSetCarriedAttendance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      subjectId: string
      manualAttendedAdjust: number
      manualTotalAdjust: number
    }) => {
      const res = await fetch("/api/attendance/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error ?? "Failed to save")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["attendance"] }),
  })
}
