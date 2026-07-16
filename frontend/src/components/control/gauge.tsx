"use client"

import { useEffect } from "react"
import {
  motion,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion"
import { CountUp } from "@/components/control/count-up"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { cn } from "@/lib/utils"

interface GaugeProps {
  /** 0–100. Drives the arc fill and the readout. */
  value: number
  /** Big readout suffix (default "%"). */
  suffix?: string
  /** Small caption under the number (e.g. "Overall attendance"). */
  caption?: string
  /** Status line under the caption. */
  statusLabel?: string
  tone?: LampTone
  /** Show the "—" no-data state instead of a value. */
  hasData?: boolean
  size?: number
  className?: string
}

const START = 135 // degrees — the arc opens at the bottom
const SWEEP = 270

const TONE_COLOR: Record<LampTone, string> = {
  live: "hsl(var(--primary))",
  safe: "hsl(var(--tertiary))",
  warn: "hsl(var(--warning))",
  danger: "hsl(var(--destructive))",
  idle: "hsl(var(--muted-foreground))",
}

/**
 * A restrained radial gauge: a hairline track, a single colored arc that
 * springs to its value, and a large tabular number. No ticks, no glow — the
 * number is the hero and the arc is its context.
 */
export function Gauge({
  value,
  suffix = "%",
  caption,
  statusLabel,
  tone = "live",
  hasData = true,
  size = 220,
  className,
}: GaugeProps) {
  const reduce = useReducedMotion()
  const stroke = 9
  const r = (size - stroke) / 2 - 4
  const c = size / 2
  const circ = 2 * Math.PI * r
  const arcLen = (circ * SWEEP) / 360

  const clamped = Math.max(0, Math.min(100, value))
  const spring = useSpring(0, { stiffness: 60, damping: 20 })

  useEffect(() => {
    if (reduce) spring.jump(clamped)
    else spring.set(clamped)
  }, [clamped, reduce, spring])

  const dashoffset = useTransform(spring, (v) => arcLen - (v / 100) * arcLen)
  const color = TONE_COLOR[tone]

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center",
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0"
      >
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          strokeWidth={stroke}
          stroke="hsl(var(--border))"
          strokeLinecap="round"
          strokeDasharray={`${arcLen} ${circ}`}
          transform={`rotate(${START} ${c} ${c})`}
        />
        {hasData ? (
          <motion.circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            strokeWidth={stroke}
            stroke={color}
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${circ}`}
            style={{ strokeDashoffset: dashoffset }}
            transform={`rotate(${START} ${c} ${c})`}
            filter="drop-shadow(0 0 8px hsl(var(--primary) / 0.45))"
          />
        ) : null}
      </svg>

      <div className="relative z-10 flex flex-col items-center">
        <div className="readout font-display text-5xl font-semibold leading-none tracking-tight text-foreground">
          {hasData ? <CountUp value={clamped} suffix={suffix} /> : <span>—</span>}
        </div>
        {caption ? (
          <span className="mt-2 text-xs font-medium text-muted-foreground">
            {caption}
          </span>
        ) : null}
        {statusLabel ? (
          <StatusLamp tone={tone} label={statusLabel} className="mt-1.5" />
        ) : null}
      </div>
    </div>
  )
}
