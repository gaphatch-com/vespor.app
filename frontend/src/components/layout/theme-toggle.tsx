"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Monitor, Moon, Sun } from "lucide-react"

const ORDER = ["system", "light", "dark"] as const
type Mode = (typeof ORDER)[number]

const LABEL: Record<Mode, string> = {
  system: "Theme: follows your device",
  light: "Theme: light",
  dark: "Theme: dark",
}

/** Cycles system → light → dark. Starts on the device setting. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const mode: Mode = mounted && (theme === "light" || theme === "dark") ? theme : "system"
  const next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length]
  const Icon = mode === "light" ? Sun : mode === "dark" ? Moon : Monitor

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-m-ink hover:bg-m-line"
      aria-label={`${LABEL[mode]}. Switch to ${next === "system" ? "device setting" : next}.`}
      title={LABEL[mode]}
    >
      <Icon className="h-5 w-5" aria-hidden />
    </button>
  )
}
