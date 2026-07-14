import { cn } from "@/lib/utils"

interface LedgerRowProps {
  /** Two-digit mono index (01, 02…). Use only where order is real (agenda,
   *  roll-call) — not for unordered sets. */
  index?: number
  /** Leading slot — an icon tile, subject chip, or checkbox. */
  leading?: React.ReactNode
  title: React.ReactNode
  /** Secondary line under the title. */
  meta?: React.ReactNode
  /** Right-aligned slot — a value, chip, chevron, or actions. */
  trailing?: React.ReactNode
  className?: string
}

/**
 * A single ruled line in a ledger — the base row for agendas, roll-calls,
 * task/note/file lists. Dashed underline + paper-tint hover (`.ledger-row`).
 * Presentational only: wrap in a Link/button at the call site when it navigates.
 */
export function LedgerRow({
  index,
  leading,
  title,
  meta,
  trailing,
  className,
}: LedgerRowProps) {
  return (
    <div className={cn("ledger-row flex items-center gap-3 px-3 py-3", className)}>
      {index !== undefined ? (
        <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {String(index).padStart(2, "0")}
        </span>
      ) : null}
      {leading ? <div className="shrink-0">{leading}</div> : null}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-foreground">{title}</div>
        {meta ? (
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{meta}</div>
        ) : null}
      </div>
      {trailing ? <div className="shrink-0">{trailing}</div> : null}
    </div>
  )
}
