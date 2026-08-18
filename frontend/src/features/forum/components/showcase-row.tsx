"use client"

import { ExternalLink, MessageSquare } from "lucide-react"
import { VoteButton } from "@/features/forum/components/vote-button"
import { ReportButton } from "@/features/forum/components/report-button"
import { timeAgo } from "@/features/forum/components/time-ago"
import type { ForumPostSummary } from "@/features/forum/hooks/use-forum"

/**
 * One entry on the board. A <div> rather than a <button>, because it contains
 * its own interactive children (vote, external link, report) and nesting
 * buttons is invalid HTML — the title is the thing that opens the thread.
 */
export function ShowcaseRow({
  post,
  onOpen,
}: {
  post: ForumPostSummary
  onOpen: () => void
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg px-3 py-3 transition hover:bg-muted/60">
      <VoteButton postId={post.id} votes={post.votes} myVote={post.myVote} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="min-w-0 truncate text-left font-medium text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {post.title}
          </button>
          {post.url ? (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`Open ${post.title} in a new tab`}
              className="shrink-0 text-muted-foreground hover:text-primary"
            >
              <ExternalLink aria-hidden className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>

        {post.tagline ? (
          <p className="truncate text-sm text-muted-foreground">
            {post.tagline}
          </p>
        ) : null}

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>
            {post.author} · {timeAgo(post.createdAt)}
          </span>
          {post.topics.map((t) => (
            <span
              key={t.slug}
              className="rounded-full border border-border px-1.5 py-0.5 text-[10px]"
            >
              {t.name}
            </span>
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <MessageSquare aria-hidden className="h-3.5 w-3.5" />
          {post.replyCount}
        </span>
        {/* Reporting your own post is meaningless; authors delete instead. */}
        {post.mine ? null : <ReportButton postId={post.id} />}
      </div>
    </div>
  )
}
