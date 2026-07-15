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
 * The Control Room page opener: a mono instrument label + `font-display` title
 * + subtitle, with an optional action on the right. Shared across the app so
 * every screen boots the same way.
 */
export function PageHeader({ eyebrow, title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <span className="label-mono text-primary">{eyebrow}</span>
        ) : null}
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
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
