import { type ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Formerly a pointer-driven 3D tilt. Retired: the tilt read as a gimmick, and
 * a card that holds still reads as more expensive. Kept as a passthrough so
 * existing call sites don't change; depth now comes from the panel treatment.
 */
export function TiltCard({
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  max = 0,
  className,
}: {
  children: ReactNode
  max?: number
  className?: string
}) {
  return <div className={cn(className)}>{children}</div>
}
