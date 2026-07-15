import { type ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PanelProps {
  /** Section title, sentence case (e.g. "Today's agenda"). */
  title?: string
  /** Right-aligned slot in the header — a link, action, or status. */
  headerRight?: ReactNode
  /** Kept for call-site compatibility; decoration is retired. */
  ticks?: boolean
  scan?: boolean
  className?: string
  bodyClassName?: string
  children: ReactNode
}

/**
 * The one content container: a white card with a hairline border, a whisper of
 * shadow, and an optional quiet header row. No decoration — hierarchy comes
 * from type and spacing.
 */
export function Panel({
  title,
  headerRight,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ticks,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  scan,
  className,
  bodyClassName,
  children,
}: PanelProps) {
  return (
    <section className={cn("panel overflow-hidden rounded-xl", className)}>
      {title || headerRight ? (
        <header className="flex items-center justify-between gap-3 px-5 pb-0 pt-4">
          {title ? (
            <h2 className="text-[13px] font-semibold text-foreground">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {headerRight}
        </header>
      ) : null}

      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  )
}
