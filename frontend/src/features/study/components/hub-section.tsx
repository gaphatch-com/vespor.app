import Link from "next/link"
import { type ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export interface HubSectionProps {
  title: string
  /** Full page this section routes to — a hub section must never trap. */
  href: string
  linkLabel?: string
  headerRight?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Hub section shell (contracts §8): a `.panel rounded-xl` card whose header
 * always links to the section's full page. Content renders its own four
 * states so one failed hook never blanks the hub.
 */
export function HubSection({
  title,
  href,
  linkLabel = "Open",
  headerRight,
  className,
  children,
}: HubSectionProps) {
  return (
    <section className={cn("panel flex flex-col rounded-xl", className)}>
      <header className="flex items-center justify-between gap-3 px-5 pb-0 pt-4">
        <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>
        <div className="flex items-center gap-3">
          {headerRight}
          <Link
            href={href}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {linkLabel}
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>
      <div className="flex-1 p-5">{children}</div>
    </section>
  )
}
