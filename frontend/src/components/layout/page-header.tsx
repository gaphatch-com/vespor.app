import { type ReactNode } from "react"

interface PageHeaderProps {
  /** Small mono uppercase eyebrow above the title — the calm document accent. */
  eyebrow?: string
  /** Page title. ReactNode so a page can add a `font-serif-accent` word. */
  title: ReactNode
  subtitle?: string
  /** Right-aligned action(s), e.g. a primary button. */
  action?: ReactNode
}

/**
 * The one way every authenticated app page opens: a consistent eyebrow + title
 * + subtitle, with an optional action on the right. Replaces the ad-hoc
 * per-page headers so the app feels like one product.
 */
export function PageHeader({ eyebrow, title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-secondary/80">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[28px]">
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
