"use client"

import { useState } from "react"
import { MessageSquare } from "lucide-react"
import { Panel } from "@/components/control/panel"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { AskQuestionForm } from "@/components/forum/ask-question-form"
import { PostRow } from "@/components/forum/post-row"
import { PostSheet } from "@/components/forum/post-sheet"
import { useForumPosts } from "@/hooks/use-forum"

export function QaTab() {
  const { data: posts, isPending, isError, degraded, refetch } = useForumPosts()
  const [openPostId, setOpenPostId] = useState<string | null>(null)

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
          <ul>
            {posts.map((p) => (
              <li key={p.id}>
                <PostRow post={p} onOpen={() => setOpenPostId(p.id)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <PostSheet postId={openPostId} onClose={() => setOpenPostId(null)} />
    </div>
  )
}
