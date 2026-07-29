"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type NoteShare = {
  id: string
  createdAt: string
  recipientName: string | null
  recipientEmail: string | null
  groupName: string | null
}

async function fetchShares(noteId: string): Promise<NoteShare[]> {
  const res = await fetch(`/api/notes/${noteId}/share`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load shares")
  return res.json()
}

export function useNoteShares(noteId: string | null) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["note-shares", user?.id, noteId],
    queryFn: () => fetchShares(noteId as string),
    enabled: Boolean(noteId),
    staleTime: 15 * 1000,
  })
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
