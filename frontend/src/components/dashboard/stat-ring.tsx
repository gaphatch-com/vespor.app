import type { LucideIcon } from "lucide-react"

// Circular progress ring with a value in the center. `percent` (0-100) drives
// the arc; `display` is the text shown in the middle (can differ from percent).
export function StatRing({
  percent,
  display,
  label,
  icon: Icon,
  color = "hsl(var(--primary))",
}: {
  percent: number
  display: string
  label: string
  icon: LucideIcon
  color?: string
}) {
  const size = 116
  const stroke = 9
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, percent))
  const offset = circ - (clamped / 100) * circ

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface/60 p-5 backdrop-blur-sm">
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
            style={{ transition: "stroke-dashoffset 0.8s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon className="mb-0.5 h-4 w-4 text-muted-foreground" />
          <span className="font-display text-xl font-extrabold text-foreground">
            {display}
          </span>
        </div>
      </div>
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
    </div>
  )
}
