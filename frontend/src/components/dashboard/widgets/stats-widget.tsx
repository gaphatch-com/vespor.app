import Link from "next/link"

export type StatTile = { label: string; value: string; href: string }

// Stats — tiles are links; a number you cannot act on is trivia.
export function StatsWidget({ stats }: { stats: StatTile[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <Link
          key={s.label}
          href={s.href}
          className="panel rounded-xl px-4 py-3.5 transition-colors duration-150 hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
            {s.label}
          </p>
          <p className="readout mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">
            {s.value}
          </p>
        </Link>
      ))}
    </div>
  )
}
