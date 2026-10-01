import { STACK_LOGOS } from "@/features/marketing/stack-logos"
import { Marquee } from "@/features/marketing/components/motion"

/** "Built with": an endless ribbon of the tools behind Vespor. */
export function StackRibbon() {
  return (
    <section aria-labelledby="stack-title" className="py-10">
      <p id="stack-title" className="mb-5 text-center text-sm font-extrabold tracking-wide text-m-ink-muted">
        Built with tools we trust
      </p>
      <Marquee>
        {STACK_LOGOS.map((logo) => (
          <span
            key={logo.name}
            className="inline-flex items-center gap-2.5 rounded-2xl border border-m-line bg-white px-5 py-3 text-sm font-extrabold text-m-ink shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill={logo.hex} aria-hidden>
              <path d={logo.path} />
            </svg>
            {logo.name}
          </span>
        ))}
      </Marquee>
    </section>
  )
}
