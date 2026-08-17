"use client"

import { ChevronUp } from "lucide-react"
import { useVotePost } from "@/features/forum/hooks/use-forum"
import { cn } from "@/lib/utils"

/**
 * The board's upvote control. Product Hunt's affordance: one big arrow with the
 * count under it, filled once you've voted, and clicking again withdraws.
 *
 * Deliberately not a <button> inside the row's <button> — nested interactive
 * elements are invalid HTML and the inner click never reliably wins. Rows that
 * use this must render as a <div> with their own link/button for opening.
 */
export function VoteButton({
  postId,
  votes,
  myVote,
}: {
  postId: string
  votes: number
  myVote: number
}) {
  const vote = useVotePost(postId)
  const active = myVote > 0

  return (
    <button
      type="button"
      onClick={() => vote.mutate("up")}
      aria-pressed={active}
      aria-label={active ? "Remove your upvote" : "Upvote"}
      className={cn(
        "flex h-14 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border transition",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "border-primary/60 bg-primary/10 text-primary"
          : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      <ChevronUp
        aria-hidden
        className={cn("h-4 w-4", active && "text-primary")}
      />
      <span className="readout text-sm font-semibold tabular-nums">
        {votes}
      </span>
    </button>
  )
}
