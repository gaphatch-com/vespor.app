import * as React from "react"

import { cn } from "@/lib/utils"

export interface NotchCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Kept for call-site compatibility; the corner notch is retired. */
  size?: "sm" | "md" | "lg"
  corner?: "top-right" | "top-left"
}

/**
 * Formerly carried the brand's punched-corner mask; that decoration is
 * retired. Now a plain content card — hairline border, whisper shadow —
 * identical in voice to `.panel`. Kept under its old name so existing
 * call sites don't churn.
 */
export const NotchCard = React.forwardRef<HTMLDivElement, NotchCardProps>(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ({ className, size, corner, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("panel rounded-xl text-card-foreground", className)}
      {...props}
    />
  )
)
NotchCard.displayName = "NotchCard"
