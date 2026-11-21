import type { ReactNode } from "react"
import { Reveal } from "./motion"

export function PublicPageHeading({
  as: Heading = "h1",
  label,
  title,
  description,
}: {
  as?: "h1" | "h2"
  label?: string
  title: ReactNode
  description?: string
}) {
  return (
    <Reveal y={24}>
      <div className="mx-auto max-w-3xl px-2 pb-9 text-center sm:pb-14">
        {label && (
          <p className="mb-4 text-sm font-semibold text-m-mint-deep">{label}</p>
        )}
        <Heading className="text-balance text-[clamp(2.5rem,7vw,5rem)] leading-none text-m-ink">
          {title}
        </Heading>
        {description && (
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg leading-relaxed text-m-ink-muted">
            {description}
          </p>
        )}
      </div>
    </Reveal>
  )
}
