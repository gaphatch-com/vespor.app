"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"

export type Friend = {
  friendshipId: string
  id: string
  name: string
  streak: number
}

export type FriendRequest = {
  id: string
  userId: string
  name: string
}

export type FriendsResponse = {
  friends: Friend[]
  incomingRequests: FriendRequest[]
  outgoingRequests: FriendRequest[]
}

const EMPTY: FriendsResponse = { friends: [], incomingRequests: [], outgoingRequests: [] }

async function fetchFriends(): Promise<FriendsResponse> {
  const res = await fetch("/api/friends")
  if (res.status === 401 || res.status === 404 || res.status === 503) return EMPTY
  if (!res.ok) throw new Error("Failed to load friends")
  return res.json()
}

export function useFriends() {
  const { user } = useUser()
  return useQuery({
    queryKey: ["friends", user?.id],
    queryFn: fetchFriends,
    staleTime: 30 * 1000,
  })
}

export function useSendFriendRequest() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Failed to send request")
      }
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friends", user?.id] }),
  })
}

export function useAcceptFriendRequest() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/friends/${id}/accept`, { method: "POST" })
      if (!res.ok) throw new Error("Failed to accept request")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friends", user?.id] }),
  })
}

export function useRemoveFriendship() {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/friends/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to remove")
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friends", user?.id] }),
  })
}
