import { cn } from "@/lib/utils"

interface MasteryRingProps {
  /** 0–100 mastery score. */
  percent: number
  /** Ring color — defaults to the brand coral. Pass the subject's own color. */
  color?: string
  /** Ring diameter in px. Compact by design — this is not `StatCard`'s
   * hero-scale ring, it's the small in-card/in-row indicator. */
  size?: number
  className?: string
}

/**
 * Small inline SVG mastery ring for tight spaces (subject card corner,
 * dashboard roll-call row) where `StatCard`'s `NotchCard` wrapper would be
 * a card-inside-a-card. Same draw logic as `StatCard variant="ring"`, just
 * without the surrounding chrome.
 */
export function MasteryRing({
  percent,
  color = "hsl(var(--primary))",
  size = 40,
  className,
}: MasteryRingProps) {
  const stroke = Math.max(3, Math.round(size / 10))
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const offset = circ - (clamped / 100) * circ

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
    >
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
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="font-display font-bold tabular-nums text-foreground"
          style={{ fontSize: size <= 44 ? "0.6rem" : "0.75rem" }}
        >
          {clamped}
        </span>
      </div>
    </div>
  )
}
