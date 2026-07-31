"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { DEFAULT_LAYOUT, type LayoutEntry } from "@/lib/dashboard-widgets"
import { fetchDegradable } from "@/lib/degraded"

async function fetchLayout() {
  return fetchDegradable<LayoutEntry[]>("/api/dashboard-layout", DEFAULT_LAYOUT)
}

export function useDashboardLayout() {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["dashboard-layout", user?.id],
    queryFn: fetchLayout,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useSaveDashboardLayout() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (widgets: LayoutEntry[]) => {
      const res = await fetch("/api/dashboard-layout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgets }),
      })
      if (!res.ok) throw new Error("Failed to save layout")
      return res.json() as Promise<LayoutEntry[]>
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["dashboard-layout", user?.id] }),
  })
}
