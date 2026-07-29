"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { DEFAULT_LAYOUT, type LayoutEntry } from "@/lib/dashboard-widgets"

async function fetchLayout(): Promise<LayoutEntry[]> {
  const res = await fetch("/api/dashboard-layout")
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return DEFAULT_LAYOUT
  }
  if (!res.ok) throw new Error("Failed to load dashboard layout")
  return res.json()
}

export function useDashboardLayout() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["dashboard-layout", user?.id],
    queryFn: fetchLayout,
    staleTime: 60 * 1000,
  })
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
