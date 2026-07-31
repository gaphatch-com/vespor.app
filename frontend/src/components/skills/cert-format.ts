import type { LampTone } from "@/components/control/status-lamp"
import type { CertStatus } from "@/lib/certifications"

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
