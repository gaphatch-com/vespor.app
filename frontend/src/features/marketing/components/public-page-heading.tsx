import type { ReactNode } from "react"
import { Reveal } from "./motion"

export function PublicPageHeading({
  label,
  title,
  description,
}: {
  label: string
  title: ReactNode
  description: string
}) {
  return (
    <Reveal>
      <div className="public-page-heading grid gap-6 border-b border-m-line pb-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
        <div>
          <p className="mb-5 text-xs font-medium uppercase tracking-[0.12em] text-m-mint-deep">
            {label}
          </p>
          <h1 className="text-5xl leading-[1.04] sm:text-6xl">{title}</h1>
        </div>
        <p className="max-w-sm text-base leading-relaxed text-m-ink-muted">
          {description}
        </p>
      </div>
    </Reveal>
  )
}
