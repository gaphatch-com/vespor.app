import { cn } from "@/lib/utils"

interface Complexity {
  notation: string
  name: string
  example: string
  /** 1 (best) through TOTAL (worst) — drives the dot-scale + color + label. */
  rank: number
}

const TOTAL = 7

const COMPLEXITIES: Complexity[] = [
  { notation: "O(1)", name: "Constant", example: "Array index access, hash map lookup", rank: 1 },
  { notation: "O(log n)", name: "Logarithmic", example: "Binary search on a sorted array", rank: 2 },
  { notation: "O(n)", name: "Linear", example: "Linear scan to find the max of a list", rank: 3 },
  { notation: "O(n log n)", name: "Linearithmic", example: "Merge sort, quicksort (average case)", rank: 4 },
  { notation: "O(n²)", name: "Quadratic", example: "Nested loop, bubble sort / insertion sort", rank: 5 },
  { notation: "O(2ⁿ)", name: "Exponential", example: "Generating every subset of a set", rank: 6 },
  { notation: "O(n!)", name: "Factorial", example: "Generating every permutation of a list", rank: 7 },
]

function rankMeta(rank: number) {
  if (rank <= 2) return { label: "Excellent", dot: "bg-tertiary", text: "text-tertiary" }
  if (rank <= 4) return { label: "Fair", dot: "bg-warning", text: "text-warning" }
  return { label: "Slow", dot: "bg-destructive", text: "text-destructive" }
}

/**
 * Reference table of common time-complexity classes with a worked example
 * each, plus a dot-scale (never color-alone — every dot row has a text
 * label too) showing relative cost as n grows.
 */
export function BigO() {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Ranked best (fewest operations as <span className="font-mono">n</span> grows) to worst.
      </p>
      <div className="overflow-hidden rounded-md border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-card text-left">
              <th className="px-3 py-2 text-xs font-medium text-muted-foreground">Complexity</th>
              <th className="px-3 py-2 text-xs font-medium text-muted-foreground">Name</th>
              <th className="hidden px-3 py-2 text-xs font-medium text-muted-foreground sm:table-cell">Example</th>
              <th className="px-3 py-2 text-xs font-medium text-muted-foreground">Growth</th>
            </tr>
          </thead>
          <tbody>
            {COMPLEXITIES.map((c) => {
              const meta = rankMeta(c.rank)
              return (
                <tr key={c.notation} className="border-b border-border last:border-0">
                  <td className="readout px-3 py-3 text-sm font-semibold text-primary">
                    {c.notation}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div>{c.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                      {c.example}
                    </div>
                  </td>
                  <td className="hidden px-3 py-3 align-top text-muted-foreground sm:table-cell">
                    {c.example}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5" aria-hidden="true">
                        {Array.from({ length: TOTAL }, (_, i) => (
                          <span
                            key={i}
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              i < c.rank ? meta.dot : "bg-muted"
                            )}
                          />
                        ))}
                      </div>
                      <span className={cn("whitespace-nowrap text-xs font-medium", meta.text)}>
                        {meta.label}
                      </span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
