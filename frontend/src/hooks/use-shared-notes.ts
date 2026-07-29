"use client"

import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type SharedNoteSummary = {
  noteId: string
  title: string
  tags: string[]
  updatedAt: string
  ownerName: string
  sharedVia: string
}

export type SharedNoteDetail = {
  id: string
  title: string
  content: unknown
  tags: string[]
  updatedAt: string
  ownerName: string
}

async function fetchSharedNotes(): Promise<SharedNoteSummary[]> {
  const res = await fetch("/api/shared-notes")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load shared notes")
  return res.json()
}

export function useSharedNotes() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["shared-notes", user?.id],
    queryFn: fetchSharedNotes,
    staleTime: 30 * 1000,
  })
}

async function fetchSharedNote(id: string): Promise<SharedNoteDetail | null> {
  const res = await fetch(`/api/shared-notes/${id}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error("Failed to load note")
  return res.json()
}

export function useSharedNote(id: string) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["shared-note", user?.id, id],
    queryFn: () => fetchSharedNote(id),
    staleTime: 15 * 1000,
  })
}
