import { Check, AlertTriangle, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

interface VerdictBadgeProps {
  /** True once the student is at/above the required attendance threshold. */
  safe: boolean
  /** False when there are no attendance records yet to judge. */
  hasData: boolean
  className?: string
}

/**
 * The bunk verdict as a calm rounded pill — Safe / Attend / No data.
 * Vespor's signature: the one thing the dashboard and attendance page are
 * remembered by. Green = safe to skip, red = must attend, muted = nothing logged.
 */
export function VerdictBadge({ safe, hasData, className }: VerdictBadgeProps) {
  if (!hasData) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground",
          className
        )}
      >
        <Minus className="h-3 w-3" /> No data
      </span>
    )
  }
  return safe ? (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-tertiary/[.12] px-2.5 py-1 text-xs font-semibold text-tertiary",
        className
      )}
    >
      <Check className="h-3 w-3" /> Safe
    </span>
  ) : (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-destructive/[.12] px-2.5 py-1 text-xs font-semibold text-destructive",
        className
      )}
    >
      <AlertTriangle className="h-3 w-3" /> Attend
    </span>
  )
}
