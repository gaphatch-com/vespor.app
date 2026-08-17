"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchDegradable } from "@/lib/degraded"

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

async function fetchTasks() {
  return fetchDegradable<Task[]>("/api/tasks", [])
}

export function useTasks() {

  const query = useQuery({
    queryKey: ["tasks"],
    queryFn: fetchTasks,
    staleTime: 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreateTask() {
  const qc = useQueryClient()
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete task")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  })
}
