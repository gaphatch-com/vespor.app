"use client"

import { useId } from "react"
import { cn } from "@/lib/utils"

/**
 * The Vespor mark.
 *
 * Concept: a ticket-stub tile — a rounded indigo (or, in dark mode, coral)
 * tile with a single semicircular notch bitten out of the top edge, the way
 * a bus pass or admit card is punched at the counter. Inside it, the "V" is
 * not a typeset letter but a drawn pen stroke: a heavy downstroke into a
 * light upstroke, the taper of a fountain pen filling out a form — the same
 * red-pen-on-paper world as the `--secondary` "rust" token and the
 * perforated/torn-paper motifs used across the marketing pages.
 *
 * Colors are read from the MD3 CSS variables (`--primary`,
 * `--primary-foreground`) so the mark repaints itself for dark mode
 * automatically — never hardcode hex here.
 */

interface LogoMarkProps {
  /** Rendered size in pixels (square). */
  size?: number
  /** Tilt the tile -4deg, like a pinned piece of tape — used on marketing headers. */
  tilt?: boolean
  className?: string
  /** Set false when the mark sits next to visible "Vespor" text, to avoid double-announcing the name. */
  "aria-hidden"?: boolean
}

export function LogoMark({
  size = 36,
  tilt = false,
  className,
  ...aria
}: LogoMarkProps) {
  const uid = useId()
  const maskId = `vespor-notch-${uid}`
  const hidden = aria["aria-hidden"]

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      role={hidden ? undefined : "img"}
      aria-label={hidden ? undefined : "Vespor"}
      aria-hidden={hidden}
      className={cn(tilt && "rotate-[-4deg]", "shrink-0", className)}
    >
      <mask id={maskId}>
        <rect x="0" y="0" width="36" height="36" rx="8" fill="#fff" />
        <circle cx="24" cy="0" r="4" fill="#000" />
      </mask>
      <rect
        x="0"
        y="0"
        width="36"
        height="36"
        rx="8"
        fill="hsl(var(--primary))"
        mask={`url(#${maskId})`}
      />
      <path
        d="M9 9 L17 27"
        stroke="hsl(var(--primary-foreground))"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M17 27 L25 9"
        stroke="hsl(var(--primary-foreground))"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

interface LogoProps {
  /** Icon size in pixels. */
  size?: number
  /** Tilt the icon tile -4deg — used on marketing headers, not app chrome. */
  tilt?: boolean
  /** Render the "Vespor" wordmark next to the icon. Set false for icon-only placements (sidebars, avatars). */
  showWordmark?: boolean
  /** Tailwind classes for the icon's <svg>. */
  className?: string
  /** Tailwind classes for the wordmark text — defaults to text-xl. */
  textClassName?: string
}

/**
 * Icon + wordmark pairing. Renders as a fragment (icon, then text) so it
 * drops straight into an existing `<Link className="flex items-center gap-2">`
 * without adding a redundant flex wrapper.
 */
export function Logo({
  size = 36,
  tilt = false,
  showWordmark = true,
  className,
  textClassName = "text-xl",
}: LogoProps) {
  return (
    <>
      <LogoMark
        size={size}
        tilt={tilt}
        className={className}
        aria-hidden={showWordmark}
      />
      {showWordmark && (
        <span
          className={cn(
            "font-display font-extrabold tracking-tight text-foreground",
            textClassName
          )}
        >
          Vespor
        </span>
      )}
    </>
  )
}
