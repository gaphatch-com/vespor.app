"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type Subject = {
  id: string
  name: string
  code: string | null
  creditHours: number | null
  color: string | null
  masteryScore: number
  createdAt: string
  updatedAt: string
}

export type SubjectInput = {
  name: string
  code?: string | null
  color?: string | null
  creditHours?: number | null
}

async function fetchSubjects(): Promise<Subject[]> {
  const res = await fetch("/api/subjects")
  // Signed out / not synced / not configured → empty list (graceful before keys land).
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load subjects")
  return res.json()
}

export function useSubjects() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["subjects", user?.id],
    queryFn: fetchSubjects,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useCreateSubject() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: SubjectInput) => {
      const res = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to create subject")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["subjects", user?.id] }),
  })
}

export function useUpdateSubject() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({ id, ...input }: SubjectInput & { id: string }) => {
      const res = await fetch(`/api/subjects/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update subject")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["subjects", user?.id] }),
  })
}

export function useDeleteSubject() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/subjects/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete subject")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["subjects", user?.id] }),
  })
}
