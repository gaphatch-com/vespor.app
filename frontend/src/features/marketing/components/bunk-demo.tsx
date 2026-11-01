"use client"

import { useId, useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Minus,
  MinusCircle,
  Plus,
  RotateCcw,
  X,
  Check,
} from "lucide-react"
import {
  bunkDemo,
  simulate,
  type SimState,
} from "@/features/marketing/bunk-demo"
import { track } from "@/features/marketing/track"
import { cn } from "@/lib/utils"

const STATES = {
  safe: {
    label: "On track",
    Icon: CheckCircle2,
    color: "rgb(var(--m-mint-deep))",
  },
  caution: {
    label: "Close to the limit",
    Icon: AlertTriangle,
    color: "rgb(var(--m-ink-muted))",
  },
  critical: {
    label: "Below requirement",
    Icon: AlertOctagon,
    color: "rgb(var(--m-coral))",
  },
  none: {
    label: "Nothing counted yet",
    Icon: MinusCircle,
    color: "rgb(var(--m-ink-muted))",
  },
} as const
const PRESETS = [65, 75, 80, 85]
const START: SimState = { held: 27, attended: 23, history: [] }
const MAX_CLASSES = 120

function Stepper({
  id,
  label,
  value,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  max: number
  onChange: (value: number) => void
}) {
  const fill = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-3 block text-sm font-medium text-m-ink">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`One fewer: ${label}`}
          disabled={value <= 0}
          onClick={() => onChange(value - 1)}
          className="bunk-step"
        >
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <output
          htmlFor={id}
          className="min-w-12 text-center text-2xl font-semibold tabular-nums text-m-ink"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label={`One more: ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className="bunk-step"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        step={1}
        value={value}
        disabled={max === 0}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="mint-range mt-4 w-full disabled:opacity-40"
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
      />
    </div>
  )
}

export function BunkDemo() {
  const reduce = useReducedMotion()
  const id = useId()
  const [sim, setSim] = useState<SimState>(START)
  const [required, setRequired] = useState(75)
  const tracked = useRef(false)
  const result = bunkDemo({ held: sim.held, attended: sim.attended, required })
  const state = STATES[result.state]
  const circumference = 2 * Math.PI * 52
  const offset = circumference * (1 - (result.percentage ?? 0) / 100)
  const sentence = result.sentence.startsWith(state.label)
    ? result.sentence
        .slice(state.label.length)
        .replace(/^[\s\u2014\u2013-]+/, "")
        .replace(/^./, (letter) => letter.toUpperCase())
    : result.sentence

  function touch() {
    if (!tracked.current) {
      tracked.current = true
      track("bunk_demo_used")
    }
  }
  function edit(values: Partial<Pick<SimState, "held" | "attended">>) {
    touch()
    setSim((current) => {
      const held = Math.min(
        MAX_CLASSES,
        Math.max(0, Math.round(values.held ?? current.held))
      )
      const attended = Math.min(
        held,
        Math.max(0, Math.round(values.attended ?? current.attended))
      )
      return { held, attended, history: [] }
    })
  }
  function add(action: "skip" | "attend") {
    touch()
    setSim((current) =>
      current.held >= MAX_CLASSES ? current : simulate(current, action)
    )
  }

  return (
    <div className="bunk-demo rounded-2xl border border-m-line bg-m-bg p-6 sm:p-8">
      <div className="bunk-demo-grid grid items-start gap-8">
        <div className="min-w-0 space-y-6">
          <Stepper
            id={`${id}-held`}
            label="Classes held"
            value={sim.held}
            max={MAX_CLASSES}
            onChange={(held) => edit({ held })}
          />
          <Stepper
            id={`${id}-attended`}
            label="Classes attended"
            value={sim.attended}
            max={sim.held}
            onChange={(attended) => edit({ attended })}
          />
          <fieldset>
            <legend className="text-sm font-medium text-m-ink">
              Your college requires
            </legend>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {PRESETS.map((preset) => (
                <label key={preset} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name={`${id}-required`}
                    value={preset}
                    checked={required === preset}
                    onChange={() => {
                      touch()
                      setRequired(preset)
                    }}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-11 items-center justify-center rounded-lg border border-m-line bg-m-surface px-2 text-sm font-medium text-m-ink transition-colors peer-checked:border-m-mint peer-checked:bg-m-mint peer-checked:text-m-on-mint peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-m-mint">
                    {preset}%
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="flex min-w-0 flex-col items-center text-center">
          <div className="relative h-[190px] w-[190px]">
            <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden>
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgb(var(--m-line))"
                strokeWidth="8"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={state.color}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                transform="rotate(-90 60 60)"
                initial={false}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: reduce ? 0 : 0.2, ease: "easeOut" }}
              />
              <g transform={`rotate(${(required / 100) * 360 - 90} 60 60)`}>
                <rect
                  x="108"
                  y="58.5"
                  width="8"
                  height="3"
                  rx="1.5"
                  fill="rgb(var(--m-ink))"
                />
              </g>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-4xl font-semibold tabular-nums text-m-ink">
                {result.percentage === null
                  ? "\u2014"
                  : result.percentage.toFixed(1)}
                {result.percentage !== null && (
                  <span className="ml-0.5 text-lg">%</span>
                )}
              </p>
              <p className="mt-1 text-xs text-m-ink-muted">
                {result.attended} of {result.held} classes
              </p>
            </div>
          </div>
          <div
            className="mt-4 min-h-24 w-full"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <p
              className="flex items-center justify-center gap-2 text-sm font-medium"
              style={{ color: state.color }}
            >
              <state.Icon className="h-4 w-4 shrink-0" aria-hidden />
              {state.label}
            </p>
            <p className="mt-2 text-base font-semibold leading-relaxed text-m-ink">
              {sentence}
            </p>
          </div>
          <div className="grid w-full gap-2">
            <button
              type="button"
              disabled={sim.held >= MAX_CLASSES}
              onClick={() => add("skip")}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-m-coral/30 bg-m-surface px-4 text-sm font-medium text-m-coral disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-4 w-4" aria-hidden />
              Skip the next class
            </button>
            <button
              type="button"
              disabled={sim.held >= MAX_CLASSES}
              onClick={() => add("attend")}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-m-mint px-4 text-sm font-medium text-m-on-mint disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check className="h-4 w-4" aria-hidden />
              Attend it
            </button>
          </div>
          <div className="mt-4 min-h-12 w-full">
            <div
              className="flex flex-wrap justify-center gap-1"
              aria-label="Classes you simulated"
            >
              {sim.history.map((attended, index) => (
                <span
                  key={index}
                  title={attended ? "Attended" : "Skipped"}
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full",
                    attended
                      ? "bg-m-mint text-m-on-mint"
                      : "bg-m-coral text-white"
                  )}
                >
                  {attended ? (
                    <Check className="h-3 w-3" aria-hidden />
                  ) : (
                    <X className="h-3 w-3" aria-hidden />
                  )}
                  <span className="sr-only">
                    {attended ? "Attended" : "Skipped"}
                  </span>
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setSim(START)
                setRequired(75)
              }}
              className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs text-m-ink-muted hover:text-m-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Reset calculator
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
