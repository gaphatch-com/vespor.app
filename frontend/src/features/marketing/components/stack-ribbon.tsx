import { STACK_LOGOS } from "@/features/marketing/stack-logos"
import { Marquee } from "@/features/marketing/components/motion"

/** "Built with": an endless ribbon of the tools behind Vespor. */
export function StackRibbon() {
  return (
    <section aria-labelledby="stack-title" className="py-10">
      {/* Label kept for screen readers only. */}
      <p id="stack-title" className="sr-only">
        Runs on
      </p>
      <Marquee>
        {/* Four logos repeated so the ribbon fills wide screens without gaps. */}
        {[0, 1, 2].flatMap((round) => STACK_LOGOS.map((logo) => ({ logo, round }))).map(({ logo, round }) => (
          <span
            key={`${logo.name}-${round}`}
            aria-hidden={round > 0}
            className="inline-flex items-center gap-3 px-8 py-2 text-xl font-black text-m-ink opacity-80 transition-opacity hover:opacity-100 sm:px-12 sm:text-2xl"
          >
            <svg viewBox="0 0 24 24" className="h-7 w-7 sm:h-8 sm:w-8" fill={logo.hex} aria-hidden>
              <path d={logo.path} />
            </svg>
            {logo.name}
          </span>
        ))}
      </Marquee>
    </section>
  )
}
