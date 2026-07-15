"use client"

import { cn } from "@/lib/utils"

export type LampTone = "live" | "safe" | "warn" | "danger" | "idle"

const TONE_VAR: Record<LampTone, string> = {
  live: "--primary",
  safe: "--tertiary",
  warn: "--warning",
  danger: "--destructive",
  idle: "--muted-foreground",
}

/**
 * A quiet status indicator: a small solid dot plus a short label. Color comes
 * from a semantic token; there is deliberately no pulse, glow, or animation —
 * status should be legible, not theatrical. (The `pulse` prop is kept for
 * call-site compatibility and ignored.)
 */
export function StatusLamp({
  tone = "live",
  label,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  pulse = true,
  className,
}: {
  tone?: LampTone
  label: string
  pulse?: boolean
  className?: string
}) {
  const color = `hsl(var(${TONE_VAR[tone]}))`
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        className
      )}
    >
      <span
        aria-hidden
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ background: color }}
      />
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}
