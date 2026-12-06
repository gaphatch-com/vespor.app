"use client"

import { cn } from "@/lib/utils"

/** The Vespor wing on a dark tile. Fixed brand colours, light and dark. */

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
  const hidden = aria["aria-hidden"]

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={hidden ? undefined : "img"}
      aria-label={hidden ? undefined : "Vespor"}
      aria-hidden={hidden}
      className={cn(tilt && "rotate-[-4deg]", "shrink-0", className)}
    >
      <rect width="64" height="64" rx="14" fill="#18201C" />
      <path
        transform="translate(8 15)"
        fill="#36BF8A"
        d="M2 24C13 8 30 12 47 1 39 16 24 14 2 24ZM0 31c10-10 24-8 36-15C29 29 15 25 0 31Z"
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
