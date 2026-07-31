"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable, type Degradable } from "@/lib/degraded"

export type StudyDay = {
  date: string // "YYYY-MM-DD"
  minutes: number
}

// Raw row from the API — an ISO timestamp per session, bucketed client-side.
type RawSession = {
  date: string
  minutes: number
}

export type StudySessionInput = {
  minutes: number
  subjectId?: string | null
}

async function fetchStudySessions(): Promise<Degradable<StudyDay[]>> {
  const { data: rows, degraded } = await fetchDegradable<RawSession[]>(
    "/api/study-sessions",
    []
  )

  // Bucket by the viewer's LOCAL calendar day so the heatmap and "logged
  // today" match the user's clock (the API returns raw UTC timestamps).
  const byDay = new Map<string, number>()
  for (const row of rows) {
    const key = dateKey(new Date(row.date))
    byDay.set(key, (byDay.get(key) ?? 0) + row.minutes)
  }
  const data = Array.from(byDay.entries())
    .map(([date, minutes]) => ({ date, minutes }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { data, degraded }
}

export function useStudySessions() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["study-sessions", user?.id],
    queryFn: fetchStudySessions,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useLogStudySession() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: StudySessionInput) => {
      const res = await fetch("/api/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to log study session")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["study-sessions", user?.id] }),
  })
}

/** Local YYYY-MM-DD for any date. The client buckets in local time so days
 * line up with the user's clock rather than the server's UTC. */
export function dateKey(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function todayKey() {
  return dateKey(new Date())
}

export function getTodayMinutes(days: StudyDay[] | undefined) {
  if (!days) return 0
  const key = todayKey()
  return days.find((d) => d.date === key)?.minutes ?? 0
}
