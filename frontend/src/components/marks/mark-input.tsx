"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// Inline mark entry. Saves on blur or Enter, reverts on Escape.
//
// No save button: entering a term's marks is twenty small edits in a row, and
// a button turns that into forty interactions. The cost is that failure has to
// be visible without one — hence the rollback and the inline error.

type Props = {
  initial: number | null
  max: number
  disabled?: boolean
  onSave: (value: number | null) => Promise<void>
  label: string
}

export function MarkInput({ initial, max, disabled, onSave, label }: Props) {
  const [value, setValue] = useState(initial === null ? "" : String(initial))
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Keep in step when the server sends a different number than we hold — an
  // import, or the same subject edited in another tab.
  useEffect(() => {
    setValue(initial === null ? "" : String(initial))
  }, [initial])

  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 1200)
    return () => clearTimeout(t)
  }, [saved])

  function revert() {
    setValue(initial === null ? "" : String(initial))
    setError(null)
  }

  async function commit() {
    const trimmed = value.trim()
    if (String(initial ?? "") === trimmed) {
      setError(null)
      return
    }

    if (trimmed === "") {
      await push(null)
      return
    }
    const n = Number(trimmed)
    if (!Number.isFinite(n)) {
      setError("Numbers only")
      return
    }
    if (n < 0) {
      setError("Cannot be negative")
      return
    }
    if (n > max) {
      setError(`Cannot exceed ${max}`)
      return
    }
    await push(n)
  }

  async function push(next: number | null) {
    setBusy(true)
    setError(null)
    try {
      await onSave(next)
      setSaved(true)
    } catch (e) {
      // Roll back to what the server still believes, so the field never shows
      // a number that was not actually stored.
      setError(e instanceof Error ? e.message : "Could not save")
      setValue(initial === null ? "" : String(initial))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-0.5">
      <div className="flex items-center gap-1">
        <input
          ref={inputRef}
          aria-label={label}
          inputMode="decimal"
          disabled={disabled || busy}
          value={value}
          placeholder="—"
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              inputRef.current?.blur()
            }
            if (e.key === "Escape") {
              e.preventDefault()
              revert()
              inputRef.current?.blur()
            }
          }}
          className={cn(
            "h-8 w-14 rounded-md border bg-card px-2 text-right text-sm tabular-nums text-foreground outline-hidden transition-colors",
            "focus:border-primary focus:ring-1 focus:ring-primary",
            error ? "border-critical" : saved ? "border-safe" : "border-border",
            (disabled || busy) && "opacity-60"
          )}
        />
        <span className="text-xs tabular-nums text-muted-foreground">
          / {max}
        </span>
      </div>
      {error ? (
        <span className="text-[10px] text-critical" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  )
}
