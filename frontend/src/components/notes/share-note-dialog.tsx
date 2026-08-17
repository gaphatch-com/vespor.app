"use client"

import { useState } from "react"
import { Trash2, Users2 } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useStudyGroups } from "@/features/forum/hooks/use-study-groups"
import {
  useNoteShares,
  useShareNote,
  useRevokeShare,
} from "@/features/notes/hooks/use-note-shares"

export function ShareNoteDialog({
  open,
  onOpenChange,
  noteId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  noteId: string
}) {
  const {
    data: shares,
    isLoading,
    isError: sharesFailed,
    degraded: sharesDegraded,
    refetch: refetchShares,
  } = useNoteShares(open ? noteId : null)
  const { data: groups } = useStudyGroups()
  const share = useShareNote(noteId)
  const revoke = useRevokeShare(noteId)

  const [email, setEmail] = useState("")
  const [groupId, setGroupId] = useState("")

  const myGroups = (groups ?? []).filter((g) => g.isMember)

  async function shareWithClassmate() {
    if (!email.trim()) return
    try {
      await share.mutateAsync({ recipientEmail: email.trim() })
      setEmail("")
      toast.success("Note shared")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't share note")
    }
  }

  async function shareWithGroup() {
    if (!groupId) return
    try {
      await share.mutateAsync({ groupId })
      setGroupId("")
      toast.success("Note shared with the group")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't share note")
    }
  }

  async function onRevoke(shareId: string) {
    try {
      await revoke.mutateAsync(shareId)
    } catch {
      toast.error("Couldn't revoke")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Share this note</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="label-mono">Share with a classmate</label>
            <div className="flex gap-2">
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && shareWithClassmate()}
                placeholder="their.email@college.edu"
                type="email"
              />
              <Button
                type="button"
                className="pressable shrink-0"
                disabled={share.isPending || !email.trim()}
                onClick={shareWithClassmate}
              >
                Share
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              They&apos;ll need a Vespor account with this email — view-only
              access.
            </p>
          </div>

          {myGroups.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Share with a study group</label>
              <div className="flex gap-2">
                <Select value={groupId} onValueChange={setGroupId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Pick a group" />
                  </SelectTrigger>
                  <SelectContent>
                    {myGroups.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  className="pressable shrink-0"
                  disabled={share.isPending || !groupId}
                  onClick={shareWithGroup}
                >
                  Share
                </Button>
              </div>
            </div>
          ) : null}

          <div className="border-t border-border pt-3">
            <p className="label-mono mb-2">Currently shared with</p>
            {isLoading ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
            ) : sharesFailed || sharesDegraded ? (
              // "Not shared with anyone yet" is a claim about who can read this
              // note. Never make it on the strength of a failed request — the
              // student could revoke nothing and believe the note is private.
              <div className="flex items-center justify-between gap-3 rounded-md border border-caution/40 bg-caution/10 px-3 py-2">
                <p className="text-sm text-muted-foreground">
                  Couldn&apos;t load who this is shared with.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void refetchShares()}
                >
                  Retry
                </Button>
              </div>
            ) : !shares?.length ? (
              <p className="text-sm text-muted-foreground">
                Not shared with anyone yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {shares.map((s) => (
                  <li
                    key={s.id}
                    className="group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60"
                  >
                    {s.groupName ? (
                      <Users2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    ) : null}
                    <span className="min-w-0 flex-1 truncate text-foreground">
                      {s.groupName
                        ? `${s.groupName} (group)`
                        : s.recipientName || s.recipientEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRevoke(s.id)}
                      aria-label="Revoke share"
                      className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
