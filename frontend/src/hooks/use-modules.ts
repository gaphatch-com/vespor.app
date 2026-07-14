"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type Lesson = {
  id: string
  title: string
  completed: boolean
  order: number
}

export type ModuleProgress = { done: number; total: number }

export type Module = {
  id: string
  title: string
  order: number
  lessons: Lesson[]
  progress?: ModuleProgress
}

async function fetchModules(subjectId: string): Promise<Module[]> {
  const res = await fetch(`/api/modules?subjectId=${subjectId}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load modules")
  return res.json()
}

export function useModules(subjectId: string | null) {
  const { user } = useUser()

  return useQuery({
    queryKey: ["modules", user?.id, subjectId],
    queryFn: () => fetchModules(subjectId as string),
    enabled: Boolean(subjectId),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })
}

export function useCreateModule(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (title: string) => {
      const res = await fetch("/api/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, title }),
      })
      if (!res.ok) throw new Error("Failed to add module")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["modules", user?.id, subjectId] }),
  })
}

export function useUpdateModule(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: {
      id: string
      title?: string
      order?: number
    }) => {
      const res = await fetch(`/api/modules/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update module")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["modules", user?.id, subjectId] }),
  })
}

export function useDeleteModule(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/modules/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete module")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["modules", user?.id, subjectId] }),
  })
}

export function useCreateLesson(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      moduleId,
      title,
    }: {
      moduleId: string
      title: string
    }) => {
      const res = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId, title }),
      })
      if (!res.ok) throw new Error("Failed to add lesson")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["modules", user?.id, subjectId] }),
  })
}

export function useUpdateLesson(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  const queryKey = ["modules", user?.id, subjectId]

  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: {
      id: string
      title?: string
      completed?: boolean
      order?: number
    }) => {
      const res = await fetch(`/api/lessons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update lesson")
      return res.json()
    },
    // Optimistic — a lesson checkbox toggle should feel instant, then settle
    // against the server (and roll back on failure).
    onMutate: async ({ id, ...input }) => {
      await qc.cancelQueries({ queryKey })
      const previous = qc.getQueryData<Module[]>(queryKey)
      if (previous) {
        qc.setQueryData<Module[]>(
          queryKey,
          previous.map((m) => {
            if (!m.lessons.some((l) => l.id === id)) return m
            const lessons = m.lessons.map((l) =>
              l.id === id ? { ...l, ...input } : l
            )
            const done = lessons.filter((l) => l.completed).length
            return { ...m, lessons, progress: { done, total: lessons.length } }
          })
        )
      }
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(queryKey, context.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey }),
  })
}

export function useDeleteLesson(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/lessons/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete lesson")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["modules", user?.id, subjectId] }),
  })
}
