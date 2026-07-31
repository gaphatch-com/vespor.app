"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export type WhatsAppStatus = {
  account: { phone: string; verified: boolean } | null
}

async function fetchStatus() {
  return fetchDegradable<WhatsAppStatus>("/api/whatsapp/link", {
    account: null,
  })
}

export function useWhatsApp() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["whatsapp", user?.id],
    queryFn: fetchStatus,
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useLinkWhatsApp() {
  return useMutation({
    mutationFn: async (phone: string) => {
      const res = await fetch("/api/whatsapp/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        code?: string
        phone?: string
        error?: string
      }
      if (!res.ok) throw new Error(data.error || "Could not start linking")
      return data
    },
  })
}

export function useUnlinkWhatsApp() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/whatsapp/link", { method: "DELETE" })
      if (!res.ok) throw new Error("Could not unlink")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["whatsapp", user?.id] }),
  })
}
