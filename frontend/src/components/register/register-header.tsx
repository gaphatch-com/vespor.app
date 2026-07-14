import { cn } from "@/lib/utils"

interface RegisterHeaderProps {
  /** Mono eyebrow, e.g. "Register · Subjects". Rendered uppercase. */
  eyebrow: string
  title: string
  subtitle?: string
  /** Right-aligned actions (buttons, filters). */
  action?: React.ReactNode
  className?: string
}

/**
 * The section masthead shared by every page in the authenticated app — the
 * top of the student's register page. Mono eyebrow (the "section" of the
 * register), a heavy display title, and a short coral ink-rule beneath it.
 * Using one header everywhere is what makes the 16 pages read as one document.
 */
export function RegisterHeader({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: RegisterHeaderProps) {
  return (
    <header className={cn("mb-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">
            {eyebrow}
          </span>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h1>
        </div>
        {action ? <div className="flex items-center gap-2">{action}</div> : null}
      </div>
      <div className="register-rule mt-4" />
      {subtitle ? (
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>
      ) : null}
    </header>
  )
}
