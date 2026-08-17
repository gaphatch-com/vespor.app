"use client"

import { useState } from "react"
import { ArrowBigDown, ArrowBigUp, Send, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { timeAgo } from "@/features/forum/components/time-ago"
import {
  useForumPost,
  useCreateReply,
  useVotePost,
  useDeletePost,
} from "@/features/forum/hooks/use-forum"

export function PostSheet({
  postId,
  onClose,
}: {
  postId: string | null
  onClose: () => void
}) {
  const {
    data: post,
    isPending,
    isError,
    degraded,
    refetch,
  } = useForumPost(postId)
  const reply = useCreateReply(postId ?? "")
  const vote = useVotePost(postId ?? "")
  const del = useDeletePost()
  const confirm = useConfirm()
  const [replyBody, setReplyBody] = useState("")

  async function submitReply() {
    if (!replyBody.trim()) return
    try {
      await reply.mutateAsync(replyBody.trim())
      setReplyBody("")
    } catch {
      toast.error("Couldn't post reply")
    }
  }

  async function removePost() {
    if (!postId) return
    const ok = await confirm({
      title: "Delete this question?",
      description: "Its replies will be removed too.",
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(postId)
      toast.success("Deleted")
      onClose()
    } catch {
      toast.error("Couldn't delete")
    }
  }

  return (
    <Sheet open={Boolean(postId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-4 overflow-y-auto sm:max-w-lg">
        {isPending ? (
          <PageSkeleton rows={3} />
        ) : isError || degraded ? (
          // `isLoading || !post` rendered a skeleton forever when the fetch
          // failed: a spinner that never resolves and offers no way out.
          <ErrorCard onRetry={() => void refetch()} />
        ) : !post ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            This question was deleted.
          </p>
        ) : (
          <>
            <SheetHeader className="text-left">
              <SheetTitle>{post.title}</SheetTitle>
            </SheetHeader>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>{post.author}</span>
              <span>·</span>
              <span>{timeAgo(post.createdAt)}</span>
              {post.subject ? (
                <>
                  <span>·</span>
                  <span>{post.subject}</span>
                </>
              ) : null}
            </div>
            <p className="whitespace-pre-wrap text-sm text-foreground">
              {post.body}
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={() => vote.mutate("up")}
                aria-label="Upvote"
              >
                <ArrowBigUp className="h-4 w-4" />
              </Button>
              <span className="readout text-sm font-medium tabular-nums">
                {post.votes}
              </span>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={() => vote.mutate("down")}
                aria-label="Downvote"
              >
                <ArrowBigDown className="h-4 w-4" />
              </Button>
              {post.mine ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-destructive"
                  onClick={removePost}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              ) : null}
            </div>

            <div className="border-t border-border pt-4">
              <p className="label-mono mb-2">
                {post.replies.length} repl
                {post.replies.length === 1 ? "y" : "ies"}
              </p>
              <div className="flex flex-col gap-3">
                {post.replies.map((r) => (
                  <div key={r.id} className="panel rounded-md p-3 text-sm">
                    <p className="whitespace-pre-wrap text-foreground">
                      {r.body}
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {r.author} · {timeAgo(r.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
              <Textarea
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Write a reply..."
                rows={2}
              />
              <Button
                type="button"
                size="sm"
                className="self-start"
                disabled={reply.isPending || !replyBody.trim()}
                onClick={submitReply}
              >
                <Send className="h-3.5 w-3.5" />
                Reply
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
