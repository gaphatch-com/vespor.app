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
 * A small pulsing indicator lamp with a mono label — the panel status motif
 * (LIVE / SAFE / ATTEND / …). Colour is driven by a theme token so it works in
 * both themes; pulse is CSS and reduced-motion-gated via `.cr-lamp`.
 */
export function StatusLamp({
  tone = "live",
  label,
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
    <span className={cn("label-mono inline-flex items-center gap-2", className)}>
      <span
        className={cn("h-2 w-2 shrink-0 rounded-full", pulse && "cr-lamp")}
        style={{ background: color, boxShadow: `0 0 8px ${color}` }}
      />
      <span style={{ color }}>{label}</span>
    </span>
  )
}
