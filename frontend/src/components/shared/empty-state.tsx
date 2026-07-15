import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: { label: string; onClick: () => void }
  /** "ticket" (default) is a dashed-border card; "row" is a slimmer
   * treatment for use inside a table's colspan empty-state cell. */
  variant?: "ticket" | "row"
  className?: string
}

/**
 * Shared empty state: a quiet dashed-border card that reads as an invitation
 * to act — icon, plain title, one clarifying line, optional action.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  variant = "ticket",
  className,
}: EmptyStateProps) {
  if (variant === "row") {
    return (
      <div
        className={cn(
          "flex flex-col items-center gap-2 px-4 py-10 text-center",
          className
        )}
      >
        <Icon className="h-6 w-6 text-muted-foreground/60" />
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
        {action ? (
          <Button size="sm" variant="outline" onClick={action.onClick} className="mt-1">
            {action.label}
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-dashed border-border bg-card",
        className
      )}
    >
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/[0.08]">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-display text-base font-semibold text-foreground">
          {title}
        </h3>
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
        {action ? (
          <Button onClick={action.onClick} size="sm" className="mt-2">
            {action.label}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
