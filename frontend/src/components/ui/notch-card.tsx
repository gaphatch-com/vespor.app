import * as React from "react"

import { cn } from "@/lib/utils"

export interface NotchCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Notch size — scales the punched-circle radius/offset. Defaults to "md". */
  size?: "sm" | "md" | "lg"
  /** Which corner the notch is punched from. Defaults to "top-right". */
  corner?: "top-right" | "top-left"
}

/**
 * `Card`, plus the ticket-stub corner notch used across the brand's
 * marketing surfaces (see `.vespor-notch` in globals.css and
 * `components/brand/logo.tsx` for the reference geometry). This is the
 * default content-card treatment for the authenticated app — reserve the
 * notch for cards like this, not for repeated small nav rows or list items.
 */
export const NotchCard = React.forwardRef<HTMLDivElement, NotchCardProps>(
  ({ className, size = "md", corner = "top-right", ...props }, ref) => (
    <div
      ref={ref}
      data-notch-size={size}
      data-notch-corner={corner}
      className={cn(
        "vespor-notch rounded-xl border bg-card text-card-foreground shadow",
        className
      )}
      {...props}
    />
  )
)
NotchCard.displayName = "NotchCard"
