"use client"

import { useRouter } from "next/navigation"
import { Flame, UserPlus } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useFriends } from "@/features/friends/hooks/use-friends"
import { useUser } from "@/hooks/use-user"

export function FriendsSection() {
  const router = useRouter()
  const { data: me } = useUser()
  const { data, isPending, isError, degraded, refetch } = useFriends()

  const top = [...(data?.friends ?? [])]
    .sort((a, b) => b.streak - a.streak)
    .slice(0, 3)

  return (
    <HubSection
      title="Friend streaks"
      href="/friends"
      linkLabel="Leaderboard"
      headerRight={
        me ? (
          <span className="readout flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
            <Flame aria-hidden className="h-3.5 w-3.5 text-warning" />
            {me.streak}
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : top.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No friends yet"
          description="Add a classmate by email and your streaks line up side by side."
          action={{
            label: "Add a friend",
            onClick: () => router.push("/friends"),
          }}
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {top.map((f) => (
            <li
              key={f.id}
              className="flex items-center gap-3 rounded-lg px-3 py-2"
            >
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                {f.name}
              </span>
              <span className="readout flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
                <Flame aria-hidden className="h-3.5 w-3.5 text-warning" />
                {f.streak}
              </span>
            </li>
          ))}
        </ul>
      )}
    </HubSection>
  )
}
