"use client"

import { useMemo, useState } from "react"
import { UserPlus, X } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { StreakRow } from "@/features/community/components/streak-row"
import { useUser } from "@/hooks/use-user"
import {
  useFriends,
  useSendFriendRequest,
  useAcceptFriendRequest,
  useRemoveFriendship,
} from "@/features/friends/hooks/use-friends"
import { rankByStreak, closestRival, type StreakEntrant } from "@/features/friends/streak-compare"

export default function FriendsPage() {
  const { data: me } = useUser()
  const { data, isPending, isError, degraded, refetch } = useFriends()
  const sendRequest = useSendFriendRequest()
  const accept = useAcceptFriendRequest()
  const remove = useRemoveFriendship()
  const [email, setEmail] = useState("")

  const incoming = data?.incomingRequests ?? []
  const outgoing = data?.outgoingRequests ?? []

  // `data?.friends ?? []` built a new array every render, so this memo never
  // actually memoized — the repo's one standing lint warning. Reading `data`
  // inside the callback fixes the dependency instead of silencing the rule.
  const ranked = useMemo(() => {
    if (!me) return []
    const friends = data?.friends ?? []
    const entrants: StreakEntrant[] = [
      { id: me.id, name: "You", streak: me.streak },
      ...friends.map((f) => ({ id: f.id, name: f.name, streak: f.streak })),
    ]
    return rankByStreak(entrants, me.id)
  }, [me, data])

  const rival = useMemo(() => closestRival(ranked), [ranked])
  // Bars are scaled against the longest streak on the board, so the leader's
  // bar is always full and everyone else reads as a fraction of it.
  const topStreak = ranked[0]?.streak ?? 0

  async function onSendRequest() {
    if (!email.trim()) return
    try {
      await sendRequest.mutateAsync(email.trim())
      setEmail("")
      // Deliberately not "sent to <name>": the API answers the same way whether
      // or not that address has an account, so it cannot confirm delivery
      // without also confirming membership.
      toast.success("Request sent — they'll see it if they're on Vespor")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send request")
    }
  }

  async function onAccept(id: string) {
    try {
      await accept.mutateAsync(id)
      toast.success("You're now friends")
    } catch {
      toast.error("Couldn't accept request")
    }
  }

  async function onRemove(id: string) {
    try {
      await remove.mutateAsync(id)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader
        eyebrow="Campus · Streaks"
        title="Streaks,"
        accent="side by side"
        subtitle="See how your daily streak stacks up against your friends."
      />

      <Panel title="Add a friend" bodyClassName="p-4">
        <div className="flex gap-2">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSendRequest()}
            placeholder="their.email@college.edu"
            type="email"
          />
          <Button
            type="button"
            className="pressable shrink-0"
            disabled={sendRequest.isPending || !email.trim()}
            onClick={onSendRequest}
          >
            <UserPlus className="h-4 w-4" />
            Send
          </Button>
        </div>
      </Panel>

      {incoming.length > 0 || outgoing.length > 0 ? (
        <Panel title="Requests" bodyClassName="flex flex-col gap-1 p-2 pt-3">
          {incoming.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted/60"
            >
              <span className="min-w-0 flex-1 truncate text-foreground">
                {r.name} wants to be friends
              </span>
              <Button
                size="sm"
                className="pressable h-7 px-2 text-xs"
                onClick={() => onAccept(r.id)}
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="pressable h-7 px-2 text-xs text-muted-foreground"
                onClick={() => onRemove(r.id)}
              >
                Decline
              </Button>
            </div>
          ))}
          {outgoing.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted/60"
            >
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                Request sent to {r.name}
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="pressable h-7 w-7 p-0 text-muted-foreground"
                onClick={() => onRemove(r.id)}
                aria-label="Cancel request"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </Panel>
      ) : null}

      <Panel
        title="Leaderboard"
        headerRight={
          <span className="readout text-xs text-muted-foreground">
            {ranked.length}
          </span>
        }
        bodyClassName="flex flex-col gap-1 p-2 pt-3"
      >
        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          // "No friends yet" on a failed fetch tells a student their friends
          // left, when in fact the request did.
          <ErrorCard onRetry={() => void refetch()} />
        ) : ranked.length > 1 ? (
          ranked.map((e) => (
            <StreakRow
              key={e.id}
              entrant={e}
              max={topStreak}
              isRival={e.id === rival?.id}
            />
          ))
        ) : (
          <EmptyState
            icon={UserPlus}
            title="No friends yet"
            description="Add a classmate by email to start comparing streaks."
            variant="row"
          />
        )}
      </Panel>
    </div>
  )
}
