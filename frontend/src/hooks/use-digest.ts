"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import type { Digest } from "@/lib/digest"
import { fetchDegradable } from "@/lib/degraded"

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

async function fetchDigest() {
  return fetchDegradable<Digest | null>("/api/digest", null)
}

async function fetchPrefs() {
  return fetchDegradable<NotificationPrefs | null>(
    "/api/notification-prefs",
    null
  )
}

export function useDigest() {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["digest", user?.id],
    queryFn: fetchDigest,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useNotificationPrefs() {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["notification-prefs", user?.id],
    queryFn: fetchPrefs,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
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
      // The read hook caches a Degradable envelope, so a direct cache write
      // has to be wrapped in one — a bare payload here would read as undefined.
      qc.setQueryData(["notification-prefs", user?.id], {
        data,
        degraded: false,
      })
      // The briefing itself does not change, but its "next at" line does.
      qc.invalidateQueries({ queryKey: ["digest", user?.id] })
    },
  })
}
