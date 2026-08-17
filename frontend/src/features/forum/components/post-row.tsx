"use client"

import { MessageSquare } from "lucide-react"
import { timeAgo } from "@/features/forum/components/time-ago"
import type { ForumPostSummary } from "@/features/forum/hooks/use-forum"

export function PostRow({
  post,
  onOpen,
}: {
  post: ForumPostSummary
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex w-10 shrink-0 flex-col items-center">
        <span className="readout text-sm font-semibold tabular-nums text-foreground">
          {post.votes}
        </span>
        <span className="text-[10px] text-muted-foreground">votes</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{post.title}</p>
        <p className="text-xs text-muted-foreground">
          {post.author} · {timeAgo(post.createdAt)}
          {post.subject ? ` · ${post.subject}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
        <MessageSquare className="h-3.5 w-3.5" />
        {post.replyCount}
      </div>
    </button>
  )
}
