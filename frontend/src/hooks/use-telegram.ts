"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type TelegramStatus = {
  account: { verified: boolean; chatId: string | null } | null
  botUsername: string | null
}

export type TelegramLinkResult = {
  code?: string
  deepLink?: string | null
  botUsername?: string | null
  error?: string
}

async function fetchStatus(): Promise<TelegramStatus> {
  const res = await fetch("/api/telegram/link")
  if (!res.ok) return { account: null, botUsername: null }
  return res.json()
}

export function useTelegram() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["telegram", user?.id],
    queryFn: fetchStatus,
    staleTime: 30 * 1000,
  })
}

export function useLinkTelegram() {
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/telegram/link", { method: "POST" })
      const data = (await res.json().catch(() => ({}))) as TelegramLinkResult
      if (!res.ok) throw new Error(data.error || "Could not start linking")
      return data
    },
  })
}

export function useUnlinkTelegram() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/telegram/link", { method: "DELETE" })
      if (!res.ok) throw new Error("Could not unlink")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["telegram", user?.id] }),
  })
}
