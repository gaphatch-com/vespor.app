"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowBigDown,
  ArrowBigUp,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  useForumPosts,
  useForumPost,
  useCreatePost,
  useCreateReply,
  useVotePost,
  useDeletePost,
  type ForumPostSummary,
} from "@/hooks/use-forum"
import {
  useStudyGroups,
  useCreateGroup,
  useJoinGroup,
  useLeaveGroup,
  useDeleteGroup,
  useGroupMessages,
  useSendGroupMessage,
  type StudyGroup,
} from "@/hooks/use-study-groups"

function timeAgo(iso: string) {
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.round(ms / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

// ── Q&A ──────────────────────────────────────────────────────────────────

function AskQuestionForm() {
  const create = useCreatePost()
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")

  async function submit() {
    if (!title.trim() || !body.trim()) {
      toast.error("Add a title and a question")
      return
    }
    try {
      await create.mutateAsync({ title: title.trim(), body: body.trim() })
      setTitle("")
      setBody("")
      toast.success("Question posted")
    } catch {
      toast.error("Couldn't post. Try again.")
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Question title"
      />
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="What's the actual question? Add context — what you've tried, what's confusing."
        rows={3}
      />
      <Button
        type="button"
        className="pressable self-start"
        disabled={create.isPending || !title.trim() || !body.trim()}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Post question
      </Button>
    </div>
  )
}

function PostSheet({
  postId,
  onClose,
}: {
  postId: string | null
  onClose: () => void
}) {
  const { data: post, isLoading } = useForumPost(postId)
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
        {isLoading || !post ? (
          <Skeleton className="h-40 w-full" />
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
              <span className="readout text-sm font-medium">{post.votes}</span>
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
                {post.replies.length} repl{post.replies.length === 1 ? "y" : "ies"}
              </p>
              <div className="flex flex-col gap-3">
                {post.replies.map((r) => (
                  <div
                    key={r.id}
                    className="panel tick-corners rounded-md p-3 text-sm"
                  >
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

function PostRow({
  post,
  onOpen,
}: {
  post: ForumPostSummary
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex w-10 shrink-0 flex-col items-center">
        <span className="readout text-sm font-semibold text-foreground">
          {post.votes}
        </span>
        <span className="text-[10px] text-muted-foreground">votes</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{post.title}</p>
        <p className="text-xs text-muted-foreground">
          {post.author} · {timeAgo(post.createdAt)}
          {post.subject ? ` · ${post.subject}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
        <MessageSquare className="h-3.5 w-3.5" />
        {post.replyCount}
      </div>
    </button>
  )
}

function QaTab() {
  const { data: posts, isLoading } = useForumPosts()
  const [openPostId, setOpenPostId] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Ask something" bodyClassName="p-4">
        <AskQuestionForm />
      </Panel>

      <Panel title="Recent questions" bodyClassName="p-2 pt-3">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-2">
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
          </div>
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

// ── Study groups ─────────────────────────────────────────────────────────

function CreateGroupForm() {
  const create = useCreateGroup()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  async function submit() {
    if (!name.trim()) {
      toast.error("Name the group")
      return
    }
    try {
      await create.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
      })
      setName("")
      setDescription("")
      toast.success("Group created")
    } catch {
      toast.error("Couldn't create group")
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Group name
        </label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. CS204 exam squad"
        />
      </div>
      <div className="flex flex-[2] flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Description (optional)
        </label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What's this group for?"
        />
      </div>
      <Button
        type="button"
        className="pressable shrink-0"
        disabled={create.isPending || !name.trim()}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Create
      </Button>
    </div>
  )
}

function GroupChatSheet({
  group,
  onClose,
}: {
  group: StudyGroup | null
  onClose: () => void
}) {
  const { data: messages, isLoading } = useGroupMessages(group?.id ?? null)
  const send = useSendGroupMessage(group?.id ?? "")
  const [body, setBody] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages?.length])

  async function submit() {
    if (!body.trim()) return
    const text = body.trim()
    setBody("")
    try {
      await send.mutateAsync(text)
    } catch {
      toast.error("Message failed to send")
      setBody(text)
    }
  }

  return (
    <Sheet open={Boolean(group)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-3 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>{group?.name}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto rounded-md border border-border p-3">
          {isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : !messages?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No messages yet — say hi.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={
                    m.mine
                      ? "ml-auto max-w-[80%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"
                      : "mr-auto max-w-[80%] rounded-lg bg-muted px-3 py-2 text-sm text-foreground"
                  }
                >
                  {!m.mine ? (
                    <p className="mb-0.5 text-[10px] font-medium opacity-70">
                      {m.author}
                    </p>
                  ) : null}
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder="Message the group..."
          />
          <Button
            type="button"
            size="icon"
            disabled={send.isPending || !body.trim()}
            onClick={submit}
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function GroupRow({ group }: { group: StudyGroup }) {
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
      toast.error(err instanceof Error ? err.message : "Couldn't update membership")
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
          <Button size="sm" variant="secondary" onClick={() => setChatOpen(true)}>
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

function GroupsTab() {
  const { data: groups, isLoading } = useStudyGroups()

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Start a group" bodyClassName="p-4">
        <CreateGroupForm />
      </Panel>

      <Panel title="Your campus's groups" bodyClassName="p-2 pt-3">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-2">
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
          </div>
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

export default function ForumPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Forum & groups"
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
