import { cn } from "@/lib/utils"

/**
 * How much of the term is locked in. Not a risk band — there is no
 * "requirement" to a credit count — so this is a plain primary-filled bar,
 * distinct from MarginMeter's safe/caution/critical vocabulary on purpose:
 * completion and risk are different facts and should not share one colour
 * language.
 */
export function TermProgress({
  gradedCredits,
  totalCredits,
  className,
}: {
  gradedCredits: number
  totalCredits: number
  className?: string
}) {
  const pct =
    totalCredits > 0
      ? Math.min(100, Math.max(0, (gradedCredits / totalCredits) * 100))
      : 0

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        aria-hidden
        className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted sm:w-32"
      >
        <div
          className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="readout text-xs text-muted-foreground">
        {totalCredits > 0
          ? `${gradedCredits} of ${totalCredits} credits graded`
          : "No credits recorded yet"}
      </span>
    </div>
  )
}
