"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type ForumPostSummary = {
  id: string
  title: string
  body: string
  votes: number
  createdAt: string
  author: string
  subject: string | null
  replyCount: number
  mine: boolean
}

export type ForumReply = {
  id: string
  body: string
  votes: number
  accepted: boolean
  createdAt: string
  author: string
  mine: boolean
}

export type ForumPostDetail = Omit<ForumPostSummary, "replyCount"> & {
  replies: ForumReply[]
}

async function fetchPosts(subjectId?: string): Promise<ForumPostSummary[]> {
  const qs = subjectId ? `?subjectId=${subjectId}` : ""
  const res = await fetch(`/api/forum${qs}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return []
  if (!res.ok) throw new Error("Failed to load forum posts")
  return res.json()
}

export function useForumPosts(subjectId?: string) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["forum-posts", user?.id, subjectId ?? null],
    queryFn: () => fetchPosts(subjectId),
    staleTime: 30 * 1000,
  })
}

async function fetchPost(id: string): Promise<ForumPostDetail | null> {
  const res = await fetch(`/api/forum/${id}`)
  if (res.status === 401 || res.status === 404 || res.status === 503) return null
  if (!res.ok) throw new Error("Failed to load post")
  return res.json()
}

export function useForumPost(id: string | null) {
  const { user } = useUser()
  return useQuery({
    queryKey: ["forum-post", user?.id, id],
    queryFn: () => fetchPost(id as string),
    enabled: Boolean(id),
    staleTime: 15 * 1000,
  })
}

export function useCreatePost() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      title: string
      body: string
      subjectId?: string
    }) => {
      const res = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to post question")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["forum-posts", user?.id] }),
  })
}

export function useCreateReply(postId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (body: string) => {
      const res = await fetch(`/api/forum/${postId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      })
      if (!res.ok) throw new Error("Failed to post reply")
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["forum-post", user?.id, postId] })
      qc.invalidateQueries({ queryKey: ["forum-posts", user?.id] })
    },
  })
}

export function useVotePost(postId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (direction: "up" | "down") => {
      const res = await fetch(`/api/forum/${postId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direction }),
      })
      if (!res.ok) throw new Error("Failed to vote")
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["forum-post", user?.id, postId] })
      qc.invalidateQueries({ queryKey: ["forum-posts", user?.id] })
    },
  })
}

export function useDeletePost() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/forum/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete post")
      return res.json()
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["forum-posts", user?.id] }),
  })
}
