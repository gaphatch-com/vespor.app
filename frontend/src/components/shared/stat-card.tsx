import type { LucideIcon } from "lucide-react"
import { NotchCard } from "@/components/ui/notch-card"
import { cn } from "@/lib/utils"

interface StatCardRingProps {
  variant: "ring"
  /** 0–100, drives the arc. */
  percent: number
  /** Text shown in the ring's center — can differ from `percent` (e.g. "8/10"). */
  display: string
  /** Label under the ring. Omit for a standalone ring with no caption row
   * (e.g. the bunk calculator, which shows its own status copy below). */
  label?: string
  icon?: LucideIcon
  color?: string
  /** Ring diameter in px. Defaults to 116 (dashboard stat scale); attendance
   * uses the larger 168 scale. */
  size?: number
  /** Optional secondary line under the ring, e.g. "8 / 10 attended". */
  caption?: string
  className?: string
}

interface StatCardFlatProps {
  variant?: "flat"
  label: string
  value: string
  hint?: string
  className?: string
}

export type StatCardProps = StatCardRingProps | StatCardFlatProps

/**
 * Unified stat display — replaces `StatRing` (dashboard), `StatTile` (admin),
 * and `AttendanceRing` (attendance). `variant="ring"` draws an SVG circular
 * progress ring with a value in the center; `variant="flat"` (default) is a
 * plain label/value/hint tile for admin-style KPI grids.
 */
export function StatCard(props: StatCardProps) {
  if (props.variant === "ring") {
    const {
      percent,
      display,
      label,
      icon: Icon,
      color = "hsl(var(--primary))",
      size = 116,
      caption,
      className,
    } = props
    const stroke = size >= 150 ? 14 : 9
    const r = (size - stroke) / 2
    const circ = 2 * Math.PI * r
    const clamped = Math.max(0, Math.min(100, percent))
    const offset = circ - (clamped / 100) * circ

    return (
      <NotchCard
        className={cn(
          "flex flex-col items-center gap-3 border-none bg-surface/60 p-5 shadow-none backdrop-blur-sm",
          className
        )}
      >
        <div className="relative" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {Icon ? (
              <Icon className="mb-0.5 h-4 w-4 text-muted-foreground" />
            ) : null}
            <span
              className={cn(
                "font-display font-extrabold text-foreground",
                size >= 150 ? "text-3xl" : "text-xl"
              )}
            >
              {display}
            </span>
            {caption ? (
              <span className="mt-0.5 text-xs text-muted-foreground">
                {caption}
              </span>
            ) : null}
          </div>
        </div>
        {label ? (
          <span className="text-sm font-medium text-muted-foreground">
            {label}
          </span>
        ) : null}
      </NotchCard>
    )
  }

  const { label, value, hint, className } = props
  return (
    <NotchCard
      size="sm"
      className={cn("border-none bg-surface p-4 shadow-none", className)}
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </NotchCard>
  )
}
