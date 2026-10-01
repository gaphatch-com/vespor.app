"use client"

import { useRef, useState } from "react"
import { AlertOctagon, AlertTriangle, CheckCircle2, MinusCircle } from "lucide-react"
import { bunkDemo } from "@/features/marketing/bunk-demo"
import { track } from "@/features/marketing/track"
import { cn } from "@/lib/utils"

const STATE = {
  safe: { label: "On track", Icon: CheckCircle2, text: "text-m-mint-deep", ring: "rgb(var(--m-mint))" },
  caution: { label: "Close to the limit", Icon: AlertTriangle, text: "text-m-ink", ring: "rgb(var(--m-butter))" },
  critical: { label: "Below requirement", Icon: AlertOctagon, text: "text-m-coral", ring: "rgb(var(--m-coral))" },
  none: { label: "Nothing counted yet", Icon: MinusCircle, text: "text-m-ink-muted", ring: "rgb(var(--m-line))" },
} as const

function NumberField({
  id,
  label,
  value,
  onChange,
  suffix,
}: {
  id: string
  label: string
  value: number
  onChange: (n: number) => void
  suffix?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold text-m-ink">
        {label}
      </label>
      <div className="mt-1 flex items-center rounded-2xl border-2 border-m-line bg-m-surface focus-within:border-m-mint">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.valueAsNumber)}
          className="h-12 w-full rounded-2xl bg-transparent px-4 text-lg font-extrabold text-m-ink outline-none"
        />
        {suffix && <span className="pr-4 font-bold text-m-ink-muted">{suffix}</span>}
      </div>
    </div>
  )
}

/** "Can I skip?" on the home page, running the app's own maths. */
export function BunkDemo() {
  const [held, setHeld] = useState(27)
  const [attended, setAttended] = useState(23)
  const [required, setRequired] = useState(75)
  const tracked = useRef(false)

  const r = bunkDemo({ held, attended, required })
  const s = STATE[r.state]
  const pct = r.percentage ?? 0
  const c = 2 * Math.PI * 52

  function change(set: (n: number) => void) {
    return (n: number) => {
      set(n)
      if (!tracked.current) {
        tracked.current = true
        track("bunk_demo_used")
      }
    }
  }

  return (
    <div className="grid items-center gap-8 rounded-[32px] border border-m-line bg-m-surface p-6 sm:p-10 md:grid-cols-2">
      <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-1">
        <NumberField id="bunk-held" label="Classes held" value={held} onChange={change(setHeld)} />
        <NumberField id="bunk-attended" label="Classes attended" value={attended} onChange={change(setAttended)} />
        <NumberField id="bunk-required" label="Required" value={required} onChange={change(setRequired)} suffix="%" />
      </div>

      <div className="flex flex-col items-center text-center" aria-live="polite">
        <svg viewBox="0 0 120 120" width="180" height="180" aria-hidden>
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgb(var(--m-line))" strokeWidth="12" />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke={s.ring}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${(Math.min(pct, 100) / 100) * c} ${c}`}
            transform="rotate(-90 60 60)"
            className="transition-[stroke-dasharray] duration-500"
          />
          <text x="60" y="68" textAnchor="middle" fontSize="24" fontWeight="900" fill="rgb(var(--m-ink))">
            {r.percentage === null ? "—" : `${Math.round(pct)}%`}
          </text>
        </svg>
        <p className={cn("mt-3 flex items-center gap-2 text-lg font-black", s.text)}>
          <s.Icon className="h-5 w-5" aria-hidden />
          {s.label}
        </p>
        <p className="mt-1 text-xl font-extrabold text-m-ink text-balance">{r.sentence}</p>
        <p className="mt-2 text-sm text-m-ink-muted">
          {r.attended} of {r.held} classes · {r.percentage === null ? "no classes yet" : `${r.percentage}%`}
        </p>
      </div>
    </div>
  )
}
