"use client"

import { Users } from "lucide-react"
import { Panel } from "@/components/control/panel"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { CreateGroupForm } from "@/features/forum/components/create-group-form"
import { GroupRow } from "@/features/forum/components/group-row"
import { useStudyGroups } from "@/features/forum/hooks/use-study-groups"

export function GroupsTab() {
  const {
    data: groups,
    isPending,
    isError,
    degraded,
    refetch,
  } = useStudyGroups()

  // Flat and undifferentiated made "which of these am I actually in" a
  // by-eye search. Membership is real structure the data already carries.
  const mine = (groups ?? []).filter((g) => g.isMember)
  const discover = (groups ?? []).filter((g) => !g.isMember)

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
          <div className="flex flex-col gap-3">
            {mine.length > 0 ? (
              <div>
                <p className="label-mono px-3 pb-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Your groups · {mine.length}
                </p>
                <ul>
                  {mine.map((g) => (
                    <li key={g.id}>
                      <GroupRow group={g} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {discover.length > 0 ? (
              <div>
                {mine.length > 0 ? (
                  <p className="label-mono px-3 pb-1 pt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Discover
                  </p>
                ) : null}
                <ul>
                  {discover.map((g) => (
                    <li key={g.id}>
                      <GroupRow group={g} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Panel>
    </div>
  )
}
