"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { MessageCircle, Loader2, Check } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  useWhatsApp,
  useLinkWhatsApp,
  useUnlinkWhatsApp,
} from "@/features/settings/hooks/use-whatsapp"

// Settings section to link/unlink the WhatsApp bot (Pro-only channel). Shows a
// 6-digit code the user texts to the bot to confirm the number.
export function WhatsAppLink() {
  const qc = useQueryClient()
  const { data } = useWhatsApp()
  const link = useLinkWhatsApp()
  const unlink = useUnlinkWhatsApp()
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState<string | null>(null)

  const account = data?.account

  async function onLink() {
    try {
      const res = await link.mutateAsync(phone)
      setCode(res.code ?? null)
      qc.invalidateQueries({ queryKey: ["whatsapp"] })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start linking")
    }
  }

  async function onUnlink() {
    try {
      await unlink.mutateAsync()
      setCode(null)
      setPhone("")
      toast.success("WhatsApp unlinked")
    } catch {
      toast.error("Could not unlink")
    }
  }

  if (account?.verified) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Badge variant="default" className="gap-1">
            <Check className="h-3 w-3" /> Linked
          </Badge>
          <span className="text-muted-foreground">{account.phone}</span>
        </div>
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
        Save notes, ask AI, and check attendance from WhatsApp — no app needed.
      </p>
      {code ? (
        <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          <p className="text-foreground">
            Text this code to the Vespor bot from{" "}
            <span className="font-medium">{phone}</span> to finish linking:
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold tracking-widest text-primary">
            {code}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Code expires in 15 minutes.
          </p>
        </div>
      ) : (
        <div className="flex gap-2">
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            inputMode="tel"
          />
          <Button
            onClick={onLink}
            disabled={link.isPending || phone.trim().length < 8}
          >
            {link.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageCircle className="h-4 w-4" />
            )}
            Link
          </Button>
        </div>
      )}
    </div>
  )
}
