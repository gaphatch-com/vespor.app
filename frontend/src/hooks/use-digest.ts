"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { Digest } from "@/lib/digest"

export type NotificationPrefs = {
  digestEnabled: boolean
  digestTime: string
  emailEnabled: boolean
  pushEnabled: boolean
  attendanceAlerts: boolean
  taskReminders: boolean
  reminderLeadMinutes: number
  lastSentOn: string | null
}

async function fetchDigest(): Promise<Digest | null> {
  const res = await fetch("/api/digest")
  if (res.status === 401 || res.status === 404 || res.status === 503)
    return null
  if (!res.ok) throw new Error("Failed to load your briefing")
  return res.json()
}

async function fetchPrefs(): Promise<NotificationPrefs | null> {
  const res = await fetch("/api/notification-prefs")
  if (res.status === 401 || res.status === 404 || res.status === 503)
    return null
  if (!res.ok) throw new Error("Failed to load preferences")
  return res.json()
}

export function useDigest() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["digest", user?.id],
    queryFn: fetchDigest,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useNotificationPrefs() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["notification-prefs", user?.id],
    queryFn: fetchPrefs,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })
}

export function useUpdateNotificationPrefs() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (
      input: Partial<NotificationPrefs> & { timezone?: string }
    ) => {
      const res = await fetch("/api/notification-prefs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Could not save")
      return json as NotificationPrefs
    },
    onSuccess: (data) => {
      qc.setQueryData(["notification-prefs", user?.id], data)
      // The briefing itself does not change, but its "next at" line does.
      qc.invalidateQueries({ queryKey: ["digest", user?.id] })
    },
  })
}
