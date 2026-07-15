import { type ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PanelProps {
  /** Mono uppercase panel title (the instrument label). */
  title?: string
  /** Right-aligned slot in the panel header — a StatusLamp, action, or value. */
  headerRight?: ReactNode
  /** Draw corner registration ticks (the structural signature). Default true. */
  ticks?: boolean
  /** Overlay faint CRT scanlines on the panel body. */
  scan?: boolean
  className?: string
  bodyClassName?: string
  children: ReactNode
}

/**
 * The Control Room content container: a machined instrument panel — hairline
 * seam, inner top light, a mono header rail, and optional corner registration
 * ticks. The default surface for everything in the redesign.
 */
export function Panel({
  title,
  headerRight,
  ticks = true,
  scan = false,
  className,
  bodyClassName,
  children,
}: PanelProps) {
  return (
    <section
      className={cn(
        "panel relative overflow-hidden rounded-md",
        ticks && "tick-corners",
        className
      )}
    >
      {scan ? (
        <div aria-hidden className="scanlines pointer-events-none absolute inset-0 opacity-50" />
      ) : null}

      {title || headerRight ? (
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          {title ? <h2 className="label-mono">{title}</h2> : <span />}
          {headerRight}
        </header>
      ) : null}

      <div className={cn("relative p-4", bodyClassName)}>{children}</div>
    </section>
  )
}
