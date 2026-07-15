"use client"

import { useMemo, useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

// Real-world hardware reference values — the resistor color code is a fixed
// physical standard, so hex here (unlike the rest of the app) is correct.
const COLOR_HEX: Record<string, string> = {
  black: "#000000",
  brown: "#7B3F00",
  red: "#FF0000",
  orange: "#FF8C00",
  yellow: "#FFD700",
  green: "#008000",
  blue: "#0000FF",
  violet: "#8B00FF",
  grey: "#808080",
  white: "#FFFFFF",
  gold: "#D4AF37",
  silver: "#C0C0C0",
}

interface Band {
  color: string
  label: string
  value: number
}

// Band 1 & 2 — significant-figure digits.
const DIGIT_BANDS: Band[] = [
  { color: "black", label: "Black", value: 0 },
  { color: "brown", label: "Brown", value: 1 },
  { color: "red", label: "Red", value: 2 },
  { color: "orange", label: "Orange", value: 3 },
  { color: "yellow", label: "Yellow", value: 4 },
  { color: "green", label: "Green", value: 5 },
  { color: "blue", label: "Blue", value: 6 },
  { color: "violet", label: "Violet", value: 7 },
  { color: "grey", label: "Grey", value: 8 },
  { color: "white", label: "White", value: 9 },
]

// Band 3 — multiplier (power of ten).
const MULTIPLIER_BANDS: Band[] = [
  { color: "black", label: "Black (×1)", value: 1 },
  { color: "brown", label: "Brown (×10)", value: 10 },
  { color: "red", label: "Red (×100)", value: 100 },
  { color: "orange", label: "Orange (×1k)", value: 1_000 },
  { color: "yellow", label: "Yellow (×10k)", value: 10_000 },
  { color: "green", label: "Green (×100k)", value: 100_000 },
  { color: "blue", label: "Blue (×1M)", value: 1_000_000 },
  { color: "violet", label: "Violet (×10M)", value: 10_000_000 },
  { color: "grey", label: "Grey (×100M)", value: 100_000_000 },
  { color: "white", label: "White (×1G)", value: 1_000_000_000 },
  { color: "gold", label: "Gold (×0.1)", value: 0.1 },
  { color: "silver", label: "Silver (×0.01)", value: 0.01 },
]

// Band 4 — tolerance percentage.
const TOLERANCE_BANDS: Band[] = [
  { color: "brown", label: "Brown (±1%)", value: 1 },
  { color: "red", label: "Red (±2%)", value: 2 },
  { color: "green", label: "Green (±0.5%)", value: 0.5 },
  { color: "blue", label: "Blue (±0.25%)", value: 0.25 },
  { color: "violet", label: "Violet (±0.1%)", value: 0.1 },
  { color: "grey", label: "Grey (±0.05%)", value: 0.05 },
  { color: "gold", label: "Gold (±5%)", value: 5 },
  { color: "silver", label: "Silver (±10%)", value: 10 },
]

function formatOhms(ohms: number): string {
  const abs = Math.abs(ohms)
  let divisor = 1
  let suffix = "Ω"
  if (abs >= 1e9) {
    divisor = 1e9
    suffix = "GΩ"
  } else if (abs >= 1e6) {
    divisor = 1e6
    suffix = "MΩ"
  } else if (abs >= 1e3) {
    divisor = 1e3
    suffix = "kΩ"
  }
  const rounded = parseFloat((ohms / divisor).toFixed(3))
  return `${rounded} ${suffix}`
}

function Swatch({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-border/60"
      style={{ backgroundColor: COLOR_HEX[color] }}
      aria-hidden="true"
    />
  )
}

function BandSelect({
  label,
  bands,
  index,
  onChange,
}: {
  label: string
  bands: Band[]
  index: number
  onChange: (index: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Select value={String(index)} onValueChange={(v) => onChange(Number(v))}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {bands.map((b, i) => (
            <SelectItem key={b.label} value={String(i)}>
              <span className="flex items-center gap-2">
                <Swatch color={b.color} />
                {b.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/**
 * Interactive 4-band resistor color-code calculator: pick each band, see the
 * resistor redraw with matching bands, and read off the computed resistance
 * + tolerance.
 */
export function Resistor() {
  const [d1, setD1] = useState(4) // yellow
  const [d2, setD2] = useState(7) // violet
  const [mult, setMult] = useState(2) // red ×100
  const [tol, setTol] = useState(6) // gold ±5%

  const band1 = DIGIT_BANDS[d1]
  const band2 = DIGIT_BANDS[d2]
  const band3 = MULTIPLIER_BANDS[mult]
  const band4 = TOLERANCE_BANDS[tol]

  const resistance = useMemo(() => {
    const digits = band1.value * 10 + band2.value
    return digits * band3.value
  }, [band1, band2, band3])

  return (
    <div className="flex flex-col gap-6">
      <div className="panel flex flex-col items-center gap-4 rounded-xl p-6">
        <svg
          viewBox="0 0 240 100"
          className="h-24 w-full max-w-sm"
          role="img"
          aria-label={`Resistor with bands ${band1.label}, ${band2.label}, ${band3.label}, ${band4.label}`}
        >
          <line x1="0" y1="50" x2="42" y2="50" stroke="hsl(var(--border))" strokeWidth="4" />
          <line x1="198" y1="50" x2="240" y2="50" stroke="hsl(var(--border))" strokeWidth="4" />
          <rect
            x="42"
            y="24"
            width="156"
            height="52"
            rx="16"
            fill="hsl(var(--muted))"
            stroke="hsl(var(--border))"
            strokeWidth="1.5"
          />
          <rect x="72" y="24" width="12" height="52" fill={COLOR_HEX[band1.color]} />
          <rect x="94" y="24" width="12" height="52" fill={COLOR_HEX[band2.color]} />
          <rect x="116" y="24" width="12" height="52" fill={COLOR_HEX[band3.color]} />
          <rect x="160" y="24" width="12" height="52" fill={COLOR_HEX[band4.color]} />
        </svg>

        <div className="text-center">
          <div className="readout font-display text-3xl font-semibold text-foreground">
            {formatOhms(resistance)}
          </div>
          <div className="mt-1 text-xs font-medium text-muted-foreground">
            ± {band4.value}% tolerance
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <BandSelect label="Band 1 (digit)" bands={DIGIT_BANDS} index={d1} onChange={setD1} />
        <BandSelect label="Band 2 (digit)" bands={DIGIT_BANDS} index={d2} onChange={setD2} />
        <BandSelect
          label="Band 3 (multiplier)"
          bands={MULTIPLIER_BANDS}
          index={mult}
          onChange={setMult}
        />
        <BandSelect
          label="Band 4 (tolerance)"
          bands={TOLERANCE_BANDS}
          index={tol}
          onChange={setTol}
        />
      </div>
    </div>
  )
}
