import { type ReactNode } from "react"

interface PageHeaderProps {
  /** JetBrains Mono uppercase eyebrow above the title — the instrument label. */
  eyebrow?: string
  /**
   * The page title. New code passes a plain string and puts its one italic
   * accent word in `accent`. `ReactNode` is still accepted so the surfaces that
   * have not migrated yet keep compiling — the rebuild plan specified `string`,
   * but tightening it here would break every unmigrated call site at once and
   * leave the build red for the whole parallel window.
   */
  title: ReactNode
  /**
   * Exactly ONE Instrument Serif italic accent word (two at most), rendered
   * after `title` in the primary orange. One per page — the editorial
   * signature. Serif accents live only here; pages never wrap their own
   * `<em className="serif-accent">` in body copy.
   */
  accent?: string
  subtitle?: string
  /** Right-aligned action(s) — usually one primary Button. */
  actions?: ReactNode
  /** @deprecated Use `actions`. Kept so unmigrated call sites still build. */
  action?: ReactNode
}

/**
 * The shared page opener. Hierarchy comes from type, not decoration:
 * mono eyebrow → large display title with one serif accent → quiet subtitle.
 */
export function PageHeader({
  eyebrow,
  title,
  accent,
  subtitle,
  actions,
  action,
}: PageHeaderProps) {
  const trailing = actions ?? action

  return (
    <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-foreground">
          {title}
          {accent ? (
            <>
              {" "}
              <em className="serif-accent">{accent}</em>
            </>
          ) : null}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {trailing ? (
        <div className="flex shrink-0 items-center gap-2">{trailing}</div>
      ) : null}
    </div>
  )
}
