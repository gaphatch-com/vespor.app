"use client"

import { useQuery } from "@tanstack/react-query"
import { useUser as useClerkUser } from "@clerk/nextjs"
import type { Subscription, User } from "@/types"
import { fetchDegradable } from "@/lib/degraded"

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

// 401/404/503 → `{data: null, degraded: true}`. A signed-out visitor is NOT an
// error: `data === null` is the normal signed-out read, and only shell-level
// gates may interpret `degraded` (never render ErrorCard off it).
async function fetchCurrentUser() {
  return fetchDegradable<CurrentUser | null>("/api/user/me", null)
}

// Current signed-in user's DB record. Returns null when signed out / not yet synced.
export function useUser() {
  const { user: clerkUser } = useClerkUser()

  const query = useQuery({
    queryKey: ["user", "me", clerkUser?.id],
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60 * 1000,
  })

  return {
    ...query,
    data: query.data?.data,
    degraded: query.data?.degraded ?? false,
  }
}
