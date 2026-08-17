import type { LampTone } from "@/components/control/status-lamp"
import type { CertStatus } from "@/features/skills/certifications"

export const STATUS_TONE: Record<CertStatus, LampTone> = {
  valid: "safe",
  expiring: "warn",
  expired: "danger",
  none: "idle",
}

export const STATUS_LABEL: Record<CertStatus, string> = {
  valid: "Valid",
  expiring: "Expiring soon",
  expired: "Expired",
  none: "No expiry",
}

export function formatDate(iso: string | null) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

// Urgency first, same idea as /library's "3 days left" rail: what's expiring
// gets read before what's already settled.
export const STATUS_ORDER: CertStatus[] = [
  "expiring",
  "valid",
  "none",
  "expired",
]

export function daysUntil(iso: string | null): number | null {
  if (!iso) return null
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(iso)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86_400_000)
}
