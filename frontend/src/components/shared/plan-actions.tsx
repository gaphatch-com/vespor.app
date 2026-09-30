"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Sparkles, ExternalLink, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { capture } from "@/lib/integrations/analytics"

// Plan card actions for Settings. Free users start checkout — India-first via
// Razorpay, falling back to Stripe, then the marketing pricing page when neither
// gateway is configured (both endpoints 503 until their keys land). Pro users
// open the Stripe customer portal. When no gateway is configured at all
// (`paymentsAvailable === false`, Beta V1 launches free-only — DEC-054), Free
// users see a disabled "coming soon" state instead of a button that bounces to
// /pricing and back.
const CHECKOUT_ENDPOINTS = [
  "/api/billing/razorpay/checkout",
  "/api/billing/stripe/checkout",
]

export function PlanActions({
  isPro,
  paymentsAvailable,
}: {
  isPro: boolean
  /** From /api/user/me. `undefined` (loading / degraded) keeps the old path. */
  paymentsAvailable?: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  // Redirect to the first configured checkout gateway; 503 = not configured.
  async function upgrade() {
    setLoading(true)
    capture("upgrade_started")
    try {
      for (const path of CHECKOUT_ENDPOINTS) {
        const res = await fetch(path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ interval: "monthly" }),
        })
        if (res.status === 503) continue // gateway not configured — try next
        const data = (await res.json().catch(() => ({}))) as {
          url?: string
          error?: string
        }
        if (!res.ok || !data.url) {
          toast.error(
            data.error || "Could not start checkout. Please try again."
          )
          return
        }
        window.location.href = data.url
        return
      }
      // No gateway configured yet.
      router.push("/pricing")
    } catch {
      toast.error("Could not start checkout. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function openPortal() {
    setLoading(true)
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" })
      if (res.status === 503) {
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
        onClick={openPortal}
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

  if (paymentsAvailable === false) {
    return (
      <Button className="self-start" variant="secondary" disabled>
        <Sparkles className="h-4 w-4" />
        Student Pro — coming soon
      </Button>
    )
  }

  return (
    <Button className="self-start" disabled={loading} onClick={upgrade}>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Sparkles className="h-4 w-4" />
      )}
      Upgrade to Pro
    </Button>
  )
}
