"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchDegradable } from "@/lib/degraded"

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

async function fetchStatus() {
  return fetchDegradable<TelegramStatus>("/api/telegram/link", {
    account: null,
    botUsername: null,
  })
}

export function useTelegram() {

  const query = useQuery({
    queryKey: ["telegram"],
    queryFn: fetchStatus,
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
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
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/telegram/link", { method: "DELETE" })
      if (!res.ok) throw new Error("Could not unlink")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["telegram"] }),
  })
}
