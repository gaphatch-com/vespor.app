"use client"

import { useState } from "react"
import { Rocket } from "lucide-react"
import { Panel } from "@/components/control/panel"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { ShareProjectForm } from "@/features/forum/components/share-project-form"
import { ShowcaseRow } from "@/features/forum/components/showcase-row"
import { PostSheet } from "@/features/forum/components/post-sheet"
import { useShowcase } from "@/features/forum/hooks/use-forum"

export function ShowcaseTab() {
  const [topic, setTopic] = useState<string | undefined>(undefined)
  const { data: posts, isPending, isError, degraded, refetch } =
    useShowcase(topic)
  const [openPostId, setOpenPostId] = useState<string | null>(null)

  // Topics come off the posts already loaded rather than a second request —
  // the filter only needs to offer what is actually on the board.
  const topics = Array.from(
    new Map(
      (posts ?? []).flatMap((p) => p.topics.map((t) => [t.slug, t] as const))
    ).values()
  )

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Share something you made" bodyClassName="p-4">
        <ShareProjectForm />
      </Panel>

      <Panel title="On the board" bodyClassName="p-2 pt-3">
        {topics.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 px-3 pb-2">
            <button
              type="button"
              onClick={() => setTopic(undefined)}
              aria-pressed={topic === undefined}
              className={`rounded-full border px-2 py-0.5 text-xs transition ${
                topic === undefined
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              All
            </button>
            {topics.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => setTopic(t.slug)}
                aria-pressed={topic === t.slug}
                className={`rounded-full border px-2 py-0.5 text-xs transition ${
                  topic === t.slug
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        ) : null}

        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          // An empty board and a broken board look identical otherwise.
          <ErrorCard onRetry={() => void refetch()} />
        ) : !posts?.length ? (
          <EmptyState
            icon={Rocket}
            title="Nothing on the board yet"
            description="Share a project, a tool, or notes you made — your campus sees it first."
          />
        ) : (
          <ul>
            {posts.map((p) => (
              <li key={p.id}>
                <ShowcaseRow post={p} onOpen={() => setOpenPostId(p.id)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <PostSheet postId={openPostId} onClose={() => setOpenPostId(null)} />
    </div>
  )
}
