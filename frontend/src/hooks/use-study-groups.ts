"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type StudyGroup = {
  id: string
  name: string
  description: string | null
  memberCount: number
  subject: string | null
  createdAt: string
  isMember: boolean
  myRole: "OWNER" | "ADMIN" | "MEMBER" | null
}

export type GroupMessage = {
  id: string
  body: string
  createdAt: string
  author: string
  mine: boolean
}

async function fetchGroups(): Promise<StudyGroup[]> {
  const res = await fetch("/api/study-groups")
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load study groups")
  return res.json()
}

export function useStudyGroups() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["study-groups", user?.id],
    queryFn: fetchGroups,
    staleTime: 30 * 1000,
  })
}

export function useCreateGroup() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      name: string
      description?: string
      subjectId?: string
    }) => {
      const res = await fetch("/api/study-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to create group")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["study-groups", user?.id] }),
  })
}

export function useJoinGroup() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/study-groups/${id}/join`, {
        method: "POST",
      })
      if (!res.ok) throw new Error("Failed to join group")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["study-groups", user?.id] }),
  })
}

export function useLeaveGroup() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/study-groups/${id}/join`, {
        method: "DELETE",
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to leave group")
      }
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["study-groups", user?.id] }),
  })
}

export function useDeleteGroup() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/study-groups/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete group")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["study-groups", user?.id] }),
  })
}

async function fetchMessages(groupId: string): Promise<GroupMessage[]> {
  const res = await fetch(`/api/study-groups/${groupId}/messages`)
  if (res.status === 401 || res.status === 403 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load messages")
  return res.json()
}

// Polling-based chat, no websockets — see the route's own comment for why.
const POLL_MS = 4000

export function useGroupMessages(groupId: string | null) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["group-messages", user?.id, groupId],
    queryFn: () => fetchMessages(groupId as string),
    enabled: Boolean(groupId),
    refetchInterval: POLL_MS,
    staleTime: 0,
  })
}

export function useSendGroupMessage(groupId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (body: string) => {
      const res = await fetch(`/api/study-groups/${groupId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      })
      if (!res.ok) throw new Error("Failed to send message")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["group-messages", user?.id, groupId] }),
  })
}
