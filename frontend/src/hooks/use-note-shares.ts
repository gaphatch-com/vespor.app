"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export type NoteShare = {
  id: string
  createdAt: string
  recipientName: string | null
  recipientEmail: string | null
  groupName: string | null
}

async function fetchShares(noteId: string) {
  return fetchDegradable<NoteShare[]>(`/api/notes/${noteId}/share`, [])
}

export function useNoteShares(noteId: string | null) {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["note-shares", user?.id, noteId],
    queryFn: () => fetchShares(noteId as string),
    enabled: Boolean(noteId),
    staleTime: 15 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useShareNote(noteId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: { recipientEmail?: string; groupId?: string }) => {
      const res = await fetch(`/api/notes/${noteId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to share note")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["note-shares", user?.id, noteId] }),
  })
}

export function useRevokeShare(noteId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (shareId: string) => {
      const res = await fetch(`/api/notes/${noteId}/share/${shareId}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to revoke share")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["note-shares", user?.id, noteId] }),
  })
}
