"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable, type Degradable } from "@/lib/degraded"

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

async function fetchModules(subjectId: string) {
  return fetchDegradable<Module[]>(`/api/modules?subjectId=${subjectId}`, [])
}

export function useModules(subjectId: string | null) {
  const { user } = useUser()

  const query = useQuery({
    queryKey: ["modules", user?.id, subjectId],
    queryFn: () => fetchModules(subjectId as string),
    enabled: Boolean(subjectId),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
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
      // The cached value is a Degradable envelope — patch `.data` inside it.
      const previous = qc.getQueryData<Degradable<Module[]>>(queryKey)
      if (previous) {
        qc.setQueryData<Degradable<Module[]>>(queryKey, {
          ...previous,
          data: previous.data.map((m) => {
            if (!m.lessons.some((l) => l.id === id)) return m
            const lessons = m.lessons.map((l) =>
              l.id === id ? { ...l, ...input } : l
            )
            const done = lessons.filter((l) => l.completed).length
            return { ...m, lessons, progress: { done, total: lessons.length } }
          }),
        })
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
