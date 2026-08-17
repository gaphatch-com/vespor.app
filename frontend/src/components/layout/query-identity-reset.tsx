"use client"

import { useEffect, useRef } from "react"
import { useUser } from "@clerk/nextjs"
import { useQueryClient } from "@tanstack/react-query"

/**
 * Wipes the React Query cache when the signed-in identity changes.
 *
 * Query keys deliberately do NOT carry the Clerk user id. Putting it in the
 * key looks like cache isolation, but Clerk hydrates asynchronously: the first
 * render keys off `undefined`, the fetch goes out, Clerk resolves, the key
 * changes — and every query on the page refetches. That doubled every request
 * on every cold load.
 *
 * Isolation is handled here instead. Keys stay stable so a load fires each
 * request exactly once; when the identity actually changes (account switch,
 * sign-out) the whole cache is dropped, so no query can outlive the user it
 * was fetched for. Nothing is cleared on the first known id — that is the
 * initial sign-in, not a switch — and nothing is cleared when the previous
 * id was `null` either: that is the pre-hydration (or signed-out) state, and
 * treating null -> user as a switch refired every query on the sign-in
 * landing (walkthrough finding, 2026-08-17). Sign-out (user -> null) still
 * clears, so a later null -> next-user has nothing stale to drop.
 */
export function QueryIdentityReset() {
  const { isLoaded, user } = useUser()
  const queryClient = useQueryClient()
  const seen = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    if (!isLoaded) return
    const id = user?.id ?? null

    if (seen.current === undefined) {
      seen.current = id
      return
    }
    if (seen.current === id || seen.current === null) {
      seen.current = id
      return
    }

    seen.current = id
    queryClient.clear()
  }, [isLoaded, user?.id, queryClient])

  return null
}
