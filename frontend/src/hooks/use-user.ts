"use client"

import { useQuery } from "@tanstack/react-query"
import { useUser as useClerkUser } from "@clerk/nextjs"
import type { Subscription, User } from "@/types"

export type CurrentUser = User & {
  studentProfile: {
    id: string
    userId: string
    universityId: string | null
    branch: string | null
    stream: "ENGINEERING" | "MEDICAL" | "COMMERCE" | "OTHER" | null
    year: number | null
    batch: string | null
  } | null
  subscription: Subscription | null
}

async function fetchCurrentUser(): Promise<CurrentUser | null> {
  const res = await fetch("/api/user/me")
  if (res.status === 401 || res.status === 404 || res.status === 503) {
    return null
  }
  if (!res.ok) {
    throw new Error("Failed to load user")
  }
  return res.json()
}

// Current signed-in user's DB record. Returns null when signed out / not yet synced.
export function useUser() {
  const { user: clerkUser } = useClerkUser()

  return useQuery({
    queryKey: ["user", "me", clerkUser?.id],
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60 * 1000,
  })
}
