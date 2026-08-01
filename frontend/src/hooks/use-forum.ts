"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { fetchDegradable } from "@/lib/degraded"

export type PostKind = "QUESTION" | "SHOWCASE"

export type PostTopic = { slug: string; name: string }

export type ForumPostSummary = {
  id: string
  title: string
  body: string
  votes: number
  kind: PostKind
  tagline: string | null
  url: string | null
  createdAt: string
  author: string
  subject: string | null
  topics: PostTopic[]
  /** This caller's vote: 1, -1, or 0. Never anyone else's. */
  myVote: number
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

async function fetchPosts(opts: {
  subjectId?: string
  kind?: PostKind
  topic?: string
}) {
  const qs = new URLSearchParams()
  if (opts.subjectId) qs.set("subjectId", opts.subjectId)
  if (opts.kind) qs.set("kind", opts.kind)
  if (opts.topic) qs.set("topic", opts.topic)
  const suffix = qs.toString() ? `?${qs}` : ""
  return fetchDegradable<ForumPostSummary[]>(`/api/forum${suffix}`, [])
}

export function useForumPosts(
  subjectId?: string,
  kind: PostKind = "QUESTION",
  topic?: string
) {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["forum-posts", user?.id, subjectId ?? null, kind, topic ?? null],
    queryFn: () => fetchPosts({ subjectId, kind, topic }),
    staleTime: 30 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

/** The showcase board — same table, ranked instead of chronological. */
export function useShowcase(topic?: string) {
  return useForumPosts(undefined, "SHOWCASE", topic)
}

async function fetchPost(id: string) {
  return fetchDegradable<ForumPostDetail | null>(`/api/forum/${id}`, null)
}

export function useForumPost(id: string | null) {
  const { user } = useUser()
  const query = useQuery({
    queryKey: ["forum-post", user?.id, id],
    queryFn: () => fetchPost(id as string),
    enabled: Boolean(id),
    staleTime: 15 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}

export function useCreatePost() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (input: {
      title: string
      body: string
      subjectId?: string
      kind?: PostKind
      tagline?: string
      url?: string
      topics?: string[]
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
      return res.json() as Promise<{ votes: number; myVote: number }>
    },

    // Optimistic, because a vote that waits for a round trip reads as a dead
    // button and gets clicked again. The server is still the authority — the
    // ledger's unique constraint means a double click cannot double-count.
    onMutate: async (direction) => {
      await qc.cancelQueries({ queryKey: ["forum-posts", user?.id] })
      const previous = qc.getQueriesData({ queryKey: ["forum-posts", user?.id] })

      const value = direction === "up" ? 1 : -1
      qc.setQueriesData(
        { queryKey: ["forum-posts", user?.id] },
        (old: { data?: ForumPostSummary[]; degraded?: boolean } | undefined) => {
          if (!old?.data) return old
          return {
            ...old,
            data: old.data.map((p) => {
              if (p.id !== postId) return p
              // Mirror the server's toggle/flip arithmetic exactly, or the
              // number jumps when the refetch lands.
              const wasSame = p.myVote === value
              const delta = wasSame ? -value : p.myVote === 0 ? value : value * 2
              return {
                ...p,
                votes: p.votes + delta,
                myVote: wasSame ? 0 : value,
              }
            }),
          }
        }
      )
      return { previous }
    },

    onError: (_err, _direction, ctx) => {
      // Put every touched cache entry back exactly as it was.
      ctx?.previous?.forEach(([key, data]) => qc.setQueryData(key, data))
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["forum-post", user?.id, postId] })
      qc.invalidateQueries({ queryKey: ["forum-posts", user?.id] })
    },
  })
}

export function useReportContent() {
  return useMutation({
    mutationFn: async (input: {
      postId?: string
      replyId?: string
      fileId?: string
      reason: "SPAM" | "HARASSMENT" | "COPYRIGHT" | "OFF_TOPIC" | "OTHER"
      detail?: string
    }) => {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error("Failed to report")
      return res.json()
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
