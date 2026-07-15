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
  /** Mono caption under the number (e.g. "OVERALL"). */
  caption?: string
  /** Status line under the caption. */
  statusLabel?: string
  tone?: LampTone
  /** Show the "—" no-data state instead of a value. */
  hasData?: boolean
  size?: number
  className?: string
}

const START = 135 // degrees — arc opens at the bottom
const SWEEP = 270

/**
 * The signature instrument: a 270° gauge whose arc springs to `value`, with a
 * glowing phosphor tip, a mono count-up readout, and a status lamp. This is the
 * bunk-verdict hero — the one thing the dashboard is remembered by.
 */
export function Gauge({
  value,
  suffix = "%",
  caption,
  statusLabel,
  tone = "live",
  hasData = true,
  size = 240,
  className,
}: GaugeProps) {
  const reduce = useReducedMotion()
  const stroke = 12
  const r = (size - stroke) / 2 - 10
  const c = size / 2
  const circ = 2 * Math.PI * r
  const arcLen = (circ * SWEEP) / 360

  const clamped = Math.max(0, Math.min(100, value))
  const spring = useSpring(0, { stiffness: 55, damping: 18 })

  useEffect(() => {
    if (reduce) spring.jump(clamped)
    else spring.set(clamped)
  }, [clamped, reduce, spring])

  // Value arc: reveal from the start of the 270° track.
  const dashoffset = useTransform(spring, (v) => arcLen - (v / 100) * arcLen)
  // Glowing tip position along the arc.
  const tipAngle = useTransform(spring, (v) => START + (v / 100) * SWEEP)
  const tipX = useTransform(tipAngle, (a) => c + r * Math.cos((a * Math.PI) / 180))
  const tipY = useTransform(tipAngle, (a) => c + r * Math.sin((a * Math.PI) / 180))

  const accent = "hsl(var(--primary))"

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0"
      >
        {/* Track */}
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
        {/* Tick marks around the track (instrument scale) */}
        {Array.from({ length: 28 }).map((_, i) => {
          const a = START + (SWEEP / 27) * i
          const rad = (a * Math.PI) / 180
          const inner = r - stroke / 2 - 4
          const outer = r - stroke / 2 - (i % 7 === 0 ? 11 : 7)
          return (
            <line
              key={i}
              x1={c + inner * Math.cos(rad)}
              y1={c + inner * Math.sin(rad)}
              x2={c + outer * Math.cos(rad)}
              y2={c + outer * Math.sin(rad)}
              stroke="hsl(var(--muted-foreground) / 0.35)"
              strokeWidth={i % 7 === 0 ? 1.5 : 1}
            />
          )
        })}
        {/* Value arc */}
        {hasData ? (
          <motion.circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            strokeWidth={stroke}
            stroke={accent}
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${circ}`}
            style={{ strokeDashoffset: dashoffset }}
            transform={`rotate(${START} ${c} ${c})`}
            filter="drop-shadow(0 0 6px hsl(var(--primary) / 0.7))"
          />
        ) : null}
        {/* Glowing tip */}
        {hasData ? (
          <motion.circle
            cx={tipX}
            cy={tipY}
            r={5}
            fill={accent}
            filter="drop-shadow(0 0 8px hsl(var(--primary)))"
          />
        ) : null}
      </svg>

      {/* Center readout */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="readout text-glow font-display text-5xl font-bold leading-none text-foreground">
          {hasData ? (
            <CountUp value={clamped} suffix={suffix} />
          ) : (
            <span>—</span>
          )}
        </div>
        {caption ? (
          <span className="label-mono mt-2">{caption}</span>
        ) : null}
        {statusLabel ? (
          <StatusLamp tone={tone} label={statusLabel} className="mt-2" />
        ) : null}
      </div>
    </div>
  )
}
