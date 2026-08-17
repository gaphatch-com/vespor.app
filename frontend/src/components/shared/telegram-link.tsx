"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Send, Loader2, Check, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  useTelegram,
  useLinkTelegram,
  useUnlinkTelegram,
} from "@/features/settings/hooks/use-telegram"

// Settings section to link/unlink the Telegram bot. Issues a one-time code the
// user sends to the bot (via a t.me deep link, or manually) to confirm the chat.
export function TelegramLink() {
  const qc = useQueryClient()
  const { data } = useTelegram()
  const link = useLinkTelegram()
  const unlink = useUnlinkTelegram()
  const [code, setCode] = useState<string | null>(null)
  const [deepLink, setDeepLink] = useState<string | null>(null)

  const account = data?.account

  async function onLink() {
    try {
      const res = await link.mutateAsync()
      setCode(res.code ?? null)
      setDeepLink(res.deepLink ?? null)
      qc.invalidateQueries({ queryKey: ["telegram"] })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start linking")
    }
  }

  async function onUnlink() {
    try {
      await unlink.mutateAsync()
      setCode(null)
      setDeepLink(null)
      toast.success("Telegram unlinked")
    } catch {
      toast.error("Could not unlink")
    }
  }

  if (account?.verified) {
    return (
      <div className="flex items-center justify-between gap-3">
        <Badge variant="default" className="gap-1">
          <Check className="h-3 w-3" /> Linked
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={onUnlink}
          disabled={unlink.isPending}
        >
          Unlink
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Save notes, ask AI, and check attendance from Telegram — no app needed.
      </p>
      {code ? (
        <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          {deepLink ? (
            <>
              <p className="text-foreground">
                Open the bot and it links automatically:
              </p>
              <Button asChild size="sm" className="mt-2">
                <a href={deepLink} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" /> Open Telegram
                </a>
              </Button>
              <p className="mt-3 text-xs text-muted-foreground">
                Or message the bot with{" "}
                <span className="font-mono text-foreground">/start {code}</span>
              </p>
            </>
          ) : (
            <>
              <p className="text-foreground">
                Message the Vespor bot on Telegram with this to finish linking:
              </p>
              <p className="mt-2 font-mono text-lg font-bold tracking-wide text-primary">
                /start {code}
              </p>
            </>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Code expires in 15 minutes.
          </p>
        </div>
      ) : (
        <Button
          onClick={onLink}
          disabled={link.isPending}
          className="self-start"
        >
          {link.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Connect Telegram
        </Button>
      )}
    </div>
  )
}
