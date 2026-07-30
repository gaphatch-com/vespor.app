"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export type NoteSummary = {
  id: string
  subjectId: string | null
  title: string
  pinned: boolean
  tags: string[]
  updatedAt: string
}

export type Note = NoteSummary & {
  content: unknown
  createdAt: string
}

async function fetchNotes() {
  return fetchDegradable<NoteSummary[]>("/api/notes", [])
}

export function useNotes() {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["notes", user?.id],
    queryFn: fetchNotes,
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

async function fetchNote(id: string) {
  return fetchDegradable<Note | null>(`/api/notes/${id}`, null)
}

export function useNote(id: string) {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["note", user?.id, id],
    queryFn: () => fetchNote(id),
    staleTime: 10 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateNote() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (
      input: { title?: string; subjectId?: string | null } = {}
    ) => {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to create note")
      return res.json() as Promise<Note>
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["notes", user?.id] }),
  })
}

export function useUpdateNote() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: {
      id: string
      title?: string
      content?: unknown
      pinned?: boolean
      tags?: string[]
      subjectId?: string | null
    }) => {
      const res = await fetch(`/api/notes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to save note")
      return res.json()
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["notes", user?.id] })
      qc.invalidateQueries({ queryKey: ["note", user?.id, vars.id] })
    },
  })
}

export function useDeleteNote() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete note")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["notes", user?.id] }),
  })
}
