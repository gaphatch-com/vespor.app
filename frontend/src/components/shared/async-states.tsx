"use client"

import { AlertTriangle, RotateCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export {
  EmptyState,
  type EmptyStateProps,
} from "@/components/shared/empty-state"

/**
 * Loading state. Page-level default is 4 rows; hub sections pass rows={2}.
 * Shapes are generic on purpose — skeletons that mimic exact layouts rot.
 */
export function PageSkeleton({
  rows = 4,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn("space-y-3", className)}
      role="status"
      aria-label="Loading"
    >
      <Skeleton className="h-8 w-48" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-xl" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  )
}

/**
 * Error state — rendered when a hook reports `isError` OR `degraded`.
 * Never rendered as an empty state; never rendered without a retry.
 */
export function ErrorCard({
  onRetry,
  title = "Couldn't load this",
  body = "Something went wrong on our side — your data is safe.",
  className,
}: {
  onRetry: () => void
  title?: string
  body?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "panel flex flex-col items-center gap-3 rounded-xl px-6 py-10 text-center",
        className
      )}
    >
      <AlertTriangle aria-hidden className="h-5 w-5 text-caution" />
      <p className="font-display text-base font-semibold text-foreground">
        {title}
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
      <Button size="sm" variant="outline" onClick={onRetry} className="mt-1">
        <RotateCw aria-hidden className="mr-1.5 h-3.5 w-3.5" />
        Retry
      </Button>
    </div>
  )
}
