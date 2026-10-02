"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion"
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
import { Mascot, type MascotPose } from "@/components/brand/mascot"
import {
  bunkDemo,
  simulate,
  type SimState,
} from "@/features/marketing/bunk-demo"
import { track } from "@/features/marketing/track"
import { cn } from "@/lib/utils"

const STATE = {
  safe: {
    label: "On track",
    Icon: CheckCircle2,
    text: "text-m-mint-deep",
    ring: "#2FBF87",
    glow: "rgba(47,191,135,0.35)",
    tint: "from-[#e3f7ec] via-white to-[#f2fbf6]",
    pose: "celebrating" as MascotPose,
  },
  caution: {
    label: "Close to the limit",
    Icon: AlertTriangle,
    text: "text-[#9a6a00]",
    ring: "#F5B83D",
    glow: "rgba(245,184,61,0.35)",
    tint: "from-[#fff6d6] via-white to-[#fffaf0]",
    pose: "thinking" as MascotPose,
  },
  critical: {
    label: "Below requirement",
    Icon: AlertOctagon,
    text: "text-m-coral",
    ring: "#E2553E",
    glow: "rgba(226,85,62,0.32)",
    tint: "from-[#fdeae6] via-white to-[#fff6f4]",
    pose: "thinking" as MascotPose,
  },
  none: {
    label: "Nothing counted yet",
    Icon: MinusCircle,
    text: "text-m-ink-muted",
    ring: "#B8CFC2",
    glow: "rgba(184,207,194,0.3)",
    tint: "from-[#f3fbf6] via-white to-[#f3fbf6]",
    pose: "waving" as MascotPose,
  },
} as const

const PRESETS = [65, 75, 80, 85]
const START: SimState = { held: 27, attended: 23, history: [] }

