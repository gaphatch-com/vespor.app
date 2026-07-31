"use client"

import { Users } from "lucide-react"
import { Panel } from "@/components/control/panel"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { CreateGroupForm } from "@/components/forum/create-group-form"
import { GroupRow } from "@/components/forum/group-row"
import { useStudyGroups } from "@/hooks/use-study-groups"

export function GroupsTab() {
  const { data: groups, isPending, isError, degraded, refetch } = useStudyGroups()

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Start a group" bodyClassName="p-4">
        <CreateGroupForm />
      </Panel>

      <Panel title="Your campus's groups" bodyClassName="p-2 pt-3">
        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !groups?.length ? (
          <EmptyState
            icon={Users}
            title="No groups yet"
            description="Start one for an upcoming exam or a tough subject."
          />
        ) : (
          <ul>
            {groups.map((g) => (
              <li key={g.id}>
                <GroupRow group={g} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
