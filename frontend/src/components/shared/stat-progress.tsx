import * as React from "react"

import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

export interface StatProgressProps
  extends React.ComponentPropsWithoutRef<typeof Progress> {
  className?: string
  /** Hex or CSS-var color override for the fill, e.g. a per-subject color. */
  color?: string
}

/**
 * Thin wrapper around the shadcn `Progress` primitive that accepts a
 * `color` override, applied to the indicator via a CSS variable + an
 * arbitrary attribute-selector variant — so custom colors work without
 * forking `components/ui/progress.tsx`.
 */
export const StatProgress = React.forwardRef<
  React.ElementRef<typeof Progress>,
  StatProgressProps
>(({ color, className, style, ...props }, ref) => (
  <Progress
    ref={ref}
    className={cn(
      color && "[&>[data-state]]:bg-[var(--stat-progress-color)]",
      className
    )}
    style={
      color
        ? ({ "--stat-progress-color": color, ...style } as React.CSSProperties)
        : style
    }
    {...props}
  />
))
StatProgress.displayName = "StatProgress"