/** An animated number that counts toward its value. */
function CountUp({
  value,
  decimals = 0,
}: {
  value: number
  decimals?: number
}) {
  const reduce = useReducedMotion()
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) => v.toFixed(decimals))
  useEffect(() => {
    if (reduce) {
      mv.set(value)
      return
    }
    const c = animate(mv, value, { duration: 0.6, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [mv, reduce, value])
  return <motion.span>{text}</motion.span>
}

function Stepper({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  onChange: (n: number) => void
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-extrabold text-m-ink">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`One fewer: ${label}`}
            onClick={() => onChange(Math.max(min, value - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-m-line bg-white text-m-ink transition hover:border-m-mint active:scale-90"
          >
            <Minus className="h-4 w-4" aria-hidden />
          </button>
          <span className="w-12 text-center text-2xl font-black tabular-nums text-m-ink">
            <CountUp value={value} />
          </span>
          <button
            type="button"
            aria-label={`One more: ${label}`}
            onClick={() => onChange(Math.min(max, value + 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-m-line bg-white text-m-ink transition hover:border-m-mint active:scale-90"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        className="mint-range mt-3 w-full"
        style={{ "--fill": `${pct}%` } as React.CSSProperties}
      />
    </div>
  )
}

/** "Can I skip?": a playable attendance simulator running the app's maths. */
export function BunkDemo() {
  const reduce = useReducedMotion()
  const [sim, setSim] = useState<SimState>(START)
  const [required, setRequired] = useState(75)
  const tracked = useRef(false)

  const r = bunkDemo({ held: sim.held, attended: sim.attended, required })
  const s = STATE[r.state]
  const pct = r.percentage ?? 0
  // The sentence sometimes opens with the label; don't say it twice.
  const sentence = r.sentence.startsWith(s.label)
    ? r.sentence
        .slice(s.label.length)
        .replace(/^[\s—–-]+/, "")
        .replace(/^./, (c) => c.toUpperCase())
    : r.sentence
  const C = 2 * Math.PI * 52

  function touch() {
    if (!tracked.current) {
      tracked.current = true
      track("bunk_demo_used")
    }
  }

  function set(next: Partial<SimState>) {
    touch()
    setSim((cur) => {
      const held = next.held ?? cur.held
      const attended = Math.min(next.attended ?? cur.attended, held)
      return { held, attended, history: next.history ?? cur.history }
    })
  }

  return (
    <motion.div
      className={cn(
        "relative overflow-hidden rounded-[36px] border border-m-line bg-gradient-to-br p-6 shadow-[0_30px_60px_-36px_rgba(18,38,30,0.45)] transition-colors duration-700 sm:p-10",
        s.tint
      )}
    >
      <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        {/* controls */}
        <div className="space-y-7">
          <Stepper
            id="bunk-held"
            label="Classes held"
            value={sim.held}
            min={0}
            max={120}
            onChange={(n) => set({ held: n })}
          />
          <Stepper
            id="bunk-attended"
            label="Classes attended"
            value={sim.attended}
            min={0}
            max={Math.max(sim.held, 1)}
            onChange={(n) => set({ attended: n })}
          />
          <div>
            <p
              className="text-sm font-extrabold text-m-ink"
              id="bunk-required-label"
            >
              Your college requires
            </p>
            <div
              role="radiogroup"
              aria-labelledby="bunk-required-label"
              className="mt-3 grid grid-cols-4 gap-2"
            >
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={required === p}
                  onClick={() => {
                    touch()
                    setRequired(p)
                  }}
                  className={cn(
                    "relative min-h-11 rounded-full px-2 text-sm font-black transition",
                    required === p
                      ? "text-m-on-mint"
                      : "border-2 border-m-line bg-white text-m-ink hover:border-m-mint"
                  )}
                >
                  {required === p && (
                    <motion.span
                      layoutId="required-pill"
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-[#45d39b] to-m-mint"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 30,
                      }}
                    />
                  )}
                  <span className="relative">{p}%</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* result */}
        <div
          className="flex flex-col items-center text-center"
          aria-live="polite"
        >
          <div className="relative">
            <motion.div
              aria-hidden
              // A radial gradient, not a blurred disc: the pulse is then a
              // GPU scale, and only a state change repaints the colour.
              className="absolute -inset-6 rounded-full transition-[background] duration-500 will-change-transform"
              style={{
                background: `radial-gradient(closest-side, ${s.glow}, transparent)`,
              }}
              animate={{ scale: reduce ? 1 : [1, 1.08, 1] }}
              transition={{
                scale: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
              }}
            />
            <svg
              viewBox="0 0 120 120"
              width="210"
              height="210"
              className="relative"
              aria-hidden
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(18,38,30,0.08)"
                strokeWidth="11"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="11"
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
                strokeDasharray={C}
                // Start empty so the ring draws in instead of snapping.
                initial={{ strokeDashoffset: C }}
                animate={{
                  strokeDashoffset: C * (1 - Math.min(pct, 100) / 100),
                  stroke: s.ring,
                }}
                transition={{ type: "spring", stiffness: 90, damping: 18 }}
              />
              {/* the requirement, marked on the ring */}
              <g transform={`rotate(${(required / 100) * 360 - 90} 60 60)`}>
                <rect
                  x="108"
                  y="58"
                  width="9"
                  height="4"
                  rx="2"
                  fill="#12261E"
                />
              </g>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-black tabular-nums text-m-ink">
                {r.percentage === null ? "—" : <CountUp value={pct} />}
                {r.percentage !== null && <span className="text-2xl">%</span>}
              </span>
              <span className="text-xs font-bold text-m-ink-muted">
                {r.attended} of {r.held}
              </span>
            </div>
            <AnimatePresence mode="popLayout">
              <motion.div
                key={s.pose}
                className="absolute -right-6 -top-4"
                initial={reduce ? false : { scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
              >
                <Mascot pose={s.pose} size={68} />
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={r.state + r.sentence}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <p
                className={cn(
                  "mt-4 flex items-center justify-center gap-2 text-lg font-black",
                  s.text
                )}
              >
                <s.Icon className="h-5 w-5" aria-hidden />
                {s.label}
              </p>
              <p className="mt-1 text-xl font-extrabold text-m-ink text-balance">
                {sentence}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* simulator */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                touch()
                setSim((cur) => simulate(cur, "skip"))
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-m-coral/40 bg-white px-5 text-sm font-black text-m-coral transition hover:-translate-y-0.5 hover:border-m-coral active:scale-95"
            >
              <X className="h-4 w-4" aria-hidden /> Skip the next class
            </button>
            <button
              type="button"
              onClick={() => {
                touch()
                setSim((cur) => simulate(cur, "attend"))
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-b from-[#45d39b] to-m-mint px-5 text-sm font-black text-m-on-mint transition hover:-translate-y-0.5 active:scale-95"
            >
              <Check className="h-4 w-4" aria-hidden /> Attend it
            </button>
          </div>
          <div
            className="mt-4 flex min-h-8 items-center justify-center gap-1.5"
            aria-label="Classes you simulated"
          >
            <AnimatePresence initial={false}>
              {sim.history.map((went, i) => (
                <motion.span
                  key={`${sim.held}-${i}-${went}`}
                  layout
                  initial={reduce ? false : { scale: 0, y: -8 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-white",
                    went ? "bg-m-mint" : "bg-m-coral"
                  )}
                  title={went ? "Attended" : "Skipped"}
                >
                  {went ? (
                    <Check className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <X className="h-3.5 w-3.5" aria-hidden />
                  )}
                  <span className="sr-only">
                    {went ? "Attended" : "Skipped"}
                  </span>
                </motion.span>
              ))}
            </AnimatePresence>
            {sim.history.length > 0 && (
              <button
                type="button"
                onClick={() => setSim(START)}
                aria-label="Start over"
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-m-ink-muted transition hover:bg-m-line hover:text-m-ink"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
              </button>
            )}
            {sim.history.length === 0 && (
              <span className="text-sm text-m-ink-muted">
                Try skipping a few and watch the ring.
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
