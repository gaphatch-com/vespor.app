"use client"

import { useEffect, useRef, useState } from "react"
import { Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  useGroupMessages,
  useSendGroupMessage,
  type StudyGroup,
} from "@/features/forum/hooks/use-study-groups"

export function GroupChatSheet({
  group,
  onClose,
}: {
  group: StudyGroup | null
  onClose: () => void
}) {
  const {
    data: messages,
    isPending,
    isError,
    degraded,
    refetch,
  } = useGroupMessages(group?.id ?? null)
  const send = useSendGroupMessage(group?.id ?? "")
  const [body, setBody] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)

  // The chat polls every 4s; this is what keeps it pinned to the newest
  // message rather than stranding the reader mid-scroll.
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
          {isPending ? (
            <Skeleton className="h-full w-full" />
          ) : isError || degraded ? (
            // "No messages yet — say hi" during an outage invites a student to
            // talk into a room whose messages simply failed to load.
            <ErrorCard onRetry={() => void refetch()} />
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
