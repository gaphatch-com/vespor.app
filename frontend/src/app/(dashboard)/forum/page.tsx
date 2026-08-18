"use client"

import { PageHeader } from "@/components/layout/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GroupsTab } from "@/features/forum/components/groups-tab"
import { QaTab } from "@/features/forum/components/qa-tab"
import { ShowcaseTab } from "@/features/forum/components/showcase-tab"
import { useForumPosts, useShowcase } from "@/features/forum/hooks/use-forum"
import { useStudyGroups } from "@/features/forum/hooks/use-study-groups"

export default function ForumPage() {
  // Read-only summaries for the tab labels — the same query keys QaTab,
  // ShowcaseTab and GroupsTab mount, so these are cache hits, not extra fetches.
  const { data: posts } = useForumPosts()
  const { data: showcase } = useShowcase()
  const { data: groups } = useStudyGroups()
  const unanswered = (posts ?? []).filter((p) => p.replyCount === 0).length

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Campus · Forum"
        title="Ask"
        accent="anything"
        subtitle="Ask questions, share what you made, and chat inside a study group."
      />

      <Tabs defaultValue="qa">
        <TabsList>
          <TabsTrigger value="qa">
            Q&amp;A
            {unanswered > 0 ? (
              <span className="readout rounded-full bg-caution/15 px-1.5 text-[10px] font-semibold tabular-nums text-caution">
                {unanswered}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="showcase">
            Board
            {showcase?.length ? (
              <span className="readout text-[10px] tabular-nums text-muted-foreground">
                {showcase.length}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="groups">
            Study groups
            {groups?.length ? (
              <span className="readout text-[10px] tabular-nums text-muted-foreground">
                {groups.length}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="qa" className="mt-4">
          <QaTab />
        </TabsContent>
        <TabsContent value="showcase" className="mt-4">
          <ShowcaseTab />
        </TabsContent>
        <TabsContent value="groups" className="mt-4">
          <GroupsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
