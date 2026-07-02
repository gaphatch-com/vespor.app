"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Sparkles, ExternalLink, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

// Plan card actions for Settings. Free users start Stripe checkout; Pro users
// open the customer portal. Falls back to the pricing page when billing isn't
// configured yet (the checkout endpoint returns 503 until Stripe keys land).
export function PlanActions({ isPro }: { isPro: boolean }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function go(path: string, body?: unknown) {
    setLoading(true)
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      })
      if (res.status === 503) {
        // Billing not wired yet — send them to the marketing pricing page.
        router.push("/pricing")
        return
      }
      const data = (await res.json().catch(() => ({}))) as {
        url?: string
        error?: string
      }
      if (!res.ok || !data.url) {
        toast.error(data.error || "Could not open billing. Please try again.")
        return
      }
      window.location.href = data.url
    } catch {
      toast.error("Could not open billing. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (isPro) {
    return (
      <Button
        variant="secondary"
        className="self-start"
        disabled={loading}
        onClick={() => go("/api/billing/portal")}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ExternalLink className="h-4 w-4" />
        )}
        Manage billing
      </Button>
    )
  }

  return (
    <Button
      className="self-start"
      disabled={loading}
      onClick={() =>
        go("/api/billing/stripe/checkout", { interval: "monthly" })
      }
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Sparkles className="h-4 w-4" />
      )}
      Upgrade to Pro
    </Button>
  )
}
