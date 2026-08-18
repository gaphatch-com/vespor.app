"use client"

import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

type Category = "length" | "mass" | "data"

interface UnitDef {
  key: string
  label: string
  /** Multiplier to convert 1 of this unit into the category's base unit. */
  toBase: number
}

// Data uses decimal (1000-based) multiples, matching the SI-prefixes tab
// elsewhere in the toolbox rather than the binary (1024-based) convention.
const CATEGORIES: Record<Category, { label: string; base: string; units: UnitDef[] }> = {
  length: {
    label: "Length",
    base: "meters",
    units: [
      { key: "mm", label: "Millimeters (mm)", toBase: 0.001 },
      { key: "cm", label: "Centimeters (cm)", toBase: 0.01 },
      { key: "m", label: "Meters (m)", toBase: 1 },
      { key: "km", label: "Kilometers (km)", toBase: 1000 },
      { key: "in", label: "Inches (in)", toBase: 0.0254 },
      { key: "ft", label: "Feet (ft)", toBase: 0.3048 },
      { key: "mi", label: "Miles (mi)", toBase: 1609.344 },
    ],
  },
  mass: {
    label: "Mass",
    base: "kilograms",
    units: [
      { key: "mg", label: "Milligrams (mg)", toBase: 0.000001 },
      { key: "g", label: "Grams (g)", toBase: 0.001 },
      { key: "kg", label: "Kilograms (kg)", toBase: 1 },
      { key: "lb", label: "Pounds (lb)", toBase: 0.45359237 },
      { key: "oz", label: "Ounces (oz)", toBase: 0.028349523125 },
    ],
  },
  data: {
    label: "Data",
    base: "bits",
    units: [
      { key: "bit", label: "Bits", toBase: 1 },
      { key: "byte", label: "Bytes", toBase: 8 },
      { key: "KB", label: "Kilobytes (KB)", toBase: 8_000 },
      { key: "MB", label: "Megabytes (MB)", toBase: 8_000_000 },
      { key: "GB", label: "Gigabytes (GB)", toBase: 8_000_000_000 },
      { key: "TB", label: "Terabytes (TB)", toBase: 8_000_000_000_000 },
    ],
  },
}

function formatNumber(n: number): string {
  if (!isFinite(n)) return ""
  if (n === 0) return "0"
  const abs = Math.abs(n)
  if (abs >= 1e9 || abs < 1e-6) return n.toExponential(4)
  const fixed = n.toPrecision(6)
  return fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed
}

/**
 * Live unit converter: pick a category, type a value into any unit, and
 * every other unit in that category updates from the same base value.
 */
export function UnitConverter() {
  const [category, setCategory] = useState<Category>("length")
  const [activeUnit, setActiveUnit] = useState("m")
  const [rawValue, setRawValue] = useState("1")

  const def = CATEGORIES[category]

  const base = useMemo(() => {
    const parsed = parseFloat(rawValue)
    if (!isFinite(parsed)) return null
    const unit = def.units.find((u) => u.key === activeUnit)
    return unit ? parsed * unit.toBase : null
  }, [rawValue, activeUnit, def])

  function onSwitchCategory(next: Category) {
    setCategory(next)
    setActiveUnit(CATEGORIES[next].units[Math.floor(CATEGORIES[next].units.length / 2)].key)
    setRawValue("1")
  }

  function onFieldChange(unitKey: string, text: string) {
    setActiveUnit(unitKey)
    setRawValue(text)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="inline-flex w-full flex-wrap gap-2 sm:w-auto">
        {(Object.keys(CATEGORIES) as Category[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onSwitchCategory(key)}
            className={cn(
              "flex-1 rounded-md border px-4 py-1.5 text-sm font-medium transition-colors duration-150 sm:flex-none",
              category === key
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            {CATEGORIES[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {def.units.map((u) => {
          const isActive = u.key === activeUnit
          const value = isActive
            ? rawValue
            : base === null
              ? ""
              : formatNumber(base / u.toBase)
          return (
            <div key={u.key} className="flex flex-col gap-1.5">
              <label
                htmlFor={`unit-${u.key}`}
                className="text-xs font-medium text-muted-foreground"
              >
                {u.label}
              </label>
              <Input
                id={`unit-${u.key}`}
                inputMode="decimal"
                value={value}
                onChange={(e) => onFieldChange(u.key, e.target.value)}
                className="readout"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
