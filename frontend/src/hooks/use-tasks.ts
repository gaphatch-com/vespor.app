"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH"

export type Task = {
  id: string
  subjectId: string | null
  title: string
  details: string | null
  dueAt: string | null
  priority: TaskPriority
  completed: boolean
  createdAt: string
  updatedAt: string
}

export type TaskInput = {
  title: string
  details?: string | null
  dueAt?: string | null
  priority?: TaskPriority
  subjectId?: string | null
}

async function fetchTasks(): Promise<Task[]> {
  const res = await fetch("/api/tasks")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load tasks")
  return res.json()
}

export function useTasks() {
  const { user } = useUser()

  return useQuery({
    queryKey: ["tasks", user?.id],
    queryFn: fetchTasks,
    staleTime: 60 * 1000,
  })
}

export function useCreateTask() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: TaskInput) => {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to create task")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", user?.id] }),
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: Partial<TaskInput> & { id: string; completed?: boolean }) => {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to update task")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", user?.id] }),
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete task")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", user?.id] }),
  })
}
