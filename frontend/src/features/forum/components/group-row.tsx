"use client"

import { useState } from "react"
import { Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { GroupChatSheet } from "@/features/forum/components/group-chat-sheet"
import {
  useJoinGroup,
  useLeaveGroup,
  useDeleteGroup,
  type StudyGroup,
} from "@/features/forum/hooks/use-study-groups"

export function GroupRow({ group }: { group: StudyGroup }) {
  const join = useJoinGroup()
  const leave = useLeaveGroup()
  const del = useDeleteGroup()
  const confirm = useConfirm()
  const [chatOpen, setChatOpen] = useState(false)

  async function toggleMembership() {
    try {
      if (group.isMember) {
        await leave.mutateAsync(group.id)
        toast.success("Left group")
      } else {
        await join.mutateAsync(group.id)
        toast.success("Joined group")
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't update membership"
      )
    }
  }

  async function removeGroup() {
    const ok = await confirm({
      title: "Disband this group?",
      description: "This removes it for every member.",
      confirmLabel: "Disband",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(group.id)
      toast.success("Group disbanded")
    } catch {
      toast.error("Couldn't disband group")
    }
  }

  return (
    <>
      <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted/60">
        <Users className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">{group.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {group.memberCount} member{group.memberCount === 1 ? "" : "s"}
            {group.subject ? ` · ${group.subject}` : ""}
            {group.description ? ` · ${group.description}` : ""}
          </p>
        </div>
        {group.isMember ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setChatOpen(true)}
          >
            Chat
          </Button>
        ) : null}
        {group.myRole === "OWNER" ? (
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive"
            onClick={removeGroup}
          >
            Disband
          </Button>
        ) : (
          <Button
            size="sm"
            variant={group.isMember ? "outline" : "default"}
            disabled={join.isPending || leave.isPending}
            onClick={toggleMembership}
          >
            {group.isMember ? "Leave" : "Join"}
          </Button>
        )}
      </div>
      <GroupChatSheet
        group={chatOpen ? group : null}
        onClose={() => setChatOpen(false)}
      />
    </>
  )
}
