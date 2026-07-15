"use client"

import { useEffect } from "react"
import { useTheme } from "next-themes"

// Surface colors per theme — keep in sync with --surface in globals.css.
const THEME_COLORS = {
  light: "#F3F6FA",
  dark: "#0B0E14",
}

/**
 * Keeps the browser UI tint (the iOS status-bar / Android chrome area) matching
 * the active theme, so the notch area doesn't stay black in light mode. Updates
 * the <meta name="theme-color"> that Next renders from the root viewport, and
 * re-syncs whenever the user toggles the theme.
 */
export function ThemeColorMeta() {
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const color =
      resolvedTheme === "dark" ? THEME_COLORS.dark : THEME_COLORS.light
    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    )
    if (!meta) {
      meta = document.createElement("meta")
      meta.setAttribute("name", "theme-color")
      document.head.appendChild(meta)
    }
    meta.setAttribute("content", color)
  }, [resolvedTheme])

  return null
}
