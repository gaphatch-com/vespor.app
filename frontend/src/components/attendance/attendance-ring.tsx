"use client"

// SVG attendance ring. Green if >= threshold, amber if within 5%, red if below.
export function AttendanceRing({
  percentage,
  threshold,
  attended,
  total,
}: {
  percentage: number
  threshold: number
  attended: number
  total: number
}) {
  const size = 168
  const stroke = 14
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(100, Math.max(0, percentage))
  const offset = circumference - (clamped / 100) * circumference

  const color =
    percentage >= threshold
      ? "hsl(var(--tertiary))"
      : percentage >= threshold - 5
        ? "hsl(var(--secondary))"
        : "hsl(var(--destructive))"

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-display text-3xl font-extrabold text-foreground">
          {Math.round(percentage)}%
        </span>
        <span className="text-xs text-muted-foreground">
          {attended} / {total} attended
        </span>
      </div>
    </div>
  )
}
