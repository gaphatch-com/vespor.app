"use client"

import { PageHeader } from "@/components/layout/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GroupsTab } from "@/components/forum/groups-tab"
import { QaTab } from "@/components/forum/qa-tab"

export default function ForumPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Campus · Forum"
        title="Ask"
        accent="anything"
        subtitle="Ask questions, share answers, and chat inside a study group."
      />

      <Tabs defaultValue="qa">
        <TabsList>
          <TabsTrigger value="qa">Q&amp;A</TabsTrigger>
          <TabsTrigger value="groups">Study groups</TabsTrigger>
        </TabsList>
        <TabsContent value="qa" className="mt-4">
          <QaTab />
        </TabsContent>
        <TabsContent value="groups" className="mt-4">
          <GroupsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
