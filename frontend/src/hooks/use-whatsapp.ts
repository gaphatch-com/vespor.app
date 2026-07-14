"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type WhatsAppStatus = {
  account: { phone: string; verified: boolean } | null
}

async function fetchStatus(): Promise<WhatsAppStatus> {
  const res = await fetch("/api/whatsapp/link")
  if (!res.ok) return { account: null }
  return res.json()
}

export function useWhatsApp() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["whatsapp", user?.id],
    queryFn: fetchStatus,
    staleTime: 30 * 1000,
  })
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
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["whatsapp", user?.id] }),
  })
}
