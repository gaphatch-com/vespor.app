"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"

// Mint page background per theme — design/tokens.json `bg`.
const THEME_COLORS = {
  light: "#F3FBF6",
  dark: "#0F1A15",
}

/**
 * Keeps the browser UI tint (the iOS status-bar / Android chrome area) matching
 * the active theme, so the notch area doesn't stay black in light mode. Updates
 * the <meta name="theme-color"> that Next renders from the root viewport, and
 * re-syncs whenever the user toggles the theme.
 */
export function ThemeColorMeta() {
  const { resolvedTheme } = useTheme()
  const pathname = usePathname()

  useEffect(() => {
    if (document.querySelector(".college-theme")) return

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
  }, [pathname, resolvedTheme])

  return null
}
