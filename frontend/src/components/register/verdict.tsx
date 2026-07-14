import { Check, AlertTriangle, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

interface VerdictStampProps {
  /** True once the student is at/above the required attendance threshold. */
  safe: boolean
  /** False when there are no attendance records yet to judge. */
  hasData: boolean
  className?: string
}

/**
 * The bunk verdict as an inked register stamp — SAFE / ATTEND / NO DATA.
 * Vespor's signature: the one thing the dashboard and attendance page are
 * remembered by. Green = safe to skip, red = must attend, muted = nothing logged.
 */
export function VerdictStamp({ safe, hasData, className }: VerdictStampProps) {
  if (!hasData) {
    return (
      <span className={cn("register-stamp text-muted-foreground", className)}>
        <Minus className="h-3 w-3" /> No data
      </span>
    )
  }
  return safe ? (
    <span className={cn("register-stamp text-tertiary", className)}>
      <Check className="h-3 w-3" /> Safe
    </span>
  ) : (
    <span className={cn("register-stamp text-destructive", className)}>
      <AlertTriangle className="h-3 w-3" /> Attend
    </span>
  )
}
