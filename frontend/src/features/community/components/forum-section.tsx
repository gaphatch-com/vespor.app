"use client"

import { useRouter } from "next/navigation"
import { MessageSquare } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { timeAgo } from "@/features/forum/components/time-ago"
import { useForumPosts } from "@/features/forum/hooks/use-forum"

export function ForumSection() {
  const router = useRouter()
  const { data: posts, isPending, isError, degraded, refetch } = useForumPosts()

  const recent = (posts ?? []).slice(0, 3)

  return (
    <HubSection
      title="Forum"
      href="/forum"
      linkLabel="All questions"
      headerRight={
        posts && posts.length > 0 ? (
          <span className="readout text-xs tabular-nums text-muted-foreground">
            {posts.length}
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : recent.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No questions yet"
          description="Ask the first one — classmates on your campus will see it."
          action={{
            label: "Ask a question",
            onClick: () => router.push("/forum"),
          }}
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {recent.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-lg px-3 py-2"
            >
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                {p.title}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {timeAgo(p.createdAt)}
              </span>
              <span className="readout shrink-0 text-xs tabular-nums text-muted-foreground">
                {p.replyCount}
              </span>
            </li>
          ))}
        </ul>
      )}
    </HubSection>
  )
}
