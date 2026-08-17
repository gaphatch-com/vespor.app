"use client"

import { useState } from "react"
import { MessageSquare } from "lucide-react"
import { Panel } from "@/components/control/panel"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { AskQuestionForm } from "@/features/forum/components/ask-question-form"
import { PostRow } from "@/features/forum/components/post-row"
import { PostSheet } from "@/features/forum/components/post-sheet"
import { useForumPosts } from "@/features/forum/hooks/use-forum"

export function QaTab() {
  const { data: posts, isPending, isError, degraded, refetch } = useForumPosts()
  const [openPostId, setOpenPostId] = useState<string | null>(null)

  // The list read as flat — nothing distinguished a question nobody has
  // touched from one already answered. Unanswered first, always labelled.
  const unanswered = (posts ?? []).filter((p) => p.replyCount === 0)
  const answered = (posts ?? []).filter((p) => p.replyCount > 0)

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Ask something" bodyClassName="p-4">
        <AskQuestionForm />
      </Panel>

      <Panel title="Recent questions" bodyClassName="p-2 pt-3">
        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          // "No questions yet" on a failed fetch reads as an empty campus.
          <ErrorCard onRetry={() => void refetch()} />
        ) : !posts?.length ? (
          <EmptyState
            icon={MessageSquare}
            title="No questions yet"
            description="Ask the first one — classmates on your campus will see it."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {unanswered.length > 0 ? (
              <div>
                <p className="label-mono px-3 pb-1 text-[11px] uppercase tracking-[0.14em] text-caution">
                  Needs an answer · {unanswered.length}
                </p>
                <ul>
                  {unanswered.map((p) => (
                    <li key={p.id}>
                      <PostRow post={p} onOpen={() => setOpenPostId(p.id)} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {answered.length > 0 ? (
              <div>
                {unanswered.length > 0 ? (
                  <p className="label-mono px-3 pb-1 pt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Answered
                  </p>
                ) : null}
                <ul>
                  {answered.map((p) => (
                    <li key={p.id}>
                      <PostRow post={p} onOpen={() => setOpenPostId(p.id)} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Panel>

      <PostSheet postId={openPostId} onClose={() => setOpenPostId(null)} />
    </div>
  )
}
