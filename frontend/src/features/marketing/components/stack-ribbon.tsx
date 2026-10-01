import { STACK_LOGOS } from "@/features/marketing/stack-logos"
import { Marquee } from "@/features/marketing/components/motion"

/** "Built with": an endless ribbon of the tools behind Vespor. */
export function StackRibbon() {
  return (
    <section aria-labelledby="stack-title" className="py-10">
      <p id="stack-title" className="mb-5 text-center text-sm font-extrabold tracking-wide text-m-ink-muted">
        Runs on
      </p>
      <Marquee>
        {/* Four logos repeated so the ribbon fills wide screens without gaps. */}
        {[0, 1, 2].flatMap((round) => STACK_LOGOS.map((logo) => ({ logo, round }))).map(({ logo, round }) => (
          <span
            key={`${logo.name}-${round}`}
            aria-hidden={round > 0}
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
