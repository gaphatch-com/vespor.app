import { type ReactNode } from "react"

interface PageHeaderProps {
  /** Mono uppercase eyebrow above the title — the instrument label. */
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  /** Right-aligned action(s), e.g. a primary button. */
  action?: ReactNode
}

/**
 * The shared page opener: a quiet title + one-line subtitle, with an optional
 * action on the right. Hierarchy comes from type, not decoration.
 */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action ? (
        <div className="flex shrink-0 items-center gap-2">{action}</div>
      ) : null}
    </div>
  )
}
