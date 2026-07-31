"use client"

import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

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

async function fetchSharedNotes() {
  return fetchDegradable<SharedNoteSummary[]>("/api/shared-notes", [])
}

export function useSharedNotes() {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["shared-notes", user?.id],
    queryFn: fetchSharedNotes,
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

// 404 here is an answer, not an outage: the note simply is not shared with
// you. So it returns `degraded: false` with null data, and only 401/503 —
// the real "we could not ask" cases — raise the flag.
async function fetchSharedNote(
  id: string
): Promise<{ data: SharedNoteDetail | null; degraded: boolean }> {
  const res = await fetch(`/api/shared-notes/${id}`)
  if (res.status === 404) return { data: null, degraded: false }
  if (res.status === 401 || res.status === 503) {
    return { data: null, degraded: true }
  }
  if (!res.ok) throw new Error("Failed to load note")
  return { data: (await res.json()) as SharedNoteDetail, degraded: false }
}

export function useSharedNote(id: string) {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["shared-note", user?.id, id],
    queryFn: () => fetchSharedNote(id),
    staleTime: 15 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
